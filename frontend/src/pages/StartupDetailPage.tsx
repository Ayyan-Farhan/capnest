import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  AcademicCapIcon,
  ArrowLeftIcon,
  ArrowTopRightOnSquareIcon,
  BoltIcon,
  ChatBubbleLeftRightIcon,
  CheckBadgeIcon,
  CpuChipIcon,
  HandThumbDownIcon,
  HandThumbUpIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  SparklesIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import api, {
  extractErrorMessage,
  formatCompactPKR,
  formatPKR,
  type ApiResponse,
} from '../lib/api'
import {
  DEFAULT_INVESTMENT_PKR,
  MIN_INVESTMENT_PKR,
  PKR_AMOUNT_STEP_PKR,
  STARTUP_QUICK_TICKET_PRESETS_PKR,
} from '../lib/constants'
import type { MilestoneEscrowAudit, StartupDeal } from '../types/capnest'
import type {
  CastMilestoneVoteRequestPayload,
  CreateInvestmentRequestPayload,
  DealRoomCreatedResponse,
  MessageResponse,
  OpenDealRoomRequestPayload,
  StartupQaRequestPayload,
} from '../types/api'

export function StartupDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, refreshUser } = useAuth()

  const [startup, setStartup] = useState<StartupDeal | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'thesis' | 'milestones' | 'sentinel' | 'fbr' | 'qa'>('thesis')
  const [amountPKR, setAmountPKR] = useState<number>(DEFAULT_INVESTMENT_PKR)
  const [investing, setInvesting] = useState(false)
  const [qaText, setQaText] = useState('')
  const [postingQa, setPostingQa] = useState(false)
  const [msAuditMap, setMsAuditMap] = useState<Record<string, MilestoneEscrowAudit>>({})
  const [auditingMsId, setAuditingMsId] = useState<string | null>(null)

  // Direct Shark Buyout / Founder Deal Room Modal
  const [sharkModalOpen, setSharkModalOpen] = useState(false)
  const [dealIntent, setDealIntent] = useState<'FULL_ACQUISITION' | 'MAJORITY_BUYOUT' | 'ANCHOR_LEAD_SYNDICATE' | 'STRATEGIC_PILOT'>('FULL_ACQUISITION')
  const [dealSubject, setDealSubject] = useState('')
  const [dealOfferPKR, setDealOfferPKR] = useState<number>(0)
  const [dealEquityPct, setDealEquityPct] = useState<number>(100)
  const [dealMessage, setDealMessage] = useState('')
  const [ndaAccepted, setNdaAccepted] = useState(true)
  const [openingDeal, setOpeningDeal] = useState(false)

  const loadStartup = useCallback(async () => {
    if (!id) return
    try {
      const res = await api.get<StartupDeal>(`/startups/${id}`)
      const stp = res.data
      setStartup(stp)
      setAmountPKR((prev) =>
        Math.max(
          stp.min_investment || MIN_INVESTMENT_PKR,
          prev < MIN_INVESTMENT_PKR ? DEFAULT_INVESTMENT_PKR : prev
        )
      )
      if (!dealSubject) {
        setDealSubject(`Strategic Acquisition / Direct Diligence — ${stp.name}`)
        setDealOfferPKR(stp.acquisition_ask_pkr || Math.round((stp.pre_money_valuation || 60000000) * 1.25))
      }
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [id, dealSubject])

  useEffect(() => {
    loadStartup()
  }, [loadStartup])

  const handleInvest = async () => {
    if (!user) {
      toast('Sign in first to invest from Rs 500')
      navigate('/login')
      return
    }
    if (user.role !== 'investor') {
      toast.error('Switch to an Investor account to commit SPV capital (or open a Shark Deal Room below).')
      return
    }
    if (user.kyc_status !== 'approved') {
      toast('Complete your 2-min Smart CNIC OCR & Live Selfie KYC first')
      navigate('/kyc')
      return
    }
    if ((user.escrow_balance || 0) < amountPKR) {
      toast('Top up your Raast Partner-Bank Escrow sub-ledger first (0% fee)')
      navigate('/escrow')
      return
    }

    setInvesting(true)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        CreateInvestmentRequestPayload
      >('/investments', {
        startup_id: startup?.id,
        amount_pkr: amountPKR,
        preferred_structure: 'auto',
      })
      toast.success(res.data.message || 'Locked in Meezan Milestone Escrow!')
      await refreshUser()
      await loadStartup()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setInvesting(false)
    }
  }

  const handleVote = async (milestoneId: string, vote: 'approve' | 'dispute') => {
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        CastMilestoneVoteRequestPayload
      >(`/milestones/${milestoneId}/vote`, { vote })
      toast.success(res.data.message)
      await loadStartup()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const handleRunMilestoneAI = async (milestoneId: string) => {
    if (!user) {
      navigate('/login')
      return
    }
    setAuditingMsId(milestoneId)
    try {
      const res = await api.post<MilestoneEscrowAudit>(`/agent/milestone/${milestoneId}/audit`)
      setMsAuditMap((prev) => ({ ...prev, [milestoneId]: res.data }))
      toast.success('Sentinel AI pre-audit completed (Human final command still required)')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setAuditingMsId(null)
    }
  }

  const handlePostQA = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      navigate('/login')
      return
    }
    if (!qaText.trim() || !startup) return
    setPostingQa(true)
    try {
      const entryType = user.id === startup.founder_id ? 'founder_update' : 'question'
      await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        StartupQaRequestPayload
      >(`/startups/${startup.id}/qa`, {
        entry_type: entryType,
        content: qaText.trim(),
      })
      setQaText('')
      toast.success('Posted to Deal Room Q&A')
      await loadStartup()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setPostingQa(false)
    }
  }

  const handleOpenSharkDealRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      navigate('/login')
      return
    }
    if (!startup) return
    setOpeningDeal(true)
    try {
      const res = await api.post<
        DealRoomCreatedResponse,
        ApiResponse<DealRoomCreatedResponse>,
        OpenDealRoomRequestPayload
      >('/deals/rooms', {
        startup_id: startup.id,
        intent_type: dealIntent,
        subject: dealSubject,
        opening_message: dealMessage,
        proposed_amount_pkr: dealOfferPKR,
        proposed_equity_pct: dealEquityPct,
        accept_mutual_nda: ndaAccepted,
      })
      toast.success(res.data.message)
      setSharkModalOpen(false)
      navigate(`/deals?room=${res.data.room.id}`)
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setOpeningDeal(false)
    }
  }

  if (loading || !startup) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-[#4B5563]">
        Loading verified venture deal room...
      </div>
    )
  }

  const minTicket = Math.max(MIN_INVESTMENT_PKR, startup.min_investment || MIN_INVESTMENT_PKR)
  const quickTickets = Array.from(new Set([minTicket, ...STARTUP_QUICK_TICKET_PRESETS_PKR])).filter(
    (v) => v >= minTicket
  )
  const poolSharePct = ((amountPKR / Math.max(1, startup.funding_goal)) * startup.equity_offered).toFixed(4)
  const targetMusharakah = Math.round(amountPKR * (startup.return_cap_multiple || 1.85))
  const aiAudit = startup.ai_audit

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/startups"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#374151] hover:text-[#16A34A]"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Back to Startups
      </Link>

      {/* High-Contrast Forest Emerald Hero Banner */}
      <div className="forest-stage mt-4 rounded-3xl p-7 text-white shadow-xl sm:p-9">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                {startup.sector} · {startup.city}
              </span>
              {startup.shariah_certified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#4ADE80]/40 bg-[#14532D] px-3 py-1 text-xs font-semibold text-[#86EFAC]">
                  <ShieldCheckIcon className="h-3.5 w-3.5" />
                  Shariah Certified ({startup.shariah_score}/100)
                </span>
              )}
              {startup.incubator_verified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FACC15]/50 bg-[#FACC15]/15 px-3 py-1 text-xs font-semibold text-[#FACC15]">
                  <AcademicCapIcon className="h-3.5 w-3.5" />
                  {startup.incubator_name} Seal
                </span>
              )}
              {startup.psf_grant_eligible && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#FEF08A]">
                  <SparklesIcon className="h-3.5 w-3.5" />
                  Ignite PSF +30% Grant Track
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-5xl">
              {startup.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#DCFCE7]/90 sm:text-base">{startup.tagline}</p>

            <p className="mt-3 num-mono text-xs text-[#86EFAC]/80">
              Legal: {startup.legal_entity_name} · SECP CUIN: {startup.secp_cuin || 'Pending'} · FBR NTN:{' '}
              {startup.fbr_ntn || 'Pending'} · PSEB: {startup.pseb_cert_no || 'Registered'}
            </p>
          </div>

          <div className="forest-glass-card shrink-0 rounded-2xl px-6 py-4 text-right">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#86EFAC]">
              Sentinel AI Viability
            </p>
            <p className="mt-0.5 num-mono text-3xl font-bold text-[#FACC15]">
              {aiAudit?.viability_score || startup.ai_viability_score || 92}/100
            </p>
            <p className="mt-0.5 num-mono text-xs text-[#DCFCE7]">
              MRR {formatCompactPKR(startup.monthly_revenue_pkr)} · Team {startup.team_size}
            </p>
          </div>
        </div>
      </div>

      {/* Main Split Grid: Left Diligence Tabs + Right Frictionless Investor & Shark Box */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3">
            {[
              { key: 'thesis', label: 'Story & Funds' },
              { key: 'milestones', label: `Escrow Milestones (${startup.milestones.length})` },
              { key: 'sentinel', label: 'Sentinel AI Audit' },
              { key: 'fbr', label: 'SECP, FBR & Audit Vault' },
              { key: 'qa', label: `Founder Q&A (${startup.qa_updates?.length || 0})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key as typeof activeTab)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  activeTab === t.key
                    ? 'bg-[#16A34A] text-white shadow-sm'
                    : 'bg-white text-[#374151] border border-[#E5E7EB] hover:border-[#16A34A]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: THESIS & USE OF FUNDS */}
          {activeTab === 'thesis' && (
            <div className="mt-6 space-y-6 rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
              {startup.incubator_endorsement_note && (
                <div className="rounded-xl border border-[#FDE047] bg-[#FEFCE8] p-4 text-xs text-[#713F12]">
                  <strong className="font-bold">{startup.incubator_name} Official Cohort Memo:</strong>{' '}
                  &ldquo;{startup.incubator_endorsement_note}&rdquo;
                </div>
              )}

              <div>
                <h3 className="font-display text-2xl font-bold text-[#0A0F0D]">Venture Thesis</h3>
                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#374151]">
                  {startup.story}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {startup.problem_statement && (
                  <div className="rounded-xl bg-[#FAFCFA] border border-[#E5E7EB] p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                      On-Ground Problem
                    </h4>
                    <p className="mt-1.5 text-sm text-[#374151]">{startup.problem_statement}</p>
                  </div>
                )}
                {startup.business_model && (
                  <div className="rounded-xl bg-[#FAFCFA] border border-[#E5E7EB] p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                      Revenue &amp; Cash-Flow Engine
                    </h4>
                    <p className="mt-1.5 text-sm text-[#374151]">{startup.business_model}</p>
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-display text-lg font-bold text-[#0A0F0D]">
                  Escrowed Use of Proceeds
                </h4>
                <div className="mt-3 space-y-2.5">
                  {startup.use_of_funds.map((u) => (
                    <div key={u.label}>
                      <div className="flex justify-between text-xs font-semibold">
                        <span>{u.label}</span>
                        <span className="num-mono text-[#15803D]">{u.percent}%</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E8F3EC]">
                        <div
                          className="h-full rounded-full bg-[#16A34A]"
                          style={{ width: `${u.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DUAL-KEY MILESTONES + SENTINEL AI PRE-AUDIT */}
          {activeTab === 'milestones' && (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-xs leading-relaxed text-[#14532D]">
                <strong className="font-bold">3-Layer Escrow Release Architecture:</strong> (1) Founder uploads
                GST tax invoices &amp; KPI evidence &rarr; (2) <strong>CapNest Sentinel AI</strong> pre-audits
                proofs &amp; syndicate backers cast capital-weighted votes &rarr; (3) <strong>Human Compliance
                Officer</strong> holds the sole final command to authorize Meezan Bank wire release (`1.5%`
                orchestration fee applies strictly upon disbursement).
              </div>

              {startup.milestones.map((ms) => {
                const tranchePKR = Math.round((startup.amount_raised || startup.funding_goal) * (ms.fund_percentage / 100))
                const audit = msAuditMap[ms.id] || ms.ai_audit_json
                return (
                  <div
                    key={ms.id}
                    className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#052E16] px-3 py-1 num-mono text-xs font-bold text-[#FACC15]">
                          {ms.fund_percentage}% Tranche ({formatCompactPKR(tranchePKR)})
                        </span>
                        <span className="text-xs text-[#6B7280]">{ms.due_date_label}</span>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                          ms.status === 'approved'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : ms.status === 'submitted'
                            ? 'bg-[#FEF08A] text-[#854D0E]'
                            : 'bg-[#F3F4F6] text-[#4B5563]'
                        }`}
                      >
                        {ms.status}
                      </span>
                    </div>

                    <h4 className="mt-3 font-display text-lg font-bold text-[#0A0F0D]">{ms.title}</h4>
                    <p className="mt-1 text-sm text-[#4B5563]">{ms.description}</p>
                    {ms.deliverable_kpi && (
                      <p className="mt-2 num-mono text-xs font-medium text-[#15803D]">
                        Contractual KPI: {ms.deliverable_kpi}
                      </p>
                    )}

                    {ms.proof_summary && (
                      <div className="mt-4 rounded-xl border border-[#DCFCE7] bg-[#F8FCF9] p-4 text-xs">
                        <p className="font-bold text-[#0A0F0D]">Submitted Founder Proof Dossier:</p>
                        <p className="mt-1 text-[#374151]">{ms.proof_summary}</p>
                        {ms.proof_url && (
                          <a
                            href={ms.proof_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 font-semibold text-[#16A34A] hover:underline"
                          >
                            Inspect Uploaded GST Invoice &amp; Telemetry Evidence
                            <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    )}

                    {ms.status === 'submitted' && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F2] pt-4">
                        <div className="text-xs text-[#374151]">
                          <span className="font-semibold">Backer Vote Weight:</span>{' '}
                          <span className="num-mono text-[#16A34A]">
                            Approve {formatCompactPKR(ms.approval_votes_weight || 0)}
                          </span>{' '}
                          ·{' '}
                          <span className="num-mono text-red-600">
                            Dispute {formatCompactPKR(ms.dispute_votes_weight || 0)}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleRunMilestoneAI(ms.id)}
                            disabled={auditingMsId === ms.id}
                            className="inline-flex items-center gap-1 rounded-full border border-[#052E16] bg-[#052E16] px-3.5 py-1.5 text-xs font-semibold text-[#FACC15]"
                          >
                            <CpuChipIcon className="h-3.5 w-3.5" />
                            {auditingMsId === ms.id ? 'Auditing...' : 'Run Sentinel AI Audit'}
                          </button>
                          {user?.role === 'investor' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleVote(ms.id, 'approve')}
                                className="inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-3.5 py-1.5 text-xs font-semibold text-white"
                              >
                                <HandThumbUpIcon className="h-3.5 w-3.5" />
                                Approve Release
                              </button>
                              <button
                                type="button"
                                onClick={() => handleVote(ms.id, 'dispute')}
                                className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700"
                              >
                                <HandThumbDownIcon className="h-3.5 w-3.5" />
                                Dispute
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {audit && audit.checks && (
                      <div className="mt-4 rounded-xl bg-[#052E16] p-4 text-xs text-white">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#FACC15]">
                            Sentinel AI Pre-Audit Score: {audit.verification_score}/100 ({audit.recommendation})
                          </span>
                          <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-[#86EFAC]">
                            Human Final Command Required
                          </span>
                        </div>
                        <p className="mt-1 text-[#DCFCE7]">{audit.summary}</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* TAB 3: CAPNEST SENTINEL AI 6-AXIS VIABILITY REPORT */}
          {activeTab === 'sentinel' && aiAudit && (
            <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#052E16] px-3 py-1 text-xs font-bold text-[#FACC15]">
                    <CpuChipIcon className="h-4 w-4" />
                    {aiAudit.engine}
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold text-[#0A0F0D]">
                    On-Ground Startup Viability &amp; Risk Assessment
                  </h3>
                  <p className="mt-1 text-xs text-[#4B5563]">{aiAudit.human_authority_notice}</p>
                </div>
                <div className="rounded-2xl bg-[#F0FDF4] border border-[#86EFAC] px-5 py-3 text-center">
                  <p className="num-mono text-3xl font-bold text-[#15803D]">{aiAudit.viability_score}/100</p>
                  <p className="text-[11px] font-bold text-[#052E16]">{aiAudit.priority_tier}</p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {aiAudit.signals.map((sig, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFCFA] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#0A0F0D]">{sig.axis}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            sig.status === 'PASS'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEF9C3] text-[#854D0E]'
                          }`}
                        >
                          {sig.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#4B5563]">{sig.detail}</p>
                    </div>
                    <span className="num-mono shrink-0 text-sm font-bold text-[#15803D]">
                      {sig.score}/{sig.max_score} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SECP, FBR & STATUTORY AUDIT VAULT */}
          {activeTab === 'fbr' && (
            <div className="mt-6 space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
              <h3 className="font-display text-2xl font-bold text-[#0A0F0D]">
                SECP, FBR IRIS &amp; ICAP Statutory Compliance Vault
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#DCFCE7] bg-[#F8FCF9] p-4">
                  <p className="text-xs font-bold uppercase text-[#15803D]">SECP Corporate Registry</p>
                  <p className="mt-1 font-semibold text-[#0A0F0D]">{startup.legal_entity_name}</p>
                  <p className="mt-1 num-mono text-xs text-[#374151]">
                    7-Digit CUIN: <strong>{startup.secp_cuin || 'Pending'}</strong>
                  </p>
                  <a
                    href="https://leap.secp.gov.pk"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#16A34A] hover:underline"
                  >
                    Verify on SECP LEAP / eZfile Portal <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="rounded-xl border border-[#DCFCE7] bg-[#F8FCF9] p-4">
                  <p className="text-xs font-bold uppercase text-[#15803D]">FBR Corporate Tax &amp; ATL</p>
                  <p className="mt-1 font-semibold text-[#0A0F0D]">
                    Status: {startup.fbr_atl_status || 'ACTIVE_FILER'} (Form 181 &amp; Form 114)
                  </p>
                  <p className="mt-1 num-mono text-xs text-[#374151]">
                    Corporate NTN: <strong>{startup.fbr_ntn || 'Pending'}</strong>
                  </p>
                  <a
                    href="https://iris.fbr.gov.pk"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#16A34A] hover:underline"
                  >
                    Verify ATL on FBR IRIS 2.0 (or SMS ATL to 9966){' '}
                    <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFCFA] p-4">
                  <p className="text-xs font-bold uppercase text-[#374151]">ICAP Statutory Auditor (Sec. 246)</p>
                  <p className="mt-1 text-sm font-semibold text-[#0A0F0D]">
                    {startup.icap_auditor_name || 'ICAP Chartered Accountant Appointed (Form-29)'}
                  </p>
                  <p className="mt-1 text-xs text-[#6B7280]">Audit Track: {startup.audit_status || 'ICAP_AUDITED'}</p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFCFA] p-4">
                  <p className="text-xs font-bold uppercase text-[#374151]">
                    SECP Sec. 2(49) 50-Member Private Co. Shield
                  </p>
                  <p className="mt-1 num-mono text-sm font-bold text-[#15803D]">
                    {startup.direct_cap_table_seats_used} / 50 Legal Shareholder Seats Used
                  </p>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    All Rs 500+ citizen backers roll into <strong>1 Single-Line Nominee SPV seat</strong> ({startup.spv_vehicle_code}).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: FOUNDER Q&A */}
          {activeTab === 'qa' && (
            <div className="mt-6 space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
              <form onSubmit={handlePostQA} className="space-y-3">
                <label className="block text-sm font-bold text-[#0A0F0D]">
                  Ask the Founder a Public Diligence Question
                </label>
                <textarea
                  rows={3}
                  value={qaText}
                  onChange={(e) => setQaText(e.target.value)}
                  placeholder="Ask about unit economics, FBR tax invoices, customer contracts, or milestone KPIs..."
                  className="w-full rounded-xl border border-[#D1D5DB] p-3 text-sm focus:border-[#16A34A] focus:outline-none"
                />
                <button type="submit" disabled={postingQa} className="btn-emerald px-5 py-2 text-xs">
                  {postingQa ? 'Posting...' : 'Post to Deal Room'}
                </button>
              </form>

              <div className="space-y-3 pt-3 border-t border-[#E5E7EB]">
                {(startup.qa_updates || []).map((q) => (
                  <div key={q.id} className="rounded-xl border border-[#E5E7EB] bg-[#FAFCFA] p-4 text-sm">
                    <div className="flex items-center justify-between text-xs text-[#6B7280]">
                      <span className="font-bold text-[#0A0F0D]">
                        {q.author_name} ({q.author_role})
                      </span>
                      <span>{q.entry_type.replace('_', ' ')}</span>
                    </div>
                    <p className="mt-1.5 text-[#1F2937]">{q.content}</p>
                    {q.answer_text && (
                      <div className="mt-3 rounded-lg border-l-4 border-[#16A34A] bg-white p-3 text-xs">
                        <p className="font-bold text-[#15803D]">{q.answered_by}:</p>
                        <p className="mt-1 text-[#374151]">{q.answer_text}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT STICKY COLUMN: FRICTIONLESS MICRO-INVESTMENT + SHARK M&A TRIGGER */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-5">
            <div className="rounded-3xl border border-[#BBF7D0] bg-white p-6 shadow-lg shadow-[#052E16]/5">
              <div className="flex items-baseline justify-between">
                <p className="num-mono text-2xl font-bold text-[#0A0F0D]">
                  {formatPKR(startup.amount_raised)}
                </p>
                <span className="num-mono text-sm font-bold text-[#16A34A]">
                  {startup.progress_percent}%
                </span>
              </div>
              <p className="text-xs text-[#6B7280]">
                raised of {formatPKR(startup.funding_goal)} goal ·{' '}
                <strong className="text-[#15803D]">
                  {startup.soft_cap_met ? 'Soft-Cap Met' : `Soft-Cap ${startup.soft_cap_percent}%`}
                </strong>
              </p>

              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#E8F3EC]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E]"
                  style={{ width: `${Math.min(100, startup.progress_percent)}%` }}
                />
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Enter Investment Amount (PKR)</span>
                  <span className="rounded-full bg-[#FEF08A] px-2.5 py-0.5 num-mono font-bold text-[#713F12]">
                    Min {formatPKR(minTicket, { maximumFractionDigits: 3 })}
                  </span>
                </div>
                <input
                  type="number"
                  min={minTicket}
                  step={PKR_AMOUNT_STEP_PKR}
                  value={amountPKR}
                  onChange={(e) => setAmountPKR(Math.max(0, Number(e.target.value)))}
                  className="mt-2 w-full rounded-xl border-2 border-[#BBF7D0] bg-[#FAFCFA] px-4 py-3 num-mono text-xl font-bold text-[#0A0F0D] focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {quickTickets.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setAmountPKR(q)}
                      className={`rounded-full px-3 py-1 num-mono text-xs font-bold transition ${
                        amountPKR === q
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                      }`}
                    >
                      {formatPKR(q, { maximumFractionDigits: 3 })}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-2 rounded-2xl bg-[#F8FCF9] border border-[#DCFCE7] p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">Beneficial SPV Share</span>
                  <span className="num-mono font-bold text-[#0A0F0D]">{poolSharePct}%</span>
                </div>
                {startup.deal_instrument === 'diminishing_musharakah_revshare' && (
                  <div className="flex justify-between">
                    <span className="text-[#4B5563]">Target Musharakah Cap ({startup.return_cap_multiple}x)</span>
                    <span className="num-mono font-bold text-[#15803D]">{formatPKR(targetMusharakah)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">Deposit / Mgmt Fee</span>
                  <span className="num-mono font-bold text-[#16A34A]">Rs 0 (0%)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">Profit Carry (on net gain only)</span>
                  <span className="num-mono font-semibold text-[#0A0F0D]">2.5%</span>
                </div>
              </div>

              <button
                type="button"
                disabled={investing}
                onClick={handleInvest}
                className="btn-emerald mt-5 w-full py-3.5 text-sm"
              >
                <LockClosedIcon className="h-4 w-4" />
                {investing
                  ? 'Locking in Meezan Escrow...'
                  : `Invest ${formatPKR(amountPKR)} via Milestone Escrow`}
              </button>

              <p className="mt-2.5 text-center text-[11px] text-[#6B7280]">
                <CheckBadgeIcon className="mr-1 inline h-3.5 w-3.5 text-[#16A34A]" />
                100% protected in Meezan Bank Islamic Corporate Escrow until Dual-Key milestone sign-off.
              </p>
            </div>

            {/* SHARK M&A BUYOUT & DIRECT FOUNDER COMMUNICATION CARD */}
            <div className="forest-stage rounded-3xl p-6 text-white shadow-lg">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
                <BoltIcon className="h-4 w-4" />
                Shark M&amp;A &amp; Direct Founder Desk
              </div>
              <h4 className="mt-2 font-display text-xl font-bold text-white">
                Acquire or Lead {startup.name}?
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[#DCFCE7]/85">
                Graduated from <strong>{startup.incubator_name}</strong>. Open a Mutual-NDA encrypted Deal Room
                with the founder to negotiate a <strong>100% Strategic Buyout</strong> (Indicative Ask:{' '}
                <span className="num-mono text-[#FACC15]">
                  {formatCompactPKR(startup.acquisition_ask_pkr || 95000000)}
                </span>
                ) or Lead Anchor Stake. Existing Rs 500+ micro-investors receive automatic Tag-Along payouts!
              </p>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    toast('Sign in first to open a Mutual-NDA Founder Deal Room')
                    navigate('/login')
                    return
                  }
                  setSharkModalOpen(true)
                }}
                className="btn-gold mt-4 w-full py-2.5 text-xs"
              >
                <ChatBubbleLeftRightIcon className="h-4 w-4" />
                Message Founder / Submit Shark Offer
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SHARK BUYOUT & MUTUAL NDA MODAL */}
      {sharkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#052E16] px-3 py-1 text-xs font-bold text-[#FACC15]">
                Mutual-NDA Direct Deal &amp; Shark Acquisition Room
              </span>
              <button
                type="button"
                onClick={() => setSharkModalOpen(false)}
                className="rounded-full p-1.5 hover:bg-gray-100"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <h3 className="mt-3 font-display text-2xl font-bold text-[#0A0F0D]">
              Connect Directly with {startup.name}
            </h3>
            <p className="mt-1 text-xs text-[#4B5563]">
              Protected by SHA-256 Mutual Digital NDA &amp; CapNest SPV Tag-Along Covenant (so micro-investors
              automatically receive their pro-rata acquisition payout via Meezan Escrow).
            </p>

            <form onSubmit={handleOpenSharkDealRoom} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#111827]">Strategic Intent</label>
                <select
                  value={dealIntent}
                  onChange={(e) => {
                    const v = e.target.value as typeof dealIntent
                    setDealIntent(v)
                    if (v === 'FULL_ACQUISITION') setDealEquityPct(100)
                    else if (v === 'MAJORITY_BUYOUT') setDealEquityPct(51)
                    else if (v === 'ANCHOR_LEAD_SYNDICATE') setDealEquityPct(20)
                    else setDealEquityPct(0)
                  }}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-sm"
                >
                  <option value="FULL_ACQUISITION">100% Full Startup Acquisition (Shark Buyout)</option>
                  <option value="MAJORITY_BUYOUT">Majority Controlling Stake (51%–80%)</option>
                  <option value="ANCHOR_LEAD_SYNDICATE">Lead Anchor Syndicate Ticket</option>
                  <option value="STRATEGIC_PILOT">Commercial Pilot / Distribution Partnership</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#111827]">Indicative Offer (PKR)</label>
                  <input
                    type="number"
                    value={dealOfferPKR}
                    onChange={(e) => setDealOfferPKR(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2 num-mono text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#111827]">Target Equity (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={dealEquityPct}
                    onChange={(e) => setDealEquityPct(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2 num-mono text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111827]">Deal Room Subject</label>
                <input
                  type="text"
                  required
                  value={dealSubject}
                  onChange={(e) => setDealSubject(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111827]">
                  Opening Proposal / Message to Founder
                </label>
                <textarea
                  rows={4}
                  required
                  value={dealMessage}
                  onChange={(e) => setDealMessage(e.target.value)}
                  placeholder="Introduce your group/fund, strategic synergy, due-diligence requirements, and proposed Meezan M&A Escrow structure..."
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-3 text-sm"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#14532D]">
                <input
                  type="checkbox"
                  checked={ndaAccepted}
                  onChange={(e) => setNdaAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#16A34A]"
                />
                <span>
                  I execute the <strong>CapNest Mutual Non-Disclosure &amp; Non-Circumvention Covenant</strong>{' '}
                  and acknowledge that any buyout settles through Tri-Party Bank Escrow with SPV micro-investor
                  tag-along protection.
                </span>
              </label>

              <button type="submit" disabled={openingDeal} className="btn-emerald w-full py-3 text-sm">
                {openingDeal ? 'Executing NDA & Opening Room...' : 'Sign Mutual NDA & Open Founder Deal Room'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
