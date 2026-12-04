import { getEnvConfig } from '../utils/env'
import { apiClient } from './api'
import { normalizeApiError } from './apiErrors'
import { mockGetRecyclingGuidance } from './mock/mockRecycling'
import { validateRecyclingGuidanceResponse } from './responseValidators'

export async function getRecyclingGuidance(
  category,
  {
    signal,
    useMockApi = getEnvConfig().useMockApi,
    scenario = 'default',
    delayMs = 150,
  } = {},
) {
  const encodedCategory = encodeURIComponent(String(category || '').trim())

  if (useMockApi) {
    return mockGetRecyclingGuidance(category, { signal, scenario, delayMs })
  }

  try {
    const response = await apiClient.get(`/api/recycling/${encodedCategory}`, {
      signal,
    })
    return validateRecyclingGuidanceResponse(response.data)
  } catch (error) {
    throw normalizeApiError(error)
  }
}
