import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  Camera,
  CheckCircle2,
  FileImage,
  FlaskConical,
  Info,
  RefreshCw,
  ScanSearch,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { DemoModeIndicator } from '../components/common/DemoModeIndicator'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { PageContainer } from '../components/common/PageContainer'
import { CameraPanel } from '../components/scanner/CameraPanel'
import { useClassification } from '../hooks/useClassification'
import { useCamera } from '../hooks/useCamera'
import { normalizeApiError } from '../services/apiErrors'
import { classifyWithGuidance } from '../services/classificationService'
import { getHealthStatus } from '../services/healthService'
import { MOCK_CLASSIFICATION_SCENARIOS } from '../services/mock/mockClassification'
import { createLightweightThumbnail } from '../utils/classificationRecord'
import { getEnvConfig } from '../utils/env'
import {
  formatFileSize,
  validateFileSelection,
  validateImageFile,
} from '../utils/imageValidation'

const CAPTURE_TIPS = [
  'Place one electronic item on a plain, uncluttered surface.',
  'Use bright, even lighting and avoid strong glare on screens or metal.',
  'Keep labels, ports, or battery markings clearly visible in frame.',
]

export function Scanner({ decodeImage } = {}) {
  const navigate = useNavigate()
  const { useMockApi } = getEnvConfig()

  const {
    selectedFile,
    previewUrl,
    imageMeta,
    selectImage,
    clearSelectedImage,
    recordClassificationOutcome,
  } = useClassification()

  const fileInputRef = useRef(null)
  const abortControllerRef = useRef(null)
  const inFlightRef = useRef(false)

  const [isDragging, setIsDragging] = useState(false)
  const [validationError, setValidationError] = useState(null)
  const [apiError, setApiError] = useState(null)
  const [isClassifying, setIsClassifying] = useState(false)
  const [capturedFromCamera, setCapturedFromCamera] = useState(false)
  const [mockScenario, setMockScenario] = useState('high_confidence')

  const [healthState, setHealthState] = useState({
    loading: false,
    data: null,
    error: null,
  })

  const {
    videoRef,
    status: cameraStatus,
    error: cameraError,
    isActive: isCameraActive,
    isRequesting: isCameraRequesting,
    startCamera,
    stopCamera,
    capturePhoto,
  } = useCamera()

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
    }
  }, [])

  const processIncomingFile = useCallback(
    async (file, { fromCamera = false } = {}) => {
      setValidationError(null)
      setApiError(null)

      const result = await validateImageFile(
        file,
        decodeImage ? { decodeImage } : undefined,
      )
      if (!result.valid) {
        setValidationError(result.error)
        return false
      }

      selectImage({ file, metadata: result.metadata })
      setCapturedFromCamera(fromCamera)
      return true
    },
    [decodeImage, selectImage],
  )

  const handleFileInputChange = async (event) => {
    const input = event.target
    // Snapshot live FileList before clearing input.value (which empties FileList in browsers).
    const files = input.files ? Array.from(input.files) : []
    input.value = ''
    const selection = validateFileSelection(files)
    if (!selection.valid) {
      setValidationError(selection.error)
      return
    }
    await processIncomingFile(selection.file, { fromCamera: false })
  }

  const handleDrop = async (event) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)

    if (isClassifying) return

    const files = event.dataTransfer?.files
      ? Array.from(event.dataTransfer.files)
      : []
    const selection = validateFileSelection(files)
    if (!selection.valid) {
      setValidationError(selection.error)
      return
    }
    await processIncomingFile(selection.file, { fromCamera: false })
  }

  const handleOpenFilePicker = () => {
    if (isClassifying) return
    fileInputRef.current?.click()
  }

  const handleUseCamera = async () => {
    if (isClassifying) return
    setValidationError(null)
    setApiError(null)
    await startCamera()
  }

  const handleCapturePhoto = async () => {
    const capturedFile = await capturePhoto()
    if (!capturedFile) return
    await processIncomingFile(capturedFile, { fromCamera: true })
  }

  const handleRemoveImage = () => {
    if (isClassifying) return
    clearSelectedImage()
    setCapturedFromCamera(false)
    setValidationError(null)
    setApiError(null)
  }

  const handleRetakeCamera = async () => {
    handleRemoveImage()
    await startCamera()
  }

  const handleCancelClassification = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
  }

  const handleClassify = async () => {
    if (!selectedFile || !imageMeta || isClassifying || inFlightRef.current) {
      return
    }

    setValidationError(null)
    setApiError(null)

    const recheck = await validateImageFile(
      selectedFile,
      decodeImage ? { decodeImage } : undefined,
    )
    if (!recheck.valid) {
      setValidationError(recheck.error)
      return
    }

    const controller = new AbortController()
    abortControllerRef.current = controller
    inFlightRef.current = true
    setIsClassifying(true)

    try {
      const { classification, guidanceError } = await classifyWithGuidance({
        file: selectedFile,
        imageMeta: recheck.metadata,
        signal: controller.signal,
        useMockApi,
        scenario: mockScenario,
      })

      const thumbnail = await createLightweightThumbnail(selectedFile)

      recordClassificationOutcome({
        classification,
        guidanceError,
        source: useMockApi ? 'mock' : 'real',
        thumbnail,
      })

      navigate('/results')
    } catch (err) {
      const normalized = normalizeApiError(err)
      setApiError(normalized)
    } finally {
      inFlightRef.current = false
      abortControllerRef.current = null
      setIsClassifying(false)
    }
  }

  const handleCheckBackendHealth = async () => {
    setHealthState({ loading: true, data: null, error: null })
    try {
      const data = await getHealthStatus({ useMockApi: false })
      setHealthState({ loading: false, data, error: null })
    } catch (err) {
      setHealthState({ loading: false, data: null, error: normalizeApiError(err) })
    }
  }

  const hasValidSelection = Boolean(selectedFile && imageMeta && !validationError)

  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        <div className="flex flex-col gap-4 border-b border-[#DCE4DA] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#14532D]">
              <ScanSearch className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              <span>E-Waste Image Scanner</span>
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#17211B] sm:text-3xl">
              Upload or Capture Electronic Waste
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5A50] sm:text-base">
              Select a photo of an electronic device or component to run{' '}
              {useMockApi
                ? 'a simulated demonstration classification'
                : 'classification via the FastAPI backend'}{' '}
              and retrieve recycling guidance.
            </p>
          </div>
          <DemoModeIndicator compact />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Upload & Preview Workspace */}
          <div className="space-y-5 lg:col-span-7">
            <div className="eco-card p-5 sm:p-7">
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileInputChange}
                className="sr-only"
                aria-label="Choose e-waste image file"
              />

              {/* Camera capture view */}
              {(isCameraActive || isCameraRequesting || cameraStatus === 'error') && (
                <div className="mb-5">
                  <CameraPanel
                    videoRef={videoRef}
                    status={cameraStatus}
                    error={cameraError}
                    onCapture={handleCapturePhoto}
                    onCancel={stopCamera}
                    onRetry={startCamera}
                  />
                </div>
              )}

              {/* Upload Dropzone when no file is selected */}
              {!selectedFile && cameraStatus === 'idle' && (
                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Upload e-waste image by dragging and dropping or pressing Enter to browse files"
                  onClick={handleOpenFilePicker}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleOpenFilePicker()
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    if (e.dataTransfer) {
                      e.dataTransfer.dropEffect = 'copy'
                    }
                    setIsDragging(true)
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault()
                    setIsDragging(false)
                  }}
                  onDrop={handleDrop}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${isDragging
                      ? 'border-[#10B981] bg-[#ECFDF5]'
                      : 'border-[#DCE4DA] bg-[#F8FAF7] hover:border-[#14532D]/40 hover:bg-[#F1F5EF]'
                    }`}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#10B981]/30 bg-[#ECFDF5] text-[#14532D]">
                    <UploadCloud className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <p className="mt-4 text-base font-bold text-[#17211B]">
                    Drag and drop an e-waste photo here
                  </p>
                  <p className="mt-1.5 text-sm text-[#4A5A50]">
                    JPG, JPEG, PNG, or WEBP · Max 5 MB · 16×16 to 10,000×10,000 px
                  </p>

                  <div
                    className="mt-6 flex flex-wrap items-center justify-center gap-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="primary"
                      size="md"
                      onClick={handleOpenFilePicker}
                    >
                      <FileImage className="h-4 w-4" aria-hidden="true" />
                      <span>Browse Files</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={handleUseCamera}
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      <span>Use Camera</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Selected Image Preview & Metadata */}
              {selectedFile && (
                <div className="space-y-5">
                  <div className="overflow-hidden rounded-xl border border-[#DCE4DA] bg-[#F8FAF7]">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt={`Selected e-waste preview: ${selectedFile.name}`}
                        className="max-h-80 w-full object-contain bg-[#F1F5EF]"
                      />
                    ) : (
                      <div className="flex h-52 items-center justify-center text-sm text-[#4A5A50]">
                        Preview unavailable in current environment
                      </div>
                    )}
                  </div>

                  {imageMeta && (
                    <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-xs sm:grid-cols-4">
                      <div>
                        <dt className="font-medium text-[#4A5A50]">Filename</dt>
                        <dd
                          className="mt-1 truncate font-semibold text-[#17211B]"
                          title={imageMeta.filename}
                        >
                          {imageMeta.filename}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[#4A5A50]">File Size</dt>
                        <dd className="mt-1 font-semibold text-[#17211B]">
                          {formatFileSize(imageMeta.size_bytes)}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[#4A5A50]">Dimensions</dt>
                        <dd className="mt-1 font-semibold text-[#17211B]">
                          {imageMeta.width} × {imageMeta.height} px
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[#4A5A50]">Format</dt>
                        <dd className="mt-1 font-semibold text-[#17211B]">
                          {imageMeta.format}
                        </dd>
                      </div>
                    </dl>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isClassifying}
                        onClick={handleOpenFilePicker}
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Replace Image</span>
                      </Button>
                      {capturedFromCamera && (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isClassifying}
                          onClick={handleRetakeCamera}
                        >
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Retake Photo</span>
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isClassifying}
                        onClick={handleRemoveImage}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove Image</span>
                      </Button>
                    </div>

                    {!isCameraActive && !capturedFromCamera && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isClassifying}
                        onClick={handleUseCamera}
                      >
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Use Camera</span>
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Validation & API Errors */}
              {validationError && (
                <div className="mt-5">
                  <ErrorMessage
                    title="Image Validation Failed"
                    message={validationError}
                  />
                </div>
              )}

              {apiError && (
                <div className="mt-5">
                  <ErrorMessage
                    title={
                      apiError.isCancelled
                        ? 'Classification Cancelled'
                        : apiError.isServiceUnavailable
                          ? 'Classifier Service Unavailable'
                          : 'Classification Request Failed'
                    }
                    message={apiError.message}
                    onRetry={!apiError.isCancelled ? handleClassify : undefined}
                  />
                </div>
              )}

              {/* Classification Action & Loading State */}
              <div className="mt-6 border-t border-[#DCE4DA] pt-5">
                {isClassifying ? (
                  <div className="flex flex-col gap-3 rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <LoadingSpinner
                      label={
                        useMockApi
                          ? 'Running simulated classification demonstration...'
                          : 'Submitting image to backend classifier...'
                      }
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCancelClassification}
                    >
                      <span>Cancel Request</span>
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[#4A5A50]">
                      {useMockApi
                        ? 'Demo Mode: Produces simulated results without pixel inference.'
                        : 'Real API Mode: Sends image to POST /api/classify.'}
                    </p>
                    <Button
                      variant="primary"
                      size="lg"
                      disabled={!hasValidSelection || isClassifying}
                      onClick={handleClassify}
                    >
                      <ScanSearch className="h-4 w-4" aria-hidden="true" />
                      <span>Classify E-Waste</span>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Instructions, Validation Spec & Mode Diagnostics */}
          <aside className="space-y-5 lg:col-span-5">
            <div className="eco-card p-6">
              <h2 className="text-base font-bold text-[#17211B]">
                Image Capture &amp; Upload Tips
              </h2>
              <ul className="mt-4 space-y-3">
                {CAPTURE_TIPS.map((tip) => (
                  <li
                    key={tip}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[#4A5A50]"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-xs leading-relaxed text-[#4A5A50]">
                <p className="font-semibold text-[#14532D]">
                  Supported File Constraints
                </p>
                <p className="mt-1">
                  Extensions: JPG, JPEG, PNG, WEBP · Max size: 5 MB (5,242,880
                  bytes) · Bounds: 16×16 to 10,000×10,000 px.
                </p>
                <p className="mt-2">
                  Browser checks catch basic format and size mistakes early; the
                  FastAPI backend performs authoritative Pillow decoding.
                </p>
              </div>
            </div>

            {useMockApi && (
              <div className="eco-card p-6">
                <div className="flex items-center gap-2">
                  <FlaskConical
                    className="h-4 w-4 text-[#14532D]"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold text-[#17211B]">
                    Demo Scenario Selector
                  </h2>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4A5A50]">
                  Mock classification does not inspect image pixels or filenames.
                  Choose a deterministic test scenario to preview different UI
                  states:
                </p>
                <label
                  htmlFor="mock-scenario-select"
                  className="mt-3 block text-xs font-semibold text-[#17211B]"
                >
                  Simulated Outcome
                </label>
                <select
                  id="mock-scenario-select"
                  value={mockScenario}
                  onChange={(e) => setMockScenario(e.target.value)}
                  disabled={isClassifying}
                  className="eco-input mt-1.5"
                >
                  {MOCK_CLASSIFICATION_SCENARIOS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="eco-card p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity
                    className="h-4 w-4 text-[#14532D]"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold text-[#17211B]">
                    Backend Connection Check
                  </h2>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={healthState.loading}
                  onClick={handleCheckBackendHealth}
                >
                  <span>
                    {healthState.loading ? 'Checking...' : 'Check /api/health'}
                  </span>
                </Button>
              </div>

              {!healthState.data && !healthState.error && (
                <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-[#4A5A50]">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D]"
                    aria-hidden="true"
                  />
                  <span>
                    Verify FastAPI reachability and whether CNN/LLM integrations
                    are configured without polling.
                  </span>
                </p>
              )}

              {healthState.error && (
                <div className="mt-3">
                  <ErrorMessage
                    title="Backend Unreachable"
                    message={healthState.error.message}
                  />
                </div>
              )}

              {healthState.data && (
                <div className="mt-3 space-y-2 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-3.5 text-xs">
                  <p className="font-semibold text-[#14532D]">
                    Backend Reachable ({healthState.data.status} · v
                    {healthState.data.version})
                  </p>
                  <div className="flex items-center justify-between text-[#17211B]">
                    <span>Classification Mode:</span>
                    <span className="font-semibold uppercase">
                      {healthState.data.classification_mode || 'vision'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#17211B]">
                    <span>
                      {(healthState.data.classification_mode || 'vision') ===
                        'vision'
                        ? 'Vision Classifier:'
                        : 'CNN Classifier:'}
                    </span>
                    <span className="font-semibold">
                      {(() => {
                        const mode =
                          healthState.data.classification_mode || 'vision'
                        const integration =
                          mode === 'vision'
                            ? healthState.data.integrations.vision ||
                            healthState.data.integrations.cnn
                            : healthState.data.integrations.cnn
                        if (integration?.status === 'ready') return 'Ready'
                        if (integration?.configured) return 'Configured'
                        return 'Not Configured'
                      })()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#17211B]">
                    <span>Gemini Assistant:</span>
                    <span className="font-semibold">
                      {healthState.data.integrations.llm.status === 'ready'
                        ? 'Ready'
                        : healthState.data.integrations.llm.configured
                          ? 'Configured'
                          : 'Not Configured'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </PageContainer>
    </section>
  )
}
