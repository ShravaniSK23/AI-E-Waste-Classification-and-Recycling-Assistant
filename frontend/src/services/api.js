import axios from 'axios'

const DEFAULT_TIMEOUT_MS = 15000

/**
 * Resolve API base URL without duplicating `/api` segments.
 * In local Vite development, returns '' so `/api/*` requests flow through
 * the Vite development proxy (`vite.config.js`) to the configured backend.
 */
export function resolveApiBaseUrl({
  isDev = import.meta.env.DEV,
  configuredBaseUrl = import.meta.env.VITE_API_BASE_URL,
} = {}) {
  if (isDev) {
    return ''
  }

  if (!configuredBaseUrl) {
    return ''
  }

  return String(configuredBaseUrl)
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '')
}

export const apiClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
  },
})
