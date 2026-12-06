import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  AcademicCapIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  ShieldCheckIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import { CapNestLogo } from '../components/layout/CapNestLogo'
import { useAuth } from '../contexts/AuthContext'
import { api, extractApiError, type ApiResponse } from '../lib/api'
import type {
  MessageResponse,
  OtpPreviewResponse,
  ResendOtpRequestPayload,
  ResetPasswordRequestPayload,
} from '../types/api'

const DEMO_ACCOUNTS = [
  {
    label: 'Citizen / Shark Investor',
    email: 'investor@capnest.pk',
    roleBadge: 'INVESTOR',
    note: 'Bilal Tariq · KYC Approved · Rs 485K Escrow + Shark Deal Room',
    icon: UserGroupIcon,
  },
  {
    label: 'Retail Citizen Backer (Rs 500+)',
    email: 'sara.malik@capnest.pk',
    roleBadge: 'RETAIL SPV',
    note: 'Sara Malik · KYC Approved · Micro-Ticket Backer',
    icon: UserGroupIcon,
  },
  {
    label: 'Pvt-Ltd Startup Founder',
    email: 'founder@capnest.pk',
    roleBadge: 'FOUNDER',
    note: 'Dr. Zoya Sikandar · ZaraiSense (NIC Graduate) & KhyberSolar',
    icon: BriefcaseIcon,
  },
  {
    label: 'NIC / BIC Cohort Director',
    email: 'incubator@capnest.pk',
    roleBadge: 'INCUBATOR',
    note: 'Tariq Mahmood · NIC Islamabad & BIC Cohort Endorsements',
    icon: AcademicCapIcon,
  },
  {
    label: 'Human Compliance & Escrow Officer',
    email: 'admin@capnest.pk',
    roleBadge: 'ADMIN',
    note: 'Amina Qureshi · Sentinel AI Triage, KYC OCR & Final Bank Command',
    icon: ShieldCheckIcon,
  },
]

export const LoginPage: React.FC = () => {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const fromPath = (location.state as { from?: string })?.from || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Password Recovery Modal State
  const [resetOpen, setResetOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetOtp, setResetOtp] = useState('')
  const [resetNewPassword, setResetNewPassword] = useState('')
  const [sandboxResetCode, setSandboxResetCode] = useState<string | null>(null)
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const loggedUser = await login(email.trim(), password)
      toast.success(`Welcome back, ${loggedUser.full_name}`)
      if (!loggedUser.email_verified) {
        navigate('/verify-email')
      } else {
        navigate(fromPath)
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Invalid credentials'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail)
    setPassword('CapNest@2026')
    setSubmitting(true)
    try {
      const loggedUser = await login(demoEmail, 'CapNest@2026')
      toast.success(`Signed in as ${loggedUser.full_name} (${loggedUser.role.toUpperCase()})`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  const requestPasswordResetOtp = async () => {
    if (!resetEmail.trim()) {
      toast.error('Enter your registered email address')
      return
    }
    try {
      const res = await api.post<
        OtpPreviewResponse,
        ApiResponse<OtpPreviewResponse>,
        ResendOtpRequestPayload
      >('/auth/resend-otp', {
        email: resetEmail.trim(),
        purpose: 'reset_password',
      })
      setSandboxResetCode(res.data.sandbox_otp_preview || null)
      setResetStep('confirm')
      toast.success('6-digit recovery code issued')
    } catch (err) {
      toast.error(extractApiError(err))
    }
  }

  const confirmPasswordReset = async () => {
    try {
      await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        ResetPasswordRequestPayload
      >('/auth/reset-password', {
        email: resetEmail.trim(),
        otp_code: resetOtp.trim(),
        new_password: resetNewPassword,
      })
      toast.success('Password updated! Sign in with your new password.')
      setResetOpen(false)
      setEmail(resetEmail.trim())
      setResetStep('request')
    } catch (err) {
      toast.error(extractApiError(err))
    }
  }

  return (
    <div className="hero-naya-mesh min-h-[calc(100vh-76px)] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Sign-In Card */}
          <div className="space-y-6 rounded-3xl border border-[#BBF7D0] bg-white p-8 shadow-lg sm:p-10 lg:col-span-6">
            <div>
              <CapNestLogo showTagline={false} />
              <h1 className="mt-4 font-display text-3xl font-bold text-[#0A0F0D]">
                Sign in to CapNest
              </h1>
              <p className="mt-1 text-sm text-[#4B5563]">
                Access your Rs 500+ SPV investments, Raast Escrow sub-ledger, or Shark M&amp;A Deal Rooms.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#111827]">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="investor@capnest.pk"
                  className="mt-1.5 w-full rounded-xl border border-[#D1D5DB] bg-[#FAFCFA] px-4 py-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-[#111827]">Password</label>
                  <button
                    type="button"
                    onClick={() => setResetOpen(true)}
                    className="text-xs font-semibold text-[#16A34A] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="mt-1.5 w-full rounded-xl border border-[#D1D5DB] bg-[#FAFCFA] px-4 py-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-emerald w-full py-3.5 text-sm">
                {submitting ? 'Authenticating...' : 'Sign In'}
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </form>

            <p className="border-t border-[#E5E7EB] pt-4 text-center text-xs text-[#4B5563]">
              New to CapNest?{' '}
              <Link to="/register" className="font-bold text-[#16A34A] hover:underline">
                Create Citizen Investor or Startup Account &rarr;
              </Link>
            </p>
          </div>

          {/* Right: 1-Click Role Switcher for Live Evaluation */}
          <div className="forest-stage rounded-3xl p-7 text-white shadow-xl sm:p-8 lg:col-span-6">
            <span className="inline-flex rounded-full bg-[#FACC15]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
              1-Click Live RBAC Role Switcher (`CapNest@2026`)
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold text-white">
              Test Every Role End-to-End Instantly
            </h2>
            <p className="mt-1 text-xs text-[#DCFCE7]/85">
              Click any verified account below to test Citizen Rs 500 Micro-Investing, Shark Buyouts, Founder
              Milestone Proofs, NIC Cohort Seals, or Human Compliance Command:
            </p>

            <div className="mt-5 space-y-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemoLogin(acc.email)}
                  className="forest-glass-card flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left transition hover:border-[#FACC15]/60"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 rounded-xl bg-[#16A34A]/30 p-2 text-[#FACC15]">
                      <acc.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{acc.label}</span>
                        <span className="rounded bg-[#FACC15] px-2 py-0.5 text-[10px] font-bold text-[#052E16]">
                          {acc.roleBadge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#DCFCE7]/80">{acc.note}</p>
                    </div>
                  </div>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-[#FACC15]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Password Reset Modal */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-7 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-[#0A0F0D]">Reset Password</h3>
            {resetStep === 'request' ? (
              <>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  className="w-full rounded-xl border border-[#D1D5DB] px-4 py-2.5 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetOpen(false)}
                    className="rounded-full border px-4 py-2 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={requestPasswordResetOtp}
                    className="btn-emerald px-5 py-2 text-xs"
                  >
                    Send 6-Digit Code
                  </button>
                </div>
              </>
            ) : (
              <>
                {sandboxResetCode && (
                  <p className="rounded-xl bg-[#F0FDF4] p-3 num-mono text-xs text-[#15803D]">
                    Sandbox OTP Preview: <strong>{sandboxResetCode}</strong>
                  </p>
                )}
                <input
                  type="text"
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                  placeholder="6-digit OTP code"
                  className="w-full rounded-xl border border-[#D1D5DB] px-4 py-2.5 num-mono text-sm"
                />
                <input
                  type="password"
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="New strong password (8+ chars)"
                  className="w-full rounded-xl border border-[#D1D5DB] px-4 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={confirmPasswordReset}
                  className="btn-emerald w-full py-2.5 text-xs"
                >
                  Confirm New Password
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
