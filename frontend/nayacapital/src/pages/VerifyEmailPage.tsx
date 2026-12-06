import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowPathIcon, CheckBadgeIcon, EnvelopeOpenIcon } from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import { extractApiError } from '../lib/api'

export const VerifyEmailPage: React.FC = () => {
  const { user, lastSandboxOtp, verifyEmailOtp, resendOtp } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const navState = (location.state as { email?: string; sandboxOtp?: string }) || {}
  const targetEmail = user?.email || navState.email || ''
  const previewOtp = navState.sandboxOtp || lastSandboxOtp

  const [otpCode, setOtpCode] = useState(previewOtp || '')
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)

  if (user?.email_verified) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="surface-card p-8 text-center space-y-4">
          <CheckBadgeIcon className="mx-auto h-12 w-12 text-emerald-700" />
          <h1 className="font-serif text-3xl text-[#0B1220]">Email Verified</h1>
          <p className="text-sm text-[#475569]">
            Your email ({user.email}) is verified. Proceed to NADRA CNIC &amp; IBAN KYC or your
            dashboard.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button onClick={() => navigate('/kyc')} className="btn-copper">
              Complete NADRA / IBAN KYC
            </button>
            <button onClick={() => navigate('/dashboard')} className="btn-ivory">
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    )
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetEmail) {
      toast.error('Please sign in first.')
      navigate('/login')
      return
    }
    if (otpCode.trim().length !== 6) {
      toast.error('Enter your 6-digit verification code.')
      return
    }
    setVerifying(true)
    try {
      const updated = await verifyEmailOtp(targetEmail, otpCode.trim())
      toast.success('Email verified successfully!')
      if (updated.role === 'investor') {
        navigate('/kyc')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setVerifying(false)
    }
  }

  const handleResend = async () => {
    if (!targetEmail) return
    setResending(true)
    try {
      const { sandboxOtp } = await resendOtp(targetEmail, 'verify_email')
      if (sandboxOtp) setOtpCode(sandboxOtp)
      toast.success('Fresh 6-digit OTP generated.')
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="surface-card p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1220] text-amber-400">
            <EnvelopeOpenIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-serif text-2xl text-[#0B1220]">Verify Your Email Address</h1>
            <p className="text-xs text-[#647084] font-mono">{targetEmail}</p>
          </div>
        </div>

        <p className="text-sm text-[#475569] leading-relaxed">
          Enter the 6-digit cryptographic OTP issued for your CapNest account. Email verification is
          required before NADRA CNIC KYC, startup registration, or escrow voucher generation.
        </p>

        {previewOtp && (
          <div className="rounded-xl bg-[#0B1220] text-white p-4 border border-amber-400/40 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-amber-300">
              <span>CapNest Transactional Mail Relay (Sandbox View)</span>
              <button
                type="button"
                onClick={() => setOtpCode(previewOtp)}
                className="underline hover:text-white"
              >
                Auto-Fill
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Your 6-digit verification code is:{' '}
              <span className="font-mono text-base font-bold text-amber-300 tracking-widest">
                {previewOtp}
              </span>
            </p>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1.5">
              6-Digit Verification Code
            </label>
            <input
              type="text"
              maxLength={6}
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="input-capnest text-center font-mono text-2xl tracking-[0.4em] py-3"
            />
          </div>

          <button type="submit" disabled={verifying} className="btn-obsidian w-full py-3">
            {verifying ? 'Verifying OTP...' : 'Confirm & Activate Account'}
          </button>
        </form>

        <div className="flex items-center justify-between pt-2 border-t border-[#ECE8DF] text-xs">
          <span className="text-[#647084]">Didn&apos;t receive the code?</span>
          <button
            type="button"
            disabled={resending}
            onClick={handleResend}
            className="inline-flex items-center gap-1 font-semibold text-[#B45309] hover:underline"
          >
            <ArrowPathIcon className="h-3.5 w-3.5" />
            {resending ? 'Sending...' : 'Issue New 6-Digit Code'}
          </button>
        </div>
      </div>
    </div>
  )
}
