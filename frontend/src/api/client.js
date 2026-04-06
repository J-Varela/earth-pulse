function trimTrailingSlash(value) {
  return value.replace(/\/+$/, '')
}

function getOriginUrl() {
  if (typeof window === 'undefined') {
    return null
  }

  return window.location.origin
}

function getApiBaseUrl() {
  const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL
  if (configuredBaseUrl) {
    return trimTrailingSlash(configuredBaseUrl)
  }

  const originUrl = getOriginUrl()
  return originUrl ? trimTrailingSlash(originUrl) : 'http://localhost:8000'
}

function getWsBaseUrl() {
  const configuredBaseUrl = import.meta.env.VITE_WS_BASE_URL
  if (configuredBaseUrl) {
    return trimTrailingSlash(configuredBaseUrl)
  }

  const originUrl = getOriginUrl()
  if (!originUrl) {
    return 'ws://localhost:8000'
  }

  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return trimTrailingSlash(originUrl.replace(/^https?:/, wsProtocol))
}

export const API_BASE_URL = getApiBaseUrl()
export const WS_BASE_URL = getWsBaseUrl()
