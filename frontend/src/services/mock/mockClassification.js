import { ApiServiceError } from '../apiErrors'
import { validateClassificationResponse } from '../responseValidators'
import { MOCK_RECYCLING_ENTRIES } from './mockRecycling'

export const MOCK_CLASSIFICATION_SCENARIOS = [
  {
    id: 'high_confidence',
    label: 'Simulated High Confidence (Battery)',
    description: 'Returns a confident demonstration result with illustrative guidance.',
  },
  {
    id: 'smartphone_success',
    label: 'Simulated High Confidence (Smartphone)',
    description: 'Returns a confident demonstration smartphone sample.',
  },
  {
    id: 'low_confidence',
    label: 'Simulated Low Confidence (Uncertain)',
    description: 'Returns is_confident=false with an uncertainty notice.',
  },
  {
    id: 'missing_guidance',
    label: 'Simulated Missing Guidance',
    description: 'Returns a valid prediction whose category has no guidance entry.',
  },
  {
    id: 'service_unavailable',
    label: 'Simulated Backend HTTP 503',
    description: 'Simulates classifier_not_configured response from backend.',
  },
  {
    id: 'network_error',
    label: 'Simulated Network Failure',
    description: 'Simulates an unreachable server error.',
  },
  {
    id: 'malformed_response',
    label: 'Simulated Malformed Response',
    description: 'Verifies client-side schema validation catches bad payloads.',
  },
]

function buildImageMetadata(file, imageMeta = {}) {
  return {
    filename: file?.name || imageMeta.filename || 'demo-upload.jpg',
    content_type: file?.type || imageMeta.content_type || 'image/jpeg',
    format: imageMeta.format || 'JPEG',
    width: imageMeta.width || 640,
    height: imageMeta.height || 480,
    size_bytes: typeof file?.size === 'number' ? file.size : imageMeta.size_bytes || 1024,
  }
}

function waitWithAbort(delayMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        new ApiServiceError({
          message: 'The classification request was cancelled.',
          code: 'request_cancelled',
          isCancelled: true,
        }),
      )
      return
    }
    const timer = setTimeout(resolve, delayMs)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(
          new ApiServiceError({
            message: 'The classification request was cancelled.',
            code: 'request_cancelled',
            isCancelled: true,
          }),
        )
      },
      { once: true },
    )
  })
}

export async function mockClassifyImage({
  file,
  imageMeta,
  signal,
  scenario = 'high_confidence',
  delayMs = 450,
} = {}) {
  await waitWithAbort(delayMs, signal)

  const metadata = buildImageMetadata(file, imageMeta)

  switch (scenario) {
    case 'service_unavailable':
      throw new ApiServiceError({
        message:
          'The backend CNN classification model is not connected yet (simulated HTTP 503).',
        code: 'classifier_not_configured',
        status: 503,
        isServiceUnavailable: true,
      })

    case 'network_error':
      throw new ApiServiceError({
        message: 'Simulated network failure while contacting the classification API.',
        code: 'network_error',
        isNetworkError: true,
      })

    case 'malformed_response':
      return validateClassificationResponse({
        predicted_category: '',
        confidence: 'invalid',
      })

    case 'low_confidence':
      return validateClassificationResponse({
        predicted_category: 'circuit_board',
        confidence: 0.44,
        is_confident: false,
        confidence_threshold: 0.6,
        uncertainty_notice:
          'Simulated low-confidence output (below the 60% threshold). Please retake a clearer, well-lit photo before relying on disposal guidance.',
        image: metadata,
        recycling_guidance: null,
        llm_explanation: null,
      })

    case 'missing_guidance':
      return validateClassificationResponse({
        predicted_category: 'unmapped_sample_device',
        confidence: 0.82,
        is_confident: true,
        confidence_threshold: 0.6,
        uncertainty_notice: null,
        image: metadata,
        recycling_guidance: null,
        llm_explanation: null,
      })

    case 'smartphone_success':
      return validateClassificationResponse({
        predicted_category: 'smartphone',
        confidence: 0.87,
        is_confident: true,
        confidence_threshold: 0.6,
        uncertainty_notice: null,
        image: metadata,
        recycling_guidance: MOCK_RECYCLING_ENTRIES.smartphone,
        llm_explanation: null,
      })

    case 'high_confidence':
    default:
      return validateClassificationResponse({
        predicted_category: 'battery',
        confidence: 0.91,
        is_confident: true,
        confidence_threshold: 0.6,
        uncertainty_notice: null,
        image: metadata,
        recycling_guidance: MOCK_RECYCLING_ENTRIES.battery,
        llm_explanation: null,
      })
  }
}
