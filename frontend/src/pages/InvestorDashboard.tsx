import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowRightIcon,
  ArrowsRightLeftIcon,
  BuildingLibraryIcon,
  DocumentTextIcon,
  HandThumbDownIcon,
  HandThumbUpIcon,
  LockClosedIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import { CertificateModal } from '../components/ui/CertificateModal'
import { useAuth } from '../contexts/AuthContext'
import {
  api,
  extractApiError,
  formatCompactPKR,
  formatPKR,
  type ApiResponse,
} from '../lib/api'
import type { CertificateDossier, InvestmentPosition } from '../types/capnest'
import type {
  CastMilestoneVoteRequestPayload,
  InvestorPortfolioResponse,
  MessageResponse,
} from '../types/api'

export const InvestorDashboard: React.FC = () => {
  const { user } = useAuth()
  const [summary, setSummary] = useState<InvestorPortfolioResponse['summary'] | null>(null)
  const [positions, setPositions] = useState<InvestmentPosition[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCertificate, setActiveCertificate] = useState<CertificateDossier | null>(null)

  const loadPortfolio = useCallback(async () => {
    try {
      const res = await api.get<InvestorPortfolioResponse>('/investments/portfolio')
      setSummary(res.data.summary)
      setPositions(res.data.investments || [])
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPortfolio()
  }, [loadPortfolio])

  const openCertificate = async (invId: string) => {
    try {
      const res = await api.get<CertificateDossier>(`/investments/${invId}/certificate`)
      setActiveCertificate(res.data)
    } catch (err) {
      toast.error(extractApiError(err))
    }
  }

  const handleQuickVote = async (milestoneId: string, vote: 'approve' | 'dispute') => {
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        CastMilestoneVoteRequestPayload
      >(`/milestones/${milestoneId}/vote`, {
        vote,
        comment:
          vote === 'approve'
            ? 'Verified milestone audit pack from Investor Command Center.'
            : 'Holding release pending supplemental vendor invoices.',
      })
      toast.success(res.data.message)
      await loadPortfolio()
    } catch (err) {
      toast.error(extractApiError(err))
    }
  }

  // Collect submitted milestones across portfolio awaiting backer governance
  const governanceItems = positions.flatMap((pos) =>
    (pos.milestones || [])
      .filter((m) => m.status === 'submitted' && pos.status !== 'refunded')
      .map((m) => ({ milestone: m, startupName: pos.startup?.name, weightPkr: pos.amount_pkr }))
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Top Investor Vault Header */}
      <div className="surface-obsidian p-7 sm:p-9 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-300">
            Syndicate Investor Command Center
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-white">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-xs text-slate-300 font-mono">
            Protection Track: {user?.investor_tier?.replace('_', ' ').toUpperCase()} · FBR{' '}
            {summary?.fbr_filer ? 'ATL Filer (15% CGT)' : 'Non-Filer (30% CGT)'} · Carry:{' '}
            {summary?.syndicate_carry_percent || 2.5}% on net gain only
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/escrow" className="btn-ivory text-xs">
            <BuildingLibraryIcon className="h-4 w-4 text-[#16A34A]" />
            Fund Raast Escrow (Rs 500+)
          </Link>
          <Link to="/deals" className="btn-ivory text-xs">
            Shark M&amp;A Deal Rooms
          </Link>
          <Link to="/startups" className="btn-copper text-xs">
            Invest from Rs 500
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* 4 Key Portfolio Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Total Syndicate Committed</div>
          <div className="font-mono text-2xl font-bold text-[#0B1220] tabular-nums mt-1">
            {formatPKR(summary?.total_committed_pkr || 0)}
          </div>
          <div className="text-[11px] text-[#647084] mt-1">
            Across {summary?.active_positions_count || 0} active SPV positions
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Protected in Bank Escrow</div>
          <div className="font-mono text-2xl font-bold text-[#0F3D3E] tabular-nums mt-1">
            {formatPKR(summary?.escrow_protected_pkr || 0)}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1">
            <LockClosedIcon className="h-3.5 w-3.5" /> Unreleased milestone protection
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Deployed in Approved Tranches</div>
          <div className="font-mono text-2xl font-bold text-[#B45309] tabular-nums mt-1">
            {formatPKR(summary?.deployed_in_ventures_pkr || 0)}
          </div>
          <div className="text-[11px] text-[#647084] mt-1">Dual-Key verified disbursements</div>
        </div>

        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Available Escrow Sub-Ledger</div>
          <div className="font-mono text-2xl font-bold text-[#0B1220] tabular-nums mt-1">
            {formatPKR(summary?.available_escrow_balance_pkr || user?.escrow_balance || 0)}
          </div>
          <Link to="/escrow" className="text-[11px] font-semibold text-[#B45309] hover:underline mt-1 inline-block">
            Generate Raast Voucher &rarr;
          </Link>
        </div>
      </div>

      {/* Live Milestone Governance Alert if any submitted milestones exist */}
      {governanceItems.length > 0 && (
        <div className="rounded-2xl border border-amber-400 bg-amber-50/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-[#92400E]">
                Action Required · Dual-Key Syndicate Governance
              </span>
              <h2 className="font-serif text-2xl text-[#0B1220]">
                Submitted Milestone Proofs Awaiting Your Capital-Weighted Vote
              </h2>
            </div>
            <ShieldCheckIcon className="h-7 w-7 text-[#B45309]" />
          </div>

          <div className="space-y-3">
            {governanceItems.map(({ milestone, startupName, weightPkr }) => (
              <div
                key={milestone.id}
                className="rounded-xl bg-white border border-amber-300 p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="text-xs font-mono text-[#B45309] font-semibold">
                    {startupName} · {milestone.fund_percentage}% Tranche · Your Voting Weight:{' '}
                    {formatPKR(weightPkr)}
                  </div>
                  <div className="font-semibold text-sm text-[#0B1220]">{milestone.title}</div>
                  <p className="text-xs text-[#475569]">{milestone.proof_summary}</p>
                </div>

                <div className="flex items-center gap-2">
                  {milestone.my_vote && (
                    <span className="rounded bg-[#F3EFE6] px-2.5 py-1 font-mono text-[11px] text-[#0B1220]">
                      Voted: {milestone.my_vote.toUpperCase()}
                    </span>
                  )}
                  <button
                    onClick={() => handleQuickVote(milestone.id, 'approve')}
                    className="btn-obsidian py-1.5 px-3 text-xs"
                  >
                    <HandThumbUpIcon className="h-3.5 w-3.5 text-emerald-400" />
                    Approve
                  </button>
                  <button
                    onClick={() => handleQuickVote(milestone.id, 'dispute')}
                    className="btn-ivory py-1.5 px-3 text-xs text-red-700"
                  >
                    <HandThumbDownIcon className="h-3.5 w-3.5" />
                    Dispute
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Portfolio Holdings */}
      <div className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECE8DF] pb-4">
          <div>
            <h2 className="font-serif text-2xl text-[#0B1220]">
              Beneficial SPV &amp; Musharakah Holdings
            </h2>
            <p className="text-xs text-[#647084] mt-0.5">
              Download official SPV Allocation Certificates or list units on NestExchange.
            </p>
          </div>
          <Link to="/exchange" className="btn-ivory text-xs">
            <ArrowsRightLeftIcon className="h-4 w-4" />
            NestExchange Secondary Board
          </Link>
        </div>

        {loading ? (
          <p className="text-xs text-[#647084] py-8 text-center">Loading portfolio positions...</p>
        ) : positions.length === 0 ? (
          <div className="text-center py-10 space-y-3">
            <p className="text-sm text-[#475569]">
              You have not locked any syndicate commitments yet.
            </p>
            <Link to="/startups" className="btn-obsidian text-xs">
              Browse Vetted Pakistani Startups
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {positions.map((pos) => (
              <div
                key={pos.id}
                className="rounded-xl border border-[#E4E0D6] bg-[#FAF8F4] p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/startups/${pos.startup_id}`}
                      className="font-serif text-2xl text-[#0B1220] hover:text-[#B45309]"
                    >
                      {pos.startup?.name || 'Venture'}
                    </Link>
                    <span className="rounded bg-[#0B1220] px-2 py-0.5 font-mono text-[10px] uppercase text-amber-300">
                      {pos.certificate_no}
                    </span>
                    <span className="rounded bg-white border border-[#D8D3C8] px-2 py-0.5 font-mono text-[10px] uppercase text-[#475569]">
                      {pos.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs font-mono text-[#475569]">
                    <span>Principal: {formatPKR(pos.amount_pkr)}</span>
                    <span>Pool Share: {pos.equity_percent.toFixed(4)}%</span>
                    <span className="text-[#0F3D3E]">
                      Escrow Protected: {formatCompactPKR(pos.escrow_protected_pkr)}
                    </span>
                    <span>Deployed: {formatCompactPKR(pos.deployed_pkr)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCertificate(pos.id)}
                    className="btn-ivory py-2 px-3 text-xs"
                  >
                    <DocumentTextIcon className="h-4 w-4 text-[#B45309]" />
                    SPV Certificate
                  </button>
                  <Link
                    to={`/startups/${pos.startup_id}`}
                    className="btn-obsidian py-2 px-3 text-xs"
                  >
                    Deal Room
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CertificateModal
        certificate={activeCertificate}
        onClose={() => setActiveCertificate(null)}
      />
    </div>
  )
}
