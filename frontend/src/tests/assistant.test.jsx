import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ClassificationProvider } from '../context/ClassificationContext'
import { Assistant } from '../pages/Assistant'
import { apiClient } from '../services/api'
import * as assistantService from '../services/assistantService'
import { askAssistant } from '../services/assistantService'

describe('Assistant service and UI', () => {
  afterEach(() => {
    window.localStorage.clear()
    cleanup()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('validates empty and over-limit questions client-side', async () => {
    await expect(
      askAssistant({ question: '   ' }, { useMockApi: true, delayMs: 0 }),
    ).rejects.toMatchObject({ code: 'validation_error', status: 422 })

    await expect(
      askAssistant(
        { question: 'a'.repeat(1001) },
        { useMockApi: true, delayMs: 0 },
      ),
    ).rejects.toMatchObject({ code: 'validation_error', status: 422 })
  })

  it('sends only supported backend fields without conversation history and handles HTTP 503', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: {
        status: 503,
        data: {
          error: 'llm_not_configured',
          message: 'LLM assistant is not configured.',
          details: null,
        },
      },
    })

    await expect(
      askAssistant(
        {
          question: 'How do I recycle this?',
          predicted_category: 'battery',
          recycling_context: { category: 'battery' },
        },
        { useMockApi: false },
      ),
    ).rejects.toMatchObject({
      code: 'llm_not_configured',
      status: 503,
      isServiceUnavailable: true,
    })

    expect(postSpy).toHaveBeenCalledTimes(1)
    const [url, payload] = postSpy.mock.calls[0]
    expect(url).toBe('/api/assistant')
    expect(Object.keys(payload).sort()).toEqual([
      'predicted_category',
      'question',
      'recycling_context',
    ])

    vi.restoreAllMocks()
    const historySpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        answer: 'Remove the SIM card before drop-off.',
        predicted_category: 'mobile_phone',
        provider: 'gemini',
        model: 'gemini-3.6-flash',
        note: 'Grounded in backend knowledge base (mobile_phone).',
      },
    })
    const followUp = await askAssistant(
      {
        question: 'What about the SIM card?',
        predicted_category: 'mobile_phone',
        conversation_history: [
          { role: 'user', content: 'Give battery precautions' },
          { role: 'assistant', content: 'Do not puncture swollen cells.' },
        ],
      },
      { useMockApi: false },
    )
    expect(followUp.provider).toBe('gemini')
    expect(historySpy.mock.calls[0][1].conversation_history).toHaveLength(2)
  })

  it('supports request cancellation and malformed response validation', async () => {
    const controller = new AbortController()
    const promise = askAssistant(
      { question: 'Why is e-waste harmful?' },
      { useMockApi: true, delayMs: 50, signal: controller.signal },
    )
    controller.abort()
    await expect(promise).rejects.toMatchObject({
      code: 'request_cancelled',
      isCancelled: true,
    })

    await expect(
      askAssistant(
        { question: 'Test' },
        { useMockApi: true, scenario: 'malformed_response', delayMs: 0 },
      ),
    ).rejects.toMatchObject({ code: 'malformed_response' })
  })

  it('renders Assistant independently, sends suggested questions, handles retry and clear confirmation', async () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'true')
    const spy = vi
      .spyOn(assistantService, 'askAssistant')
      .mockRejectedValueOnce(new Error('Temporary simulated error'))
      .mockResolvedValueOnce({
        answer: 'Drop off batteries at certified collection points.',
        predicted_category: null,
        provider: 'demo-simulator',
        model: 'illustrative-guidance-responder',
        note: 'Simulated Demo Mode response.',
      })

    render(
      <ClassificationProvider>
        <MemoryRouter initialEntries={['/assistant']}>
          <Routes>
            <Route path="/assistant" element={<Assistant />} />
          </Routes>
        </MemoryRouter>
      </ClassificationProvider>,
    )

    expect(screen.getByText(/start a conversation/i)).toBeTruthy()
    expect(screen.queryByText(/active scan context/i)).toBeNull()

    // Click suggested question -> fails first, shows Retry Question button
    fireEvent.click(
      screen.getByRole('button', {
        name: /how should i dispose of a damaged battery\?/i,
      }),
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry question/i })).toBeTruthy()
    })

    // Retry -> succeeds and renders labelled Demo response
    fireEvent.click(screen.getByRole('button', { name: /retry question/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/drop off batteries at certified collection points/i),
      ).toBeTruthy()
    })
    expect(spy).toHaveBeenCalledTimes(2)
    expect(screen.getByText(/simulated demo response/i)).toBeTruthy()

    // Clear conversation with confirmation dialog
    fireEvent.click(screen.getByRole('button', { name: /clear conversation/i }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /clear chat/i }))

    await waitFor(() => {
      expect(screen.getByText(/start a conversation/i)).toBeTruthy()
    })
  })
})
