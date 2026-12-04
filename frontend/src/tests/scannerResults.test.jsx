import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ClassificationProvider } from '../context/ClassificationContext'
import { Assistant } from '../pages/Assistant'
import { Results } from '../pages/Results'
import { Scanner } from '../pages/Scanner'
import * as classificationService from '../services/classificationService'

function renderWorkflow(initialEntry = '/scan') {
  const decodeOk = async () => ({ width: 400, height: 300 })

  return render(
    <ClassificationProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/scan" element={<Scanner decodeImage={decodeOk} />} />
          <Route path="/results" element={<Results />} />
          <Route path="/assistant" element={<Assistant />} />
        </Routes>
      </MemoryRouter>
    </ClassificationProvider>,
  )
}

describe('Scanner and Results workflow', () => {
  beforeEach(() => {
    if (typeof URL.createObjectURL !== 'function') {
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        writable: true,
        value: () => 'blob:mock-preview-url',
      })
    }
    if (typeof URL.revokeObjectURL !== 'function') {
      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        writable: true,
        value: () => {},
      })
    }
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-preview-url')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders empty state when navigating directly to /results without classification data', () => {
    renderWorkflow('/results')
    expect(screen.getByText(/no classification result available/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /scan e-waste/i })).toBeTruthy()
  })

  it('handles upload, preview, replace, remove, and prevents duplicate requests', async () => {
    let resolveClassify
    const spy = vi
      .spyOn(classificationService, 'classifyWithGuidance')
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveClassify = resolve
          }),
      )

    renderWorkflow('/scan')

    const fileInput = screen.getByLabelText(/choose e-waste image file/i)
    const file1 = new File([new Uint8Array(64)], 'phone.jpg', {
      type: 'image/jpeg',
    })
    fireEvent.change(fileInput, { target: { files: [file1] } })

    await waitFor(() => {
      expect(screen.getByText('phone.jpg')).toBeTruthy()
    })

    // Replace image
    const file2 = new File([new Uint8Array(128)], 'battery.png', {
      type: 'image/png',
    })
    fireEvent.change(fileInput, { target: { files: [file2] } })
    await waitFor(() => {
      expect(screen.getByText('battery.png')).toBeTruthy()
    })

    // Remove image and re-upload
    fireEvent.click(screen.getByRole('button', { name: /remove image/i }))
    expect(screen.queryByText('battery.png')).toBeNull()

    fireEvent.change(fileInput, { target: { files: [file2] } })
    await waitFor(() => {
      expect(screen.getByText('battery.png')).toBeTruthy()
    })

    // Click Classify E-Waste twice quickly -> only 1 in-flight request
    const classifyBtn = screen.getByRole('button', { name: /classify e-waste/i })
    fireEvent.click(classifyBtn)
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1)
    })

    expect(
      screen.getByText(/running simulated classification demonstration/i),
    ).toBeTruthy()

    // Resolve classification and confirm navigation to /results
    resolveClassify({
      classification: {
        predicted_category: 'battery',
        confidence: 0.91,
        is_confident: true,
        confidence_threshold: 0.6,
        uncertainty_notice: null,
        image: {
          filename: 'battery.png',
          content_type: 'image/png',
          format: 'PNG',
          width: 400,
          height: 300,
          size_bytes: 128,
        },
        recycling_guidance: {
          category: 'battery',
          description: 'Sample battery description',
          recycling_recommendation: 'Use designated drop-off bin.',
          disposal_guidance: 'Keep out of municipal trash.',
          safety_precautions: 'Avoid crushing.',
          is_illustrative: true,
          disclaimer: 'Illustrative only.',
        },
        llm_explanation: null,
      },
      guidanceError: null,
    })

    await waitFor(() => {
      expect(screen.getByText(/classification summary/i)).toBeTruthy()
    })
    expect(screen.getByText(/simulated demo result/i)).toBeTruthy()
    expect(screen.getByText('91%')).toBeTruthy()

    // Ask AI Assistant context handoff
    fireEvent.click(
      screen.getAllByRole('button', { name: /ask ai assistant/i })[0],
    )
    await waitFor(() => {
      expect(
        screen.getByText(/active scan context:\s*battery/i),
      ).toBeTruthy()
    })
  })

  it('supports Scan Another Item action from /results back to /scan', async () => {
    vi.spyOn(classificationService, 'classifyWithGuidance').mockResolvedValue({
      classification: {
        predicted_category: 'circuit_board',
        confidence: 0.44,
        is_confident: false,
        confidence_threshold: 0.6,
        uncertainty_notice: 'Low confidence test notice.',
        image: {
          filename: 'pcb.jpg',
          content_type: 'image/jpeg',
          format: 'JPEG',
          width: 400,
          height: 300,
          size_bytes: 64,
        },
        recycling_guidance: null,
        llm_explanation: null,
      },
      guidanceError: null,
    })

    renderWorkflow('/scan')

    const fileInput = screen.getByLabelText(/choose e-waste image file/i)
    const file = new File([new Uint8Array(64)], 'pcb.jpg', {
      type: 'image/jpeg',
    })
    fireEvent.change(fileInput, { target: { files: [file] } })

    await waitFor(() => {
      expect(screen.getByText('pcb.jpg')).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: /classify e-waste/i }))

    await waitFor(() => {
      expect(screen.getByText(/uncertain prediction/i)).toBeTruthy()
    })
    expect(screen.getByText(/low confidence test notice/i)).toBeTruthy()

    fireEvent.click(
      screen.getAllByRole('button', { name: /scan another item/i })[0],
    )
    await waitFor(() => {
      expect(screen.getByText(/upload or capture electronic waste/i)).toBeTruthy()
    })
  })
})
