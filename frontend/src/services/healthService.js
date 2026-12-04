import { getEnvConfig } from '../utils/env'
import { apiClient } from './api'
import { normalizeApiError } from './apiErrors'
import { mockGetHealth } from './mock/mockHealth'
import { validateHealthResponse } from './responseValidators'

export async function getHealthStatus({
  signal,
  useMockApi = getEnvConfig().useMockApi,
} = {}) {
  if (useMockApi) {
    return mockGetHealth()
  }

  try {
    const response = await apiClient.get('/api/health', { signal })
    return validateHealthResponse(response.data)
  } catch (error) {
    throw normalizeApiError(error)
  }
}
