/**
 * Read public frontend environment configuration safely.
 * Defaults to demonstration (mock) mode when VITE_USE_MOCK_API is unset.
 */
export function getEnvConfig() {
  const rawMockFlag = import.meta.env.VITE_USE_MOCK_API
  const useMockApi =
    rawMockFlag === undefined ||
    rawMockFlag === '' ||
    String(rawMockFlag).toLowerCase() !== 'false'

  const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

  return {
    useMockApi,
    apiBaseUrl,
  }
}
