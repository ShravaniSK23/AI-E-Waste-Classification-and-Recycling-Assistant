import { getEnvConfig } from '../utils/env'
import { apiClient } from './api'
import { ApiServiceError, normalizeApiError } from './apiErrors'
import { mockAskAssistant } from './mock/mockAssistant'
import { validateAssistantResponse } from './responseValidators'

export const MAX_ASSISTANT_QUESTION_LENGTH = 1000
export const MAX_PREDICTED_CATEGORY_LENGTH = 120

/**
 * Submit a question to POST /api/assistant with optional classification context
 * and conversation history.
 */
export async function askAssistant(
  {
    question,
    predicted_category = null,
    recycling_context = null,
    conversation_history = [],
  },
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

  const normalizedHistory = Array.isArray(conversation_history)
    ? conversation_history
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' &&
            item.content.trim().length > 0,
        )
        .slice(-12)
        .map((item) => ({
          role: item.role,
          content: item.content.trim().slice(0, 4000),
        }))
    : []

  const payload = {
    question: trimmedQuestion,
    predicted_category: normalizedCategory,
    recycling_context: recycling_context ?? null,
    ...(normalizedHistory.length > 0
      ? { conversation_history: normalizedHistory }
      : {}),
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
