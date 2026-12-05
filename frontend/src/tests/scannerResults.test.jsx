import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ClassificationProvider } from '../context/ClassificationContext'
import { Assistant } from '../pages/Assistant'
import { Results } from '../pages/Results'
import { Scanner } from '../pages/Scanner'
import { apiClient } from '../services/api'
import * as classificationService from '../services/classificationService'
import { loadHistory } from '../utils/historyStorage'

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
        value: () => { },
      })
    }
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-preview-url')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => { })
  })

  afterEach(() => {
    window.localStorage.clear()
    cleanup()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('renders empty state when navigating directly to /results without classification data', () => {
    renderWorkflow('/results')
    expect(screen.getByText(/no classification result available/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /scan e-waste/i })).toBeTruthy()
  })

  it('handles upload, preview, replace, remove, and prevents duplicate requests', async () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'true')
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
      expect(screen.getByText(/uncertain identification/i)).toBeTruthy()
    })
    expect(screen.getByText(/low confidence test notice/i)).toBeTruthy()

    fireEvent.click(
      screen.getAllByRole('button', { name: /scan another item/i })[0],
    )
    await waitFor(() => {
      expect(screen.getByText(/upload or capture electronic waste/i)).toBeTruthy()
    })
  })

  it('survives live FileList clearing on input reset, supports drag-and-drop, and renders full real backend results', async () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'false')

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        predicted_category: 'mobile_phone',
        confidence: 0.956941,
        is_confident: true,
        confidence_threshold: 0.6,
        uncertainty_notice: null,
        uncertainty_method: null,
        model_id: 'mobilenet_v2_ewaste_v1',
        inference_time_ms: 21.12,
        top_predictions: [
          { category: 'mobile_phone', confidence: 0.956941 },
          { category: 'charger_cable', confidence: 0.031 },
          { category: 'earphones', confidence: 0.012059 },
        ],
        image: {
          filename: 'test 2.jpg',
          content_type: 'image/jpeg',
          format: 'JPEG',
          width: 1920,
          height: 1280,
          size_bytes: 1131371,
        },
        recycling_guidance: {
          category: 'mobile_phone',
          description: 'Handheld mobile phones and smartphones.',
          recyclability: 'Highly recyclable through certified take-back programs.',
          recycling_recommendation: 'Deliver to certified R2 recyclers.',
          disposal_guidance: 'Factory reset and remove SIM cards.',
          safety_precautions: 'Do not pry swollen lithium-ion cells.',
          hazardous_materials: 'Lithium-ion batteries and lead solder.',
          environmental_impact: 'Crushed cells cause thermal runaway fires.',
          is_illustrative: false,
          disclaimer: 'Verify local regulations.',
        },
        llm_explanation: null,
      },
    })

    renderWorkflow('/scan')

    const fileInput = screen.getByLabelText(/choose e-waste image file/i)
    const liveFile = new File([new Uint8Array(128)], 'test 2.jpg', {
      type: 'image/jpeg',
    })

    // Simulate browser live FileList that empties when input.value = '' is assigned
    let backingFiles = [liveFile]
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      get: () => backingFiles,
    })
    Object.defineProperty(fileInput, 'value', {
      configurable: true,
      get: () => (backingFiles.length ? 'C:\\fakepath\\test 2.jpg' : ''),
      set: (val) => {
        if (val === '') backingFiles = []
      },
    })

    fireEvent.change(fileInput)

    await waitFor(() => {
      expect(screen.getByText('test 2.jpg')).toBeTruthy()
    })
    expect(screen.queryByText(/please select an image file to upload/i)).toBeNull()

    // Also verify drag-and-drop selection replaces cleanly
    const droppedFile = new File([new Uint8Array(256)], 'dropped.png', {
      type: 'image/png',
    })
    fireEvent.click(screen.getByRole('button', { name: /remove image/i }))
    const dropzone = screen.getByRole('button', {
      name: /upload e-waste image by dragging and dropping/i,
    })
    fireEvent.drop(dropzone, {
      dataTransfer: { files: [droppedFile] },
    })

    await waitFor(() => {
      expect(screen.getByText('dropped.png')).toBeTruthy()
    })

    // Submit real API request
    fireEvent.click(screen.getByRole('button', { name: /classify e-waste/i }))

    await waitFor(() => {
      expect(screen.getByText(/classification summary/i)).toBeTruthy()
    })

    expect(postSpy).toHaveBeenCalledTimes(1)
    const [url, formData] = postSpy.mock.calls[0]
    expect(url).toBe('/api/classify')
    expect(formData).toBeInstanceOf(FormData)
    expect(formData.get('file')).toBe(droppedFile)

    expect(screen.getByText(/backend classification result/i)).toBeTruthy()
    expect(screen.getByText('mobilenet_v2_ewaste_v1')).toBeTruthy()
    expect(screen.getByText('21.12 ms')).toBeTruthy()
    expect(screen.getByText(/top predictions/i)).toBeTruthy()
    expect(screen.getByText('95.7%')).toBeTruthy()
    expect(screen.getByText(/hazardous materials/i)).toBeTruthy()
    expect(screen.getByText(/lithium-ion batteries and lead solder/i)).toBeTruthy()
    expect(screen.getByText(/environmental impact/i)).toBeTruthy()
    expect(screen.getByText(/crushed cells cause thermal runaway fires/i)).toBeTruthy()

    const saved = loadHistory().records
    expect(saved).toHaveLength(1)
    expect(saved[0].source).toBe('real')
    expect(saved[0].model_id).toBe('mobilenet_v2_ewaste_v1')
  })

  it('handles Vision mode nullable confidence and non-electronic objects gracefully', async () => {
    vi.stubEnv('VITE_USE_MOCK_API', 'false')

    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        classification_mode: 'vision',
        predicted_category: 'non_electronic',
        confidence: null,
        is_confident: true,
        confidence_threshold: null,
        uncertainty_notice: null,
        uncertainty_method: 'vision_non_electronic',
        model_id: 'gemini-3.6-flash',
        inference_time_ms: 420.5,
        top_predictions: [],
        identified_object: 'Ceramic Coffee Mug',
        is_electronic: false,
        appears_discarded_or_damaged: 'no',
        visible_condition: 'Intact ceramic mug',
        alternative_identification: null,
        hazardous_components: [],
        identification_explanation: 'Drinkware without electronics.',
        image: {
          filename: 'mug.jpg',
          content_type: 'image/jpeg',
          format: 'JPEG',
          width: 400,
          height: 300,
          size_bytes: 256,
        },
        recycling_guidance: null,
        llm_explanation: null,
      },
    })

    renderWorkflow('/scan')
    const fileInput = screen.getByLabelText(/choose e-waste image file/i)
    const mugFile = new File([new Uint8Array(256)], 'mug.jpg', {
      type: 'image/jpeg',
    })
    fireEvent.change(fileInput, { target: { files: [mugFile] } })
    await waitFor(() => {
      expect(screen.getByText('mug.jpg')).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: /classify e-waste/i }))

    await waitFor(() => {
      expect(screen.getByText(/ceramic coffee mug/i)).toBeTruthy()
    })
    expect(screen.getByText(/non-electronic item/i)).toBeTruthy()
    expect(screen.getByText(/not identified as electronic waste/i)).toBeTruthy()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })
})
