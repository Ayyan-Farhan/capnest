import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  DocumentArrowUpIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import api, { extractErrorMessage, formatPKR, type ApiResponse } from '../lib/api'
import { MIN_INVESTMENT_PKR, PKR_AMOUNT_STEP_PKR } from '../lib/constants'
import type { StartupDeal, StartupSubmissionStatus } from '../types/capnest'
import type { MessageResponse, StartupCreateRequestPayload } from '../types/api'

const INCUBATOR_OPTIONS = [
  'NIC Islamabad',
  'NSTP (NUST Islamabad)',
  'Air University BIC',
  'NIC Lahore',
  'NIC Karachi',
  'NIC Peshawar',
  'NIC Sialkot',
  'NIC Faisalabad',
  'NIC Quetta',
  'LUMS Center for Entrepreneurship',
  'Independent',
]

export function StartupCreatePage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [submitting, setSubmitting] = useState(false)

  // Step 1: Venture Identity & Cohort
  const [name, setName] = useState('')
  const [tagline, setTagline] = useState('')
  const [sector, setSector] = useState('AgriTech')
  const [city, setCity] = useState('Islamabad')
  const [incubatorName, setIncubatorName] = useState('NIC Islamabad')
  const [story, setStory] = useState('')
  const [businessModel, setBusinessModel] = useState('')

  // Step 2: Strict SECP, FBR & ICAP Statutory Gate
  const [incStatus, setIncStatus] = useState<StartupSubmissionStatus>('pvt_ltd_registered')
  const [secpCuin, setSecpCuin] = useState('0261940')
  const [fbrNtn, setFbrNtn] = useState('8492014-7')
  const [corporateIban, setCorporateIban] = useState('PK54MEZN0009182736450192')
  const [psebCert, setPsebCert] = useState('PSEB-2026-ISB-7710')
  const [icapAuditor, setIcapAuditor] = useState('A.F. Ferguson & Co. (ICAP Chartered Accountants)')
  const [auditStatus, setAuditStatus] = useState('ICAP_AUDITED')
  const [uploadedDocs, setUploadedDocs] = useState<{ label: string; filename: string }[]>([])

  // Step 3: Round Terms, Rs 500+ Micro-Ticket, Shariah & Shark M&A
  const [instrument, setInstrument] = useState<StartupDeal['deal_instrument']>(
    'diminishing_musharakah_revshare'
  )
  const [fundingGoal, setFundingGoal] = useState(10000000)
  const [equityOffered, setEquityOffered] = useState(10)
  const [minInvestment, setMinInvestment] = useState(MIN_INVESTMENT_PKR)
  const [revSharePct, setRevSharePct] = useState(6.0)
  const [returnCap, setReturnCap] = useState(1.85)
  const [monthlyRev, setMonthlyRev] = useState(1450000)
  const [burnRate, setBurnRate] = useState(750000)
  const [openToShark, setOpenToShark] = useState(true)
  const [sharkAskPKR, setSharkAskPKR] = useState(85000000)
  const [debtRatio, setDebtRatio] = useState(8)
  const [cashRatio, setCashRatio] = useState(10)
  const [impureRatio, setImpureRatio] = useState(0)

  // Step 4: Structured Milestone Tranches (Must Sum to 100%)
  const [milestones, setMilestones] = useState([
    {
      title: 'Tranche 1 — Production Tooling & Commercial Deployment',
      description: 'Deploy initial verified customer contracts with FBR GST tax invoices.',
      deliverable_kpi: '100 live B2B deployments & verified bank collections',
      fund_percentage: 30,
      due_date_label: 'Month 1–3',
    },
    {
      title: 'Tranche 2 — Regional Scale-Up & Packhouse/Enterprise Rollout',
      description: 'Scale recurring monthly billing across Punjab & ICT.',
      deliverable_kpi: 'PKR 3.0M audited monthly recurring revenue',
      fund_percentage: 40,
      due_date_label: 'Month 4–7',
    },
    {
      title: 'Tranche 3 — Export / Nationwide Expansion & PSF Co-Grant',
      description: 'Unlock final scale tranche & Ignite PSF 30% matching milestone.',
      deliverable_kpi: 'Positive operating cash flow & ICAP annual audit sign-off',
      fund_percentage: 30,
      due_date_label: 'Month 8–12',
    },
  ])

  const totalPct = milestones.reduce((s, m) => s + Number(m.fund_percentage || 0), 0)
  const onboardingFee = incubatorName !== 'Independent' ? 7500 : 15000

  const handleDocAttach = (label: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setUploadedDocs((prev) => [...prev.filter((d) => d.label !== label), { label, filename: f.name }])
    toast.success(`Attached ${label}: ${f.name}`)
  }

  const validateStep = (s: number): boolean => {
    if (s === 1) {
      if (name.trim().length < 2 || tagline.trim().length < 8 || story.trim().length < 30) {
        toast.error('Please enter startup name, tagline (8+ chars), and full venture story (30+ chars).')
        return false
      }
    }
    if (s === 2 && incStatus === 'pvt_ltd_registered') {
      if (!/^\d{7}$/.test(secpCuin.trim())) {
        toast.error('SECP CUIN must be exactly 7 digits (e.g. 0261940).')
        return false
      }
      if (!/^\d{7}-\d$/.test(fbrNtn.trim())) {
        toast.error('Corporate FBR NTN must match XXXXXXX-X (e.g. 8492014-7).')
        return false
      }
      if (!corporateIban.trim().startsWith('PK') || corporateIban.replace(/\s/g, '').length !== 24) {
        toast.error('Corporate Bank IBAN must be 24 characters starting with PK.')
        return false
      }
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (Math.abs(totalPct - 100) > 0.01) {
      toast.error(`Milestone percentages must sum to 100% (currently ${totalPct}%).`)
      return
    }
    setSubmitting(true)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        StartupCreateRequestPayload
      >('/startups', {
        name,
        tagline,
        sector,
        city,
        incubator_name: incubatorName,
        story,
        business_model: businessModel,
        incorporation_status: incStatus,
        secp_cuin: incStatus === 'pvt_ltd_registered' ? secpCuin : undefined,
        fbr_ntn: incStatus === 'pvt_ltd_registered' ? fbrNtn : undefined,
        corporate_iban: incStatus === 'pvt_ltd_registered' ? corporateIban : undefined,
        pseb_cert_no: psebCert,
        icap_auditor_name: icapAuditor,
        audit_status: auditStatus,
        statutory_docs: uploadedDocs,
        deal_instrument: instrument,
        funding_goal: Number(fundingGoal),
        equity_offered: Number(equityOffered),
        min_investment: Math.max(MIN_INVESTMENT_PKR, Number(minInvestment)),
        revenue_share_percent: Number(revSharePct),
        return_cap_multiple: Number(returnCap),
        monthly_revenue_pkr: Number(monthlyRev),
        burn_rate_pkr: Number(burnRate),
        open_to_acquisition: openToShark,
        acquisition_ask_pkr: Number(sharkAskPKR),
        shariah_debt_ratio: Number(debtRatio),
        shariah_cash_ratio: Number(cashRatio),
        shariah_impure_income_ratio: Number(impureRatio),
        milestones,
      })
      toast.success(res.data.message || 'Venture submitted for Sentinel AI Triage & Human Compliance Sign-Off!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl overflow-hidden px-4 py-10 sm:px-6">
      {/* Strict Gated Step Header — Zero Overflow */}
      <div className="forest-stage rounded-3xl p-7 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">
              Strict SECP, FBR &amp; Milestone-Escrow Onboarding
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Register Your Startup on CapNest
            </h1>
          </div>
          <Link to="/fbr-launchpad" className="btn-gold px-4 py-2 text-xs">
            Starting from Zero? Open FBR &amp; SECP Guide
          </Link>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { n: 1, label: '1. Venture & NIC' },
            { n: 2, label: '2. SECP & FBR Gate' },
            { n: 3, label: '3. Round & Shark M&A' },
            { n: 4, label: '4. Escrow Tranches' },
          ].map((s) => (
            <div
              key={s.n}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                step === s.n
                  ? 'bg-[#FACC15] text-[#052E16]'
                  : step > s.n
                  ? 'bg-[#16A34A] text-white'
                  : 'bg-white/10 text-[#DCFCE7]'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 rounded-3xl border border-[#DCFCE7] bg-white p-6 shadow-sm sm:p-8">
        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#0A0F0D]">
              Step 1 — Venture Identity &amp; Incubator Cohort
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold">Startup Brand Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. PakCold Logistics"
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">Primary Pakistan City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">Sector</label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                >
                  {['AgriTech', 'HealthTech', 'Climate & Energy', 'FinTech', 'B2B SaaS', 'EdTech'].map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold">
                  Incubator Cohort ({formatPKR(onboardingFee)} Onboarding)
                </label>
                <select
                  value={incubatorName}
                  onChange={(e) => setIncubatorName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                >
                  {INCUBATOR_OPTIONS.map((inc) => (
                    <option key={inc} value={inc}>
                      {inc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold">One-Line Value Proposition (Tagline)</label>
              <input
                type="text"
                required
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Solar-powered cold storage reducing farm post-harvest loss by 42%"
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold">Full Venture Thesis &amp; Traction</label>
              <textarea
                rows={4}
                required
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Detail customer traction, contracts, problem solved, and competitive moat..."
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-3.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold">Revenue &amp; Unit Economics Model</label>
              <input
                type="text"
                value={businessModel}
                onChange={(e) => setBusinessModel(e.target.value)}
                placeholder="B2B SaaS + per-crate recurring cold-chain SLA"
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        {/* STEP 2: STRICT SECP, FBR & ICAP STATUTORY GATE */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#0A0F0D]">
              Step 2 — SECP CUIN, FBR Corporate NTN &amp; ICAP Audit Vault
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setIncStatus('pvt_ltd_registered')}
                className={`rounded-2xl border p-4 text-left text-xs ${
                  incStatus === 'pvt_ltd_registered'
                    ? 'border-[#16A34A] bg-[#F0FDF4]'
                    : 'border-[#E5E7EB]'
                }`}
              >
                <p className="font-bold text-[#0A0F0D]">SECP (Private) Limited Registered</p>
                <p className="mt-1 text-[#4B5563]">Ready for Deal Room activation after Compliance check</p>
              </button>
              <button
                type="button"
                onClick={() => setIncStatus('incorporation_in_progress')}
                className={`rounded-2xl border p-4 text-left text-xs ${
                  incStatus === 'incorporation_in_progress'
                    ? 'border-[#CA8A04] bg-[#FEFCE8]'
                    : 'border-[#E5E7EB]'
                }`}
              >
                <p className="font-bold text-[#0A0F0D]">Stage Zero / Incorporating via SECP eZfile</p>
                <p className="mt-1 text-[#4B5563]">Saves draft in Incorporation Track until CUIN &amp; Form 181 clear</p>
              </button>
            </div>

            {incStatus === 'pvt_ltd_registered' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold">SECP 7-Digit CUIN</label>
                  <input
                    type="text"
                    value={secpCuin}
                    onChange={(e) => setSecpCuin(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold">FBR Corporate NTN (Form 181)</label>
                  <input
                    type="text"
                    value={fbrNtn}
                    onChange={(e) => setFbrNtn(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold">24-Char Corporate Islamic Escrow IBAN</label>
                  <input
                    type="text"
                    value={corporateIban}
                    onChange={(e) => setCorporateIban(e.target.value.toUpperCase())}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold">PSEB Startup Cert No.</label>
                  <input
                    type="text"
                    value={psebCert}
                    onChange={(e) => setPsebCert(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold">ICAP Statutory Auditor (Form-29)</label>
                  <input
                    type="text"
                    value={icapAuditor}
                    onChange={(e) => setIcapAuditor(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold">Statutory Audit Stage</label>
                  <select
                    value={auditStatus}
                    onChange={(e) => setAuditStatus(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                  >
                    <option value="ICAP_AUDITED">Annual ICAP Audited Financial Statements Attached</option>
                    <option value="OPENING_BALANCE_CERTIFIED">
                      Newly Incorporated (&lt;12 mos) — CA-Certified Opening Balance Sheet + Bank Cert
                    </option>
                  </select>
                </div>
              </div>
            )}

            {/* Required Statutory Document Upload Vault */}
            <div className="rounded-2xl border border-[#DCFCE7] bg-[#F8FCF9] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                Statutory Document Upload Vault (SECP · FBR · ICAP)
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  'SECP Certificate of Incorporation (CUIN)',
                  'FBR Corporate NTN & ATL Certificate (Form 181)',
                  'Corporate Bank Maintenance Certificate (IBAN)',
                  'ICAP Audited Accounts / Opening Balance Sheet',
                ].map((docLabel) => {
                  const found = uploadedDocs.find((d) => d.label === docLabel)
                  return (
                    <label
                      key={docLabel}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-[#D1FAE5] bg-white p-3 text-xs hover:border-[#16A34A]"
                    >
                      <span className="truncate pr-2 font-medium text-[#111827]">
                        {found ? `✓ ${found.filename}` : docLabel}
                      </span>
                      <DocumentArrowUpIcon className="h-4 w-4 shrink-0 text-[#16A34A]" />
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        onChange={(e) => handleDocAttach(docLabel, e)}
                        className="hidden"
                      />
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: ROUND MATH, RS 500 MICRO-TICKET & SHARK BUYOUT */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#0A0F0D]">
              Step 3 — Round Economics, Citizen Micro-Ticket &amp; Shark M&amp;A
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold">Shariah Investment Structure</label>
                <select
                  value={instrument}
                  onChange={(e) => setInstrument(e.target.value as typeof instrument)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                >
                  <option value="diminishing_musharakah_revshare">Diminishing Musharakah (Revenue-Share)</option>
                  <option value="spv_musharakah_equity">Shirkat-ul-Aqd (Single-Line SPV Equity)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold">Target Raise Goal (PKR)</label>
                <input
                  type="number"
                  min={500000}
                  value={fundingGoal}
                  onChange={(e) => setFundingGoal(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">
                  Minimum Citizen Ticket (PKR — Recommended Rs 500 or Rs 1,000)
                </label>
                <input
                  type="number"
                  min={MIN_INVESTMENT_PKR}
                  step={PKR_AMOUNT_STEP_PKR}
                  value={minInvestment}
                  onChange={(e) => setMinInvestment(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#16A34A] bg-[#F0FDF4] px-3.5 py-2.5 num-mono text-sm font-bold text-[#052E16]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">SPV Equity Pool Offered (%)</label>
                <input
                  type="number"
                  min={1}
                  max={49}
                  step={0.5}
                  value={equityOffered}
                  onChange={(e) => setEquityOffered(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                />
              </div>
              {instrument === 'diminishing_musharakah_revshare' && (
                <>
                  <div>
                    <label className="block text-xs font-bold">Revenue-Share %</label>
                    <input
                      type="number"
                      step={0.5}
                      value={revSharePct}
                      onChange={(e) => setRevSharePct(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold">Buyout Return Cap Multiple (e.g. 1.85x)</label>
                    <input
                      type="number"
                      step={0.05}
                      value={returnCap}
                      onChange={(e) => setReturnCap(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-bold">Current Monthly Revenue (PKR)</label>
                <input
                  type="number"
                  value={monthlyRev}
                  onChange={(e) => setMonthlyRev(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">Monthly Burn Rate (PKR)</label>
                <input
                  type="number"
                  value={burnRate}
                  onChange={(e) => setBurnRate(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 num-mono text-sm"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#FDE047] bg-[#FEFCE8] p-4">
              <label className="flex items-center gap-2 text-xs font-bold text-[#713F12]">
                <input
                  type="checkbox"
                  checked={openToShark}
                  onChange={(e) => setOpenToShark(e.target.checked)}
                  className="accent-[#16A34A]"
                />
                Open to Strategic Shark Acquisition / Lead Anchor Term Sheets (Mutual NDA Protected)
              </label>
              {openToShark && (
                <div className="mt-2.5">
                  <label className="block text-xs font-semibold text-[#713F12]">
                    Indicative 100% Buyout Valuation (PKR)
                  </label>
                  <input
                    type="number"
                    value={sharkAskPKR}
                    onChange={(e) => setSharkAskPKR(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#FACC15] bg-white px-3.5 py-2 num-mono text-sm font-bold"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold">Debt/Assets % (&lt;33%)</label>
                <input
                  type="number"
                  value={debtRatio}
                  onChange={(e) => setDebtRatio(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 num-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold">Riba Cash % (&lt;33%)</label>
                <input
                  type="number"
                  value={cashRatio}
                  onChange={(e) => setCashRatio(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 num-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold">Impure Rev % (&lt;5%)</label>
                <input
                  type="number"
                  value={impureRatio}
                  onChange={(e) => setImpureRatio(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 num-mono text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: STRUCTURED MILESTONE ESCROW TRANCHES */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#0A0F0D]">
                Step 4 — Dual-Key Milestone Escrow Schedule
              </h2>
              <span
                className={`rounded-full px-3 py-1 num-mono text-xs font-bold ${
                  totalPct === 100
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                Total: {totalPct}% / 100%
              </span>
            </div>

            <div className="space-y-3">
              {milestones.map((m, idx) => (
                <div key={idx} className="rounded-2xl border border-[#E5E7EB] bg-[#FAFCFA] p-4 space-y-2.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold">Milestone Title</label>
                      <input
                        type="text"
                        required
                        value={m.title}
                        onChange={(e) => {
                          const next = [...milestones]
                          next[idx].title = e.target.value
                          setMilestones(next)
                        }}
                        className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold">Tranche %</label>
                      <input
                        type="number"
                        required
                        value={m.fund_percentage}
                        onChange={(e) => {
                          const next = [...milestones]
                          next[idx].fund_percentage = Number(e.target.value)
                          setMilestones(next)
                        }}
                        className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 num-mono text-xs font-bold"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={m.deliverable_kpi}
                    onChange={(e) => {
                      const next = [...milestones]
                      next[idx].deliverable_kpi = e.target.value
                      setMilestones(next)
                    }}
                    placeholder="Verifiable KPI & FBR GST invoice benchmark"
                    className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Controls */}
        <div className="mt-7 flex items-center justify-between border-t border-[#E5E7EB] pt-5">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
              className="btn-outline-emerald px-5 py-2.5 text-xs"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              Previous Step
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => {
                if (validateStep(step)) setStep((s) => (s + 1) as 1 | 2 | 3 | 4)
              }}
              className="btn-emerald px-6 py-2.5 text-xs"
            >
              Continue
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          ) : (
            <button type="submit" disabled={submitting || totalPct !== 100} className="btn-emerald px-6 py-3 text-sm">
              <ShieldCheckIcon className="h-5 w-5" />
              {submitting ? 'Running Sentinel AI Pre-Check...' : 'Submit Startup for Compliance & AI Triage'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
