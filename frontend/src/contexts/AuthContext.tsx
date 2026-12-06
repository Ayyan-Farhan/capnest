import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, getStoredToken, setStoredToken, type ApiResponse } from '../lib/api'
import type { UserProfile } from '../types/capnest'
import type {
  LoginRequestPayload,
  RegisterRequestPayload,
  ResendOtpRequestPayload,
  VerifyEmailRequestPayload,
} from '../types/api'

interface AuthTokenResponse {
  access_token: string
  token_type: string
  user: UserProfile
}

interface RegisterResponse extends AuthTokenResponse {
  message: string
  email_delivery: OtpEmailDelivery
  sandbox_otp_preview?: string
}

interface VerifyEmailResponse {
  message: string
  user: UserProfile
}

interface ResendOtpResponse {
  message: string
  email_delivery: OtpEmailDelivery
  sandbox_otp_preview?: string
}

interface CurrentUserResponse {
  user: UserProfile
  stats: Record<string, number>
}

interface OtpEmailDelivery {
  sent_via_smtp: boolean
  channel: 'gmail_smtp' | 'sandbox_relay'
  smtp_note?: string
}

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  lastSandboxOtp: string | null
  login: (email: string, password: string) => Promise<UserProfile>
  register: (payload: RegisterRequestPayload) => Promise<{ user: UserProfile; sandboxOtp?: string }>
  verifyEmailOtp: (email: string, otpCode: string) => Promise<UserProfile>
  resendOtp: (email: string, purpose?: string) => Promise<{ sandboxOtp?: string }>
  refreshUser: () => Promise<UserProfile | null>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [lastSandboxOtp, setLastSandboxOtp] = useState<string | null>(null)

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const res = await api.get<CurrentUserResponse>('/auth/me')
      setUser(res.data.user)
      return res.data.user
    } catch {
      setStoredToken(null)
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = async (email: string, password: string): Promise<UserProfile> => {
    const res = await api.post<
      AuthTokenResponse,
      ApiResponse<AuthTokenResponse>,
      LoginRequestPayload
    >('/auth/login', { email, password })
    setStoredToken(res.data.access_token)
    setUser(res.data.user)
    return res.data.user
  }

  const register = async (payload: RegisterRequestPayload) => {
    const res = await api.post<
      RegisterResponse,
      ApiResponse<RegisterResponse>,
      RegisterRequestPayload
    >('/auth/register', payload)
    setStoredToken(res.data.access_token)
    setUser(res.data.user)
    const otp = res.data.sandbox_otp_preview
    setLastSandboxOtp(otp || null)
    return { user: res.data.user, sandboxOtp: otp }
  }

  const verifyEmailOtp = async (email: string, otpCode: string): Promise<UserProfile> => {
    const request: VerifyEmailRequestPayload = { email, otp_code: otpCode }
    const res = await api.post<
      VerifyEmailResponse,
      ApiResponse<VerifyEmailResponse>,
      VerifyEmailRequestPayload
    >('/auth/verify-email', request)
    setUser(res.data.user)
    setLastSandboxOtp(null)
    return res.data.user
  }

  const resendOtp = async (email: string, purpose = 'verify_email') => {
    const request: ResendOtpRequestPayload = { email, purpose }
    const res = await api.post<
      ResendOtpResponse,
      ApiResponse<ResendOtpResponse>,
      ResendOtpRequestPayload
    >('/auth/resend-otp', request)
    const otp = res.data.sandbox_otp_preview
    if (otp) setLastSandboxOtp(otp)
    return { sandboxOtp: otp }
  }

  const logout = () => {
    setStoredToken(null)
    setUser(null)
    setLastSandboxOtp(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        lastSandboxOtp,
        login,
        register,
        verifyEmailOtp,
        resendOtp,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
