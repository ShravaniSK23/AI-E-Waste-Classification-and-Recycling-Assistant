import { getEnvConfig } from '../utils/env'
import { apiClient } from './api'
import { ApiServiceError, normalizeApiError } from './apiErrors'
import { mockAskAssistant } from './mock/mockAssistant'
import { validateAssistantResponse } from './responseValidators'

export const MAX_ASSISTANT_QUESTION_LENGTH = 1000
export const MAX_PREDICTED_CATEGORY_LENGTH = 120

/**
 * Submit a single question to POST /api/assistant.
 * Strictly sends only { question, predicted_category, recycling_context }
 * without unsupported conversation history fields.
 */
export async function askAssistant(
  { question, predicted_category = null, recycling_context = null },
  {
    signal,
    useMockApi = getEnvConfig().useMockApi,
    scenario = 'default',
    delayMs = 400,
  } = {},
) {
  const trimmedQuestion = String(question || '').trim()
  if (!trimmedQuestion) {
    throw new ApiServiceError({
      message: 'Please enter a question before sending.',
      code: 'validation_error',
      status: 422,
    })
  }

  if (trimmedQuestion.length > MAX_ASSISTANT_QUESTION_LENGTH) {
    throw new ApiServiceError({
      message: `Question must be at most ${MAX_ASSISTANT_QUESTION_LENGTH} characters.`,
      code: 'validation_error',
      status: 422,
    })
  }

  const normalizedCategory =
    typeof predicted_category === 'string' && predicted_category.trim()
      ? predicted_category.trim().slice(0, MAX_PREDICTED_CATEGORY_LENGTH)
      : null

  const payload = {
    question: trimmedQuestion,
    predicted_category: normalizedCategory,
    recycling_context: recycling_context ?? null,
  }

  if (useMockApi) {
    return mockAskAssistant(payload, { signal, scenario, delayMs })
  }

  try {
    const response = await apiClient.post('/api/assistant', payload, {
      signal,
    })
    return validateAssistantResponse(response.data)
  } catch (error) {
    throw normalizeApiError(error)
  }
}
