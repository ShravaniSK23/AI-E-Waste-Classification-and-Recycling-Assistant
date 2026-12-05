import axios from 'axios'

export class ApiServiceError extends Error {
  constructor({
    message,
    code = 'api_error',
    status = null,
    details = null,
    isCancelled = false,
    isNetworkError = false,
    isTimeout = false,
    isServiceUnavailable = false,
  }) {
    super(message)
    this.name = 'ApiServiceError'
    this.code = code
    this.status = status
    this.details = details
    this.isCancelled = isCancelled
    this.isNetworkError = isNetworkError
    this.isTimeout = isTimeout
    this.isServiceUnavailable = isServiceUnavailable
  }
}

function getFriendlyBackendMessage(code, rawMessage, status) {
  if (
    code === 'classifier_not_configured' ||
    code === 'classifier_not_integrated' ||
    code === 'classifier_model_missing' ||
    code === 'classifier_runtime_unavailable' ||
    code === 'vision_not_configured' ||
    code === 'vision_model_not_configured' ||
    code === 'vision_sdk_unavailable'
  ) {
    return rawMessage && typeof rawMessage === 'string'
      ? rawMessage
      : 'The backend image classification service is not ready (HTTP 503). Check backend configuration or enable Demo Mode.'
  }
  if (
    code === 'llm_not_configured' ||
    code === 'llm_not_integrated' ||
    code === 'llm_model_not_configured' ||
    code === 'llm_provider_unsupported' ||
    code === 'llm_sdk_unavailable'
  ) {
    return rawMessage && typeof rawMessage === 'string'
      ? rawMessage
      : 'The backend Gemini assistant is not configured yet (HTTP 503).'
  }
  if (rawMessage && typeof rawMessage === 'string') {
    return rawMessage
  }
  if (status === 503) {
    return 'This backend AI service is currently unavailable (HTTP 503).'
  }
  return 'The server returned an unexpected error response.'
}

export function normalizeApiError(error) {
  if (error instanceof ApiServiceError) {
    return error
  }

  if (
    axios.isCancel(error) ||
    error?.code === 'ERR_CANCELED' ||
    error?.name === 'AbortError' ||
    error?.name === 'CanceledError'
  ) {
    return new ApiServiceError({
      message: 'The request was cancelled.',
      code: 'request_cancelled',
      isCancelled: true,
    })
  }

  if (
    error?.code === 'ECONNABORTED' ||
    (typeof error?.message === 'string' &&
      error.message.toLowerCase().includes('timeout'))
  ) {
    return new ApiServiceError({
      message:
        'The request timed out while waiting for the backend server. Please try again.',
      code: 'request_timeout',
      isTimeout: true,
    })
  }

  if (!error?.response) {
    return new ApiServiceError({
      message:
        'Unable to reach the backend service. Check that the FastAPI server is running or use Demo Mode.',
      code: 'network_error',
      isNetworkError: true,
    })
  }

  const { status, data } = error.response
  const backendCode =
    data && typeof data.error === 'string' && data.error.trim()
      ? data.error.trim()
      : `http_${status}`
  const rawMessage =
    data && typeof data.message === 'string' ? data.message : null
  const details =
    data && typeof data.details === 'object' ? data.details : null

  return new ApiServiceError({
    message: getFriendlyBackendMessage(backendCode, rawMessage, status),
    code: backendCode,
    status,
    details,
    isServiceUnavailable: status === 503,
  })
}
