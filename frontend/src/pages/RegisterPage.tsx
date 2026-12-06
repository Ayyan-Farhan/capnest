import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  AcademicCapIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import { CapNestLogo } from '../components/layout/CapNestLogo'
import { useAuth } from '../contexts/AuthContext'
import { extractApiError } from '../lib/api'
import type { RegisterRequestPayload } from '../types/api'

const PAKISTAN_CITIES = [
  'Islamabad',
  'Lahore',
  'Karachi',
  'Rawalpindi',
  'Peshawar',
  'Faisalabad',
  'Sialkot',
  'Multan',
  'Quetta',
  'Hyderabad',
]

export const RegisterPage: React.FC = () => {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [role, setRole] = useState<RegisterRequestPayload['role']>('investor')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('+92-300-')
  const [city, setCity] = useState('Islamabad')
  const [organizationName, setOrganizationName] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const pwChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    number: /\d/.test(password),
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pwChecks.length) {
      toast.error('Password must be at least 8 characters long.')
      return
    }
    setSubmitting(true)
    try {
      const { sandboxOtp } = await register({
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        phone: phone.trim(),
        city,
        role,
        organization_name: organizationName.trim() || undefined,
      })
      toast.success('Account created! Verify your 6-digit email OTP to activate full access.')
      navigate('/verify-email', { state: { email: email.trim(), sandboxOtp } })
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="surface-card p-8 sm:p-10 space-y-8">
        <div className="border-b border-[#ECE8DF] pb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <CapNestLogo subtitle={false} />
            <h1 className="font-serif text-3xl text-[#0B1220] mt-3">
              Open Your CapNest Syndicate Account
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              Select your ecosystem track below. Every account includes cryptographic Email OTP
              verification and segregated Partner-Bank Escrow sub-ledger access.
            </p>
          </div>
          <Link to="/login" className="btn-ivory text-xs">
            Already registered? Sign In
          </Link>
        </div>

        {/* 3-Role Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: 'investor' as RegisterRequestPayload['role'],
              title: 'Citizen / Angel Investor',
              desc: 'Invest from PKR 5,000 via Single-Line Nominee SPVs & Musharakah.',
              icon: UserGroupIcon,
            },
            {
              id: 'founder' as RegisterRequestPayload['role'],
              title: 'Startup Founder',
              desc: 'Register your SECP (Pvt.) Ltd. venture & unlock PSF 30% grants.',
              icon: BriefcaseIcon,
            },
            {
              id: 'incubator' as RegisterRequestPayload['role'],
              title: 'NIC / BIC Partner',
              desc: 'Verify cohort alumni & publish official due-diligence endorsements.',
              icon: AcademicCapIcon,
            },
          ].map((item) => {
            const selected = role === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={`text-left rounded-xl p-4 border transition-all ${
                  selected
                    ? 'bg-[#0B1220] text-white border-[#0B1220] shadow-md'
                    : 'bg-[#FAF8F4] text-[#0B1220] border-[#DFDAD0] hover:border-[#B45309]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <item.icon className={`h-5 w-5 ${selected ? 'text-amber-400' : 'text-[#B45309]'}`} />
                  {selected && (
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                      SELECTED
                    </span>
                  )}
                </div>
                <div className="font-semibold text-sm">{item.title}</div>
                <p className={`mt-1 text-xs leading-relaxed ${selected ? 'text-slate-300' : 'text-[#647084]'}`}>
                  {item.desc}
                </p>
              </button>
            )
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1.5">
                Legal Full Name (As on NADRA CNIC)
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Zainab Hassan"
                className="input-capnest"
              />
              <p className="mt-1 text-[11px] text-[#647084]">
                Must match your Pakistani Bank IBAN Account Title during KYC.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1.5">
                Email / Gmail / Institutional Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com or @students.au.edu.pk"
                className="input-capnest"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1.5">
                Pakistani Mobile Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92-300-1234567"
                className="input-capnest font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1.5">
                City
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input-capnest"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {role !== 'investor' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1.5">
                {role === 'founder'
                  ? 'Proposed or Registered (Private) Limited Company Name'
                  : 'Incubation Center / University BIC Name'}
              </label>
              <input
                type="text"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder={
                  role === 'founder'
                    ? 'e.g., IndusBio Diagnostics (Private) Limited'
                    : 'e.g., NIC Islamabad / Air University BIC'
                }
                className="input-capnest"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1.5">
              Account Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="input-capnest"
            />
            <div className="mt-2 flex flex-wrap gap-4 text-xs">
              <span className={`inline-flex items-center gap-1 ${pwChecks.length ? 'text-emerald-700 font-medium' : 'text-[#647084]'}`}>
                <CheckCircleIcon className="h-4 w-4" /> 8+ characters
              </span>
              <span className={`inline-flex items-center gap-1 ${pwChecks.upper ? 'text-emerald-700 font-medium' : 'text-[#647084]'}`}>
                <CheckCircleIcon className="h-4 w-4" /> Uppercase letter
              </span>
              <span className={`inline-flex items-center gap-1 ${pwChecks.number ? 'text-emerald-700 font-medium' : 'text-[#647084]'}`}>
                <CheckCircleIcon className="h-4 w-4" /> Number
              </span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-obsidian w-full py-3">
            {submitting ? 'Creating Account & Issuing Email OTP...' : 'Create Account & Verify Email OTP'}
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  )
}
