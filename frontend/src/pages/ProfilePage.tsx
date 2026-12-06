import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  CheckBadgeIcon,
  KeyIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import { api, extractApiError, formatPKR, type ApiResponse } from '../lib/api'
import type {
  ChangePasswordRequestPayload,
  MessageResponse,
  UpdateProfileRequestPayload,
} from '../types/api'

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

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth()

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [city, setCity] = useState(user?.city || 'Islamabad')
  const [organizationName, setOrganizationName] = useState(user?.organization_name || '')
  const [annualIncome, setAnnualIncome] = useState<number>(user?.annual_income_pkr || 0)
  const [fbrFiler, setFbrFiler] = useState<boolean>(user?.fbr_filer ?? true)
  const [iban, setIban] = useState(user?.iban || '')
  const [savingProfile, setSavingProfile] = useState(false)

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [savingPw, setSavingPw] = useState(false)

  if (!user) return null

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const res = await api.put<
        MessageResponse,
        ApiResponse<MessageResponse>,
        UpdateProfileRequestPayload
      >('/auth/profile', {
        full_name: fullName.trim(),
        phone: phone.trim(),
        city,
        organization_name: organizationName.trim(),
        annual_income_pkr: annualIncome,
        fbr_filer: fbrFiler,
        iban: iban.trim() || undefined,
      })
      toast.success(res.data.message)
      await refreshUser()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPw(true)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        ChangePasswordRequestPayload
      >('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      })
      toast.success(res.data.message)
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Top Identity & Role Card */}
      <div className="surface-obsidian p-7 sm:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300">
            <UserCircleIcon className="h-9 w-9" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-3xl text-white">{user.full_name}</h1>
              <span className="rounded bg-amber-500 px-2.5 py-0.5 font-mono text-xs font-bold uppercase text-[#0B1220]">
                {user.role}
              </span>
            </div>
            <p className="font-mono text-xs text-slate-300 mt-1">
              {user.email} · {user.city || 'Pakistan'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              user.email_verified
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
            }`}
          >
            <CheckBadgeIcon className="h-4 w-4" />
            {user.email_verified ? 'Email OTP Verified' : 'Email Unverified'}
          </span>

          <Link
            to="/kyc"
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <ShieldCheckIcon className="h-4 w-4 text-amber-300" />
            KYC: {user.kyc_status.toUpperCase()}
          </Link>
        </div>
      </div>

      {/* Summary Compliance Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="surface-card p-4">
          <div className="text-xs text-[#647084]">NADRA CNIC</div>
          <div className="font-mono text-sm font-semibold text-[#0B1220] mt-1">
            {user.cnic || 'Not Submitted'}
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#647084]">Linked 1LINK Bank</div>
          <div className="font-semibold text-sm text-[#0B1220] mt-1 truncate">
            {user.bank_name || 'Not Linked'}
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#647084]">FBR ATL Tax Tier</div>
          <div className="font-mono text-sm font-semibold text-[#0F3D3E] mt-1">
            {user.fbr_filer ? 'ATL Filer (15% CGT)' : 'Non-Filer (30% CGT)'}
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#647084]">Protection Classification</div>
          <div className="font-mono text-sm font-semibold text-[#B45309] mt-1 uppercase">
            {user.investor_tier.replace('_', ' ')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile Details Form */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-7 surface-card p-6 sm:p-8 space-y-5">
          <h2 className="font-serif text-2xl text-[#0B1220]">
            Identity, Bank IBAN &amp; Tax Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1">
                Legal Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-capnest"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1">
                Mobile Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-capnest font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1">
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

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1">
                Organization / Syndicate / Cohort
              </label>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Optional"
                className="input-capnest"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1">
                Annual Income (PKR)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={annualIncome}
                onChange={(e) => setAnnualIncome(Number(e.target.value))}
                className="input-capnest font-mono"
              />
              <p className="mt-1 text-[11px] text-[#647084]">
                Current: {formatPKR(annualIncome)} (&ge; PKR 5M unlocks Eligible Angel Track)
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1">
                24-Character Pakistani IBAN
              </label>
              <input
                type="text"
                maxLength={24}
                value={iban}
                onChange={(e) => setIban(e.target.value.replace(/\s+/g, '').toUpperCase())}
                placeholder="PK36MEZN0002840104928173"
                className="input-capnest font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-[#FAF8F4] border border-[#E4E0D6] p-3.5">
            <span className="text-xs font-medium text-[#0B1220]">FBR Active Taxpayer (ATL) Filer</span>
            <input
              type="checkbox"
              checked={fbrFiler}
              onChange={(e) => setFbrFiler(e.target.checked)}
              className="h-4 w-4 accent-[#0B1220]"
            />
          </div>

          <button type="submit" disabled={savingProfile} className="btn-obsidian">
            {savingProfile ? 'Saving Changes...' : 'Save Profile & Tax Preferences'}
          </button>
        </form>

        {/* Security & Password Card */}
        <form onSubmit={handleChangePassword} className="lg:col-span-5 surface-card p-6 sm:p-8 space-y-5 h-fit">
          <div className="flex items-center gap-2">
            <KeyIcon className="h-5 w-5 text-[#B45309]" />
            <h2 className="font-serif text-2xl text-[#0B1220]">Account Security</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-capnest"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#334155] mb-1">
              New Password (Min 8 Characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-capnest"
            />
          </div>

          <button type="submit" disabled={savingPw} className="btn-copper w-full">
            {savingPw ? 'Updating Password...' : 'Rotate Password'}
          </button>
        </form>
      </div>
    </div>
  )
}
