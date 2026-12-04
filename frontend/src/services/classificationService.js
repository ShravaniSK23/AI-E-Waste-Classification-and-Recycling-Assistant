import { getEnvConfig } from '../utils/env'
import { apiClient } from './api'
import { normalizeApiError } from './apiErrors'
import { mockClassifyImage } from './mock/mockClassification'
import { getRecyclingGuidance } from './recyclingService'
import { validateClassificationResponse } from './responseValidators'

export async function classifyImage({
  file,
  imageMeta,
  signal,
  useMockApi = getEnvConfig().useMockApi,
  scenario = 'high_confidence',
  delayMs = 450,
} = {}) {
  if (useMockApi) {
    return mockClassifyImage({
      file,
      imageMeta,
      signal,
      scenario,
      delayMs,
    })
  }

  const formData = new FormData()
  formData.append('file', file)

  try {
    const response = await apiClient.post('/api/classify', formData, {
      signal,
    })
    return validateClassificationResponse(response.data)
  } catch (error) {
    throw normalizeApiError(error)
  }
}

/**
 * Execute image classification and reuse embedded recycling_guidance when present.
 * Only attempts a fallback GET /api/recycling/{category} lookup when guidance is
 * absent and the prediction is confident. A failed guidance lookup never discards
 * an otherwise valid classification result.
 */
export async function classifyWithGuidance({
  file,
  imageMeta,
  signal,
  useMockApi = getEnvConfig().useMockApi,
  scenario = 'high_confidence',
  delayMs = 450,
} = {}) {
  const classification = await classifyImage({
    file,
    imageMeta,
    signal,
    useMockApi,
    scenario,
    delayMs,
  })

  if (classification.recycling_guidance) {
    return {
      classification,
      guidanceError: null,
    }
  }

  if (!classification.is_confident) {
    return {
      classification,
      guidanceError: null,
    }
  }

  try {
    const guidance = await getRecyclingGuidance(
      classification.predicted_category,
      {
        signal,
        useMockApi,
        delayMs: useMockApi ? 100 : undefined,
      },
    )
    return {
      classification: {
        ...classification,
        recycling_guidance: guidance,
      },
      guidanceError: null,
    }
  } catch (error) {
    const normalized = normalizeApiError(error)
    if (normalized.isCancelled) {
      throw normalized
    }
    return {
      classification: {
        ...classification,
        recycling_guidance: null,
      },
      guidanceError: normalized,
    }
  }
}
