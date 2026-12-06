import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, getStoredToken, setStoredToken } from '../lib/api'
import type { UserProfile, UserRole } from '../types/capnest'

interface RegisterPayload {
  email: string
  password: string
  full_name: string
  phone?: string
  city?: string
  role: UserRole
  organization_name?: string
}

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  lastSandboxOtp: string | null
  login: (email: string, password: string) => Promise<UserProfile>
  register: (payload: RegisterPayload) => Promise<{ user: UserProfile; sandboxOtp?: string }>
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
      const res = await api.get('/auth/me')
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
    const res = await api.post('/auth/login', { email, password })
    setStoredToken(res.data.access_token)
    setUser(res.data.user)
    return res.data.user
  }

  const register = async (payload: RegisterPayload) => {
    const res = await api.post('/auth/register', payload)
    setStoredToken(res.data.access_token)
    setUser(res.data.user)
    const otp = res.data.sandbox_otp_preview as string | undefined
    setLastSandboxOtp(otp || null)
    return { user: res.data.user as UserProfile, sandboxOtp: otp }
  }

  const verifyEmailOtp = async (email: string, otpCode: string): Promise<UserProfile> => {
    const res = await api.post('/auth/verify-email', { email, otp_code: otpCode })
    setUser(res.data.user)
    setLastSandboxOtp(null)
    return res.data.user
  }

  const resendOtp = async (email: string, purpose = 'verify_email') => {
    const res = await api.post('/auth/resend-otp', { email, purpose })
    const otp = res.data.sandbox_otp_preview as string | undefined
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
