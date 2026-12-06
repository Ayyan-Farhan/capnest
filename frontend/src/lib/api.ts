import axios, { type AxiosResponse } from 'axios'

export type ApiResponse<T> = AxiosResponse<T>

const TOKEN_STORAGE_KEY = 'capnest_access_token'

export const api = axios.create({
  baseURL: '/api',
  timeout: 25000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

export function extractApiError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && detail.length > 0) {
      return detail.map((d) => d?.msg || JSON.stringify(d)).join('; ')
    }
    if (err.response?.data?.message) return String(err.response.data.message)
  }
  if (err instanceof Error) return err.message
  return fallback
}

export const extractErrorMessage = extractApiError

export function formatPKR(
  amount: number | undefined | null,
  options: Intl.NumberFormatOptions = { maximumFractionDigits: 0 }
): string {
  const num = Number(amount || 0)
  return `Rs ${num.toLocaleString('en-PK', options)}`
}

export function formatCompactPKR(amount: number | undefined | null): string {
  const num = Number(amount || 0)
  if (num >= 1_000_000_000) {
    return `Rs ${(num / 1_000_000_000).toFixed(2)}B`
  }
  if (num >= 1_000_000) {
    return `Rs ${(num / 1_000_000).toFixed(2)}M`
  }
  if (num >= 1_000) {
    return `Rs ${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`
  }
  return `Rs ${num.toFixed(0)}`
}

export function formatInstrumentLabel(instrument: string | undefined): string {
  if (instrument === 'diminishing_musharakah_revshare') {
    return 'Diminishing Musharakah (Revenue-Share)'
  }
  return 'Shirkat-ul-Aqd (Nominee SPV Equity)'
}

export default api
