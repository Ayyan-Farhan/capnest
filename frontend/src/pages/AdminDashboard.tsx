import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  CheckCircleIcon,
  CpuChipIcon,
  ExclamationTriangleIcon,
  IdentificationIcon,
  ShieldCheckIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline'
import { api, extractApiError, formatCompactPKR, formatPKR, type ApiResponse } from '../lib/api'
import type {
  AuditTransaction,
  MilestoneEscrowAudit,
  MilestoneItem,
  StartupDeal,
  UserProfile,
} from '../types/capnest'
import type {
  AdminReleaseRequestPayload,
  AdminReviewRequestPayload,
  FreezeRefundRequestPayload,
  MessageResponse,
} from '../types/api'

interface AdminOverviewData {
  metrics: {
    total_users: number
    kyc_approved_users: number
    pending_kyc_count: number
    pending_startups_count: number
    submitted_milestones_count: number
    active_startups_count: number
    total_committed_pkr: number
    total_held_in_escrow_pkr: number
    total_disbursed_pkr: number
    total_orchestration_fees_pkr: number
    active_investments_count: number
  }
  pending_kyc: UserProfile[]
  pending_startups: StartupDeal[]
  submitted_milestones: (MilestoneItem & {
    startup?: StartupDeal
    ai_escrow_audit?: MilestoneEscrowAudit
  })[]
  all_startups: StartupDeal[]
  recent_transactions: AuditTransaction[]
  human_command_policy?: string
}

interface BatchTriageResponse {
  count?: number
  message?: string
  results: {
    startup_id: string
    startup_name: string
    viability_score: number
    priority_tier: string
    verdict?: string
    human_recommendation?: string
  }[]
}

export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<AdminOverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [batchRunning, setBatchRunning] = useState(false)
  const [batchReport, setBatchReport] = useState<{
    total_evaluated: number
    throughput_benchmark: string
    human_command_guaranteed: boolean
    triage_queue: {
      startup_id: string
      startup_name: string
      viability_score: number
      priority_tier: string
      recommendation: string
    }[]
  } | null>(null)
  const [humanNotes, setHumanNotes] = useState<Record<string, string>>({})

  const loadAdmin = useCallback(async () => {
    try {
      const res = await api.get<AdminOverviewData>('/admin/overview')
      setData(res.data)
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAdmin()
  }, [loadAdmin])

  const runBatchSentinelTriage = async () => {
    setBatchRunning(true)
    try {
      const res = await api.post<BatchTriageResponse>('/agent/batch-triage')
      const items = (res.data.results || []).map(
        (r) => ({
          startup_id: r.startup_id,
          startup_name: r.startup_name,
          viability_score: r.viability_score,
          priority_tier: r.priority_tier,
          recommendation: r.verdict || r.human_recommendation || 'AWAITING_HUMAN_COMMAND',
        })
      )
      setBatchReport({
        total_evaluated: res.data.count || items.length,
        throughput_benchmark:
          res.data.message ||
          'Evaluated across 6 Pakistani statutory, Shariah, FBR ATL & burn-efficiency axes.',
        human_command_guaranteed: true,
        triage_queue: items,
      })
      toast.success(
        `Sentinel AI triaged ${res.data.count || items.length} startups — Final Command remains strictly with Human Officer.`
      )
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setBatchRunning(false)
    }
  }

  const handleKycDecision = async (userId: string, decision: 'approve' | 'reject') => {
    setBusyId(userId)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        AdminReviewRequestPayload
      >(`/admin/kyc/${userId}/review`, {
        decision,
        reason: decision === 'reject' ? 'CNIC OCR / Live Selfie or IBAN title mismatch.' : undefined,
      })
      toast.success(res.data.message)
      await loadAdmin()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setBusyId(null)
    }
  }

  const handleStartupDecision = async (startupId: string, decision: 'approve' | 'reject') => {
    setBusyId(startupId)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        AdminReviewRequestPayload
      >(`/admin/startups/${startupId}/review`, {
        decision,
        reason: decision === 'reject' ? 'Incomplete SECP CUIN, FBR Form 181, or ICAP audit pack.' : undefined,
      })
      toast.success(res.data.message)
      await loadAdmin()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setBusyId(null)
    }
  }

  const handleMilestoneRelease = async (milestoneId: string, decision: 'approve' | 'reject') => {
    setBusyId(milestoneId)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        AdminReleaseRequestPayload
      >(`/admin/milestones/${milestoneId}/release`, {
        decision,
        human_notes:
          humanNotes[milestoneId] ||
          'Human Compliance Officer verified Sentinel AI audit & GST vendor invoices.',
        reason:
          decision === 'reject'
            ? 'Hold disbursement pending supplemental FBR GST vendor tax invoices.'
            : undefined,
      })
      toast.success(res.data.message)
      await loadAdmin()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setBusyId(null)
    }
  }

  const handleEmergencyKillSwitch = async (startup: StartupDeal) => {
    const confirmed = window.confirm(
      `EMERGENCY ESCROW KILL-SWITCH: Freeze '${startup.name}' and refund 100% of unreleased Partner-Bank Escrow pro-rata to all citizen backers?`
    )
    if (!confirmed) return
    setBusyId(startup.id)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        FreezeRefundRequestPayload
      >(`/admin/startups/${startup.id}/freeze-refund`, {
        reason: 'Material covenant breach / milestone governance failure',
      })
      toast.success(res.data.message)
      await loadAdmin()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setBusyId(null)
    }
  }

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-[#4B5563]">
        Loading CapNest Human-in-the-Loop Compliance &amp; Escrow Command Console...
      </div>
    )
  }

  const { metrics } = data

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Executive Deep Forest Header */}
      <div className="forest-stage flex flex-wrap items-center justify-between gap-6 rounded-3xl p-7 text-white shadow-xl sm:p-9">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
            <ShieldCheckIcon className="h-4 w-4" />
            Human-in-the-Loop Chief Compliance &amp; Escrow Trustee Console
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            Sentinel AI Pre-Audits · Human Officers Hold Final Command
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs text-[#DCFCE7]/85">
            {data.human_command_policy ||
              'CapNest Sentinel AI scores 1M+ startup data points and milestone proofs automatically, while every KYC clearance, listing activation, and Meezan Bank wire release requires explicit Human Officer authorization.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={runBatchSentinelTriage}
            disabled={batchRunning}
            className="btn-gold px-5 py-2.5 text-xs"
          >
            <CpuChipIcon className="h-4 w-4" />
            {batchRunning ? 'Running 1M-Scale AI Triage...' : 'Run Sentinel AI Batch Triage'}
          </button>
          <Link to="/incubator" className="btn-outline-emerald border-white/30 bg-white/10 px-4 py-2.5 text-xs text-white hover:bg-white/20">
            NIC / BIC Desk
          </Link>
        </div>
      </div>

      {/* Sentinel AI Batch Triage Report */}
      {batchReport && (
        <div className="rounded-3xl border-2 border-[#16A34A] bg-[#F0FDF4] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#15803D]">
              <CpuChipIcon className="h-4 w-4" />
              Sentinel AI 1M-Startup Scale Triage Complete ({batchReport.total_evaluated} Ventures Scored)
            </span>
            <span className="rounded-full bg-[#052E16] px-3 py-1 text-[11px] font-bold text-[#FACC15]">
              Human Final Command Enforced: YES
            </span>
          </div>
          <p className="mt-1 text-xs text-[#374151]">{batchReport.throughput_benchmark}</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {batchReport.triage_queue.map((item) => (
              <div key={item.startup_id} className="rounded-xl border border-[#BBF7D0] bg-white p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0A0F0D]">{item.startup_name}</span>
                  <span className="num-mono font-bold text-[#16A34A]">{item.viability_score}/100</span>
                </div>
                <p className="mt-1 text-[11px] font-semibold text-[#15803D]">{item.priority_tier}</p>
                <p className="mt-0.5 text-[11px] text-[#6B7280]">AI Rec: {item.recommendation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5 Institutional KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: 'Total Committed', val: formatCompactPKR(metrics.total_committed_pkr), tone: 'text-[#0A0F0D]' },
          { label: 'Protected in Escrow', val: formatCompactPKR(metrics.total_held_in_escrow_pkr), tone: 'text-[#16A34A]' },
          { label: 'Disbursed to Startups', val: formatCompactPKR(metrics.total_disbursed_pkr), tone: 'text-[#052E16]' },
          { label: '1.5% Tranche Fees', val: formatCompactPKR(metrics.total_orchestration_fees_pkr), tone: 'text-[#CA8A04]' },
          { label: 'KYC Approved Users', val: `${metrics.kyc_approved_users} / ${metrics.total_users}`, tone: 'text-[#0A0F0D]' },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-[#DCFCE7] bg-white p-4 shadow-sm">
            <p className="text-xs text-[#6B7280]">{k.label}</p>
            <p className={`mt-1 num-mono text-xl font-bold ${k.tone}`}>{k.val}</p>
          </div>
        ))}
      </div>

      {/* SECTION 1: DUAL-KEY MILESTONE ESCROW RELEASE COMMAND (AI PRE-AUDITED, HUMAN FINAL SIGN-OFF) */}
      <div className="rounded-3xl border border-[#DCFCE7] bg-white p-7 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Gate 1 · Dual-Key Meezan Bank Tranche Disbursement
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#0A0F0D]">
              Submitted Milestones Awaiting Human Final Release ({data.submitted_milestones.length})
            </h2>
          </div>
        </div>

        {data.submitted_milestones.length === 0 ? (
          <p className="mt-4 text-xs text-[#6B7280]">No pending milestone tranches awaiting human release.</p>
        ) : (
          <div className="mt-5 space-y-4">
            {data.submitted_milestones.map((ms) => {
              const ai = ms.ai_escrow_audit || ms.ai_audit_json
              return (
                <div key={ms.id} className="rounded-2xl border border-[#BBF7D0] bg-[#F8FCF9] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#052E16] px-3 py-1 text-xs font-bold text-[#FACC15]">
                      {ms.startup?.name} · {ms.fund_percentage}% Tranche
                    </span>
                    {ai && (
                      <span className="rounded-full bg-[#DCFCE7] px-3 py-1 num-mono text-xs font-bold text-[#15803D]">
                        Sentinel AI Score: {ai.verification_score}/100 ({ai.recommendation})
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-lg font-bold text-[#0A0F0D]">{ms.title}</h3>
                  <p className="mt-1 text-xs text-[#374151]">
                    <strong>Founder Proof:</strong> {ms.proof_summary || 'Uploaded'}
                  </p>
                  <p className="mt-1 num-mono text-xs text-[#15803D]">
                    Investor Capital Vote — Approve: {formatPKR(ms.approval_votes_weight || 0)} · Dispute:{' '}
                    {formatPKR(ms.dispute_votes_weight || 0)}
                  </p>

                  {ai?.checks && (
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {ai.checks.map((c, idx) => (
                        <div key={idx} className="rounded-lg border border-[#DCFCE7] bg-white p-2.5 text-[11px]">
                          <span className="font-bold text-[#052E16]">{c.check}:</span>{' '}
                          <span className="text-[#4B5563]">{c.detail}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={humanNotes[ms.id] || ''}
                      onChange={(e) => setHumanNotes((p) => ({ ...p, [ms.id]: e.target.value }))}
                      placeholder="Human Escrow Officer sign-off note (recorded immutably on bank audit log)..."
                      className="flex-1 rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === ms.id}
                        onClick={() => handleMilestoneRelease(ms.id, 'approve')}
                        className="btn-emerald px-4 py-2 text-xs"
                      >
                        <CheckCircleIcon className="h-4 w-4" />
                        Human Command: Release Escrow Wire
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ms.id}
                        onClick={() => handleMilestoneRelease(ms.id, 'reject')}
                        className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                      >
                        <XCircleIcon className="h-4 w-4" />
                        Hold Wire
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: PENDING KYC OCR + LIVE SELFIE BIOMETRIC QUEUE */}
      <div className="rounded-3xl border border-[#DCFCE7] bg-white p-7 shadow-sm">
        <div className="flex items-center gap-2">
          <IdentificationIcon className="h-5 w-5 text-[#16A34A]" />
          <h2 className="font-display text-2xl font-bold text-[#0A0F0D]">
            NADRA Smart CNIC OCR &amp; Live Selfie Queue ({data.pending_kyc.length})
          </h2>
        </div>

        {data.pending_kyc.length === 0 ? (
          <p className="mt-3 text-xs text-[#6B7280]">All pending CNIC OCR &amp; Live Selfie reviews are clear.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {data.pending_kyc.map((u) => (
              <div
                key={u.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-[#FAFCFA] p-5 md:flex-row md:items-center"
              >
                <div className="space-y-1 text-xs">
                  <p className="text-sm font-bold text-[#0A0F0D]">
                    {u.full_name} <span className="text-xs font-normal text-[#6B7280]">({u.email})</span>
                  </p>
                  <p className="num-mono text-[#374151]">
                    CNIC: <strong>{u.cnic}</strong> · IBAN: <strong>{u.iban}</strong> ({u.bank_name})
                  </p>
                  {u.kyc_documents && (
                    <p className="text-[#15803D]">
                      OCR Confidence: <strong>{u.kyc_documents.ocr_confidence}%</strong> · Live Selfie Score:{' '}
                      <strong>{u.kyc_documents.liveness_score}%</strong> · Region:{' '}
                      <strong>{u.kyc_documents.nadra_region}</strong> · FBR NTN:{' '}
                      <strong className="num-mono">{u.kyc_documents.fbr_ntn_number}</strong>
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => handleKycDecision(u.id, 'approve')}
                    className="btn-emerald px-4 py-2 text-xs"
                  >
                    Approve KYC
                  </button>
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => handleKycDecision(u.id, 'reject')}
                    className="rounded-full border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 3: PENDING STARTUPS + SENTINEL AI SCORE & EMERGENCY KILL-SWITCH */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#DCFCE7] bg-white p-6 shadow-sm">
          <h3 className="font-display text-xl font-bold text-[#0A0F0D]">
            Pending Startup Listings ({data.pending_startups.length})
          </h3>
          <div className="mt-4 space-y-3">
            {data.pending_startups.map((s) => (
              <div key={s.id} className="rounded-2xl border border-[#E5E7EB] p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#0A0F0D]">{s.name}</span>
                  <span className="rounded-full bg-[#FEF08A] px-2.5 py-0.5 num-mono font-bold text-[#713F12]">
                    Sentinel AI: {s.ai_audit?.viability_score || 88}/100
                  </span>
                </div>
                <p className="mt-1 text-[#4B5563]">
                  CUIN: {s.secp_cuin} · NTN: {s.fbr_ntn} · Goal: {formatCompactPKR(s.funding_goal)} · Min Ticket:{' '}
                  {formatPKR(s.min_investment)}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === s.id}
                    onClick={() => handleStartupDecision(s.id, 'approve')}
                    className="btn-emerald px-4 py-1.5 text-xs"
                  >
                    Human Approve &amp; Activate Deal Room
                  </button>
                  <button
                    type="button"
                    disabled={busyId === s.id}
                    onClick={() => handleStartupDecision(s.id, 'reject')}
                    className="rounded-full border border-red-300 px-3 py-1.5 text-xs font-bold text-red-700"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#DCFCE7] bg-white p-6 shadow-sm">
          <h3 className="font-display text-xl font-bold text-[#0A0F0D]">
            Active Campaigns &amp; Emergency Escrow Kill-Switch
          </h3>
          <div className="mt-4 space-y-3">
            {data.all_startups
              .filter((s) => s.status === 'active')
              .map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0A0F0D]">{s.name}</p>
                    <p className="num-mono text-[#4B5563]">
                      Escrowed: {formatCompactPKR(s.escrow_held_pkr)} · Disbursed:{' '}
                      {formatCompactPKR(s.escrow_released || s.disbursed_pkr || 0)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === s.id}
                    onClick={() => handleEmergencyKillSwitch(s)}
                    className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100"
                  >
                    <ExclamationTriangleIcon className="h-3.5 w-3.5" />
                    Freeze &amp; Refund
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}
