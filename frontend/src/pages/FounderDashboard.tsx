import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  AcademicCapIcon,
  ArrowUpTrayIcon,
  CheckBadgeIcon,
  DocumentCheckIcon,
  PlusIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import { api, extractApiError, formatCompactPKR, formatPKR, type ApiResponse } from '../lib/api'
import type { MilestoneItem, StartupDeal } from '../types/capnest'
import type {
  CompleteSecpRequestPayload,
  MessageResponse,
  StartupListResponse,
  SubmitMilestoneProofRequestPayload,
} from '../types/api'

export const FounderDashboard: React.FC = () => {
  const { user } = useAuth()
  const [ventures, setVentures] = useState<StartupDeal[]>([])
  const [loading, setLoading] = useState(true)

  // Milestone Proof Modal
  const [proofModalMs, setProofModalMs] = useState<MilestoneItem | null>(null)
  const [proofUrl, setProofUrl] = useState('https://')
  const [proofSummary, setProofSummary] = useState('')
  const [vendorUtilPkr, setVendorUtilPkr] = useState<number>(1500000)
  const [submittingProof, setSubmittingProof] = useState(false)

  // SECP eZfile Completion Modal (for incorporation_pending ventures)
  const [secpModalStp, setSecpModalStp] = useState<StartupDeal | null>(null)
  const [legalName, setLegalName] = useState('')
  const [cuin, setCuin] = useState('')
  const [ntn, setNtn] = useState('')
  const [corpIban, setCorpIban] = useState('PK36MEZN0009182736450192')
  const [submittingSecp, setSubmittingSecp] = useState(false)

  const loadVentures = useCallback(async () => {
    try {
      const res = await api.get<StartupListResponse>('/startups/my/list')
      setVentures(res.data.items || [])
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadVentures()
  }, [loadVentures])

  const handleProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!proofModalMs) return
    setSubmittingProof(true)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        SubmitMilestoneProofRequestPayload
      >(`/milestones/${proofModalMs.id}/submit`, {
        proof_url: proofUrl.trim(),
        proof_summary: proofSummary.trim(),
        vendor_utilization_pkr: vendorUtilPkr,
      })
      toast.success(res.data.message)
      setProofModalMs(null)
      setProofSummary('')
      await loadVentures()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setSubmittingProof(false)
    }
  }

  const handleCompleteSecp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!secpModalStp) return
    setSubmittingSecp(true)
    try {
      const res = await api.put<
        MessageResponse,
        ApiResponse<MessageResponse>,
        CompleteSecpRequestPayload
      >(`/startups/${secpModalStp.id}/secp-complete`, {
        legal_entity_name: legalName.trim(),
        secp_cuin: cuin.trim(),
        fbr_ntn: ntn.trim(),
        corporate_iban: corpIban.replace(/\s+/g, '').toUpperCase(),
      })
      toast.success(res.data.message)
      setSecpModalStp(null)
      await loadVentures()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setSubmittingSecp(false)
    }
  }

  const totalRaised = ventures.reduce((acc, s) => acc + (s.amount_raised || 0), 0)
  const totalReleased = ventures.reduce((acc, s) => acc + (s.escrow_released || 0), 0)
  const totalPsfGrants = ventures.reduce((acc, s) => acc + (s.psf_potential_grant_pkr || 0), 0)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="surface-obsidian p-7 sm:p-9 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-300">
            SECP (Private) Limited Founder Venture Studio
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-white">
            {user?.organization_name || user?.full_name}
          </h1>
          <p className="text-xs text-slate-300">
            Manage syndicate raises, upload milestone audit packs for backer governance, and unlock
            Ignite PSF 30% non-dilutive grants.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/deals" className="btn-ivory text-xs">
            Shark Buyout &amp; Investor Messages
          </Link>
          <Link to="/fbr-launchpad" className="btn-ivory text-xs">
            FBR Form 181 &amp; SECP Studio
          </Link>
          <Link to="/founder/new" className="btn-copper text-xs">
            <PlusIcon className="h-5 w-5" />
            Register New (Pvt.) Ltd. Venture
          </Link>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Total Syndicate Raised</div>
          <div className="font-mono text-2xl font-bold text-[#0B1220] tabular-nums mt-1">
            {formatPKR(totalRaised)}
          </div>
        </div>
        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Disbursed to Corporate IBAN</div>
          <div className="font-mono text-2xl font-bold text-emerald-800 tabular-nums mt-1">
            {formatPKR(totalReleased)}
          </div>
          <div className="text-[11px] text-[#647084] mt-0.5">Net of 1.5% orchestration fee</div>
        </div>
        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Held in Milestone Escrow</div>
          <div className="font-mono text-2xl font-bold text-[#0F3D3E] tabular-nums mt-1">
            {formatPKR(Math.max(0, totalRaised - totalReleased))}
          </div>
        </div>
        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Ignite PSF 30% Grant Track</div>
          <div className="font-mono text-2xl font-bold text-[#B45309] tabular-nums mt-1">
            {formatCompactPKR(totalPsfGrants)}
          </div>
        </div>
      </div>

      {/* Ventures List */}
      {loading ? (
        <div className="surface-card p-12 text-center text-xs text-[#647084]">
          Loading founder ventures...
        </div>
      ) : ventures.length === 0 ? (
        <div className="surface-card p-12 text-center space-y-4">
          <h3 className="font-serif text-2xl text-[#0B1220]">No Registered Ventures Yet</h3>
          <p className="text-sm text-[#647084] max-w-md mx-auto">
            Register an existing SECP (Private) Limited startup or enter our guided SECP eZfile
            incorporation track.
          </p>
          <Link to="/founder/new" className="btn-obsidian">
            Launch 4-Step Pvt-Ltd Registration Wizard
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {ventures.map((stp) => (
            <div key={stp.id} className="surface-card p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECE8DF] pb-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/startups/${stp.id}`}
                      className="font-serif text-3xl text-[#0B1220] hover:text-[#B45309]"
                    >
                      {stp.name}
                    </Link>
                    <span className="rounded bg-[#0B1220] px-2.5 py-0.5 font-mono text-xs uppercase text-amber-300">
                      {stp.status.replace('_', ' ')}
                    </span>
                    {stp.incubator_verified && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-300 px-2 py-0.5 text-xs font-semibold text-[#92400E]">
                        <AcademicCapIcon className="h-3.5 w-3.5" />
                        {stp.incubator_name} Endorsed
                      </span>
                    )}
                    {stp.shariah_certified && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        <CheckBadgeIcon className="h-3.5 w-3.5" />
                        Shariah {stp.shariah_score}/100
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-[#647084]">
                    CUIN: {stp.secp_cuin || 'Pending SECP eZfile'} · NTN: {stp.fbr_ntn || 'Pending'}{' '}
                    · Cap-Table Seats: {stp.direct_cap_table_seats_used}/50 · Onboarding Fee:{' '}
                    {formatPKR(stp.onboarding_fee_pkr)}
                  </p>
                </div>

                <div className="text-right">
                  <div className="font-mono text-xl font-bold text-[#0B1220]">
                    {formatPKR(stp.amount_raised)}{' '}
                    <span className="text-xs font-normal text-[#647084]">
                      / {formatPKR(stp.funding_goal)}
                    </span>
                  </div>
                  {stp.psf_grant_eligible && (
                    <div className="inline-flex items-center gap-1 text-xs font-mono text-[#B45309] mt-1">
                      <SparklesIcon className="h-3.5 w-3.5" />
                      PSF 30% Potential: {formatCompactPKR(stp.psf_potential_grant_pkr)}
                    </div>
                  )}
                </div>
              </div>

              {stp.status === 'incorporation_pending' && (
                <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 text-xs text-[#78350F]">
                    <div className="font-semibold text-sm text-[#92400E]">
                      SECP eZfile (Private) Limited Incorporation Track Active
                    </div>
                    <p>
                      Once SECP issues your 7-digit CUIN and FBR Corporate NTN, file them here to
                      promote your venture to Compliance Deal Room Review.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSecpModalStp(stp)
                      setLegalName(stp.legal_entity_name || `${stp.name} (Private) Limited`)
                    }}
                    className="btn-copper text-xs shrink-0"
                  >
                    <DocumentCheckIcon className="h-4 w-4" />
                    Submit Issued SECP CUIN
                  </button>
                </div>
              )}

              {/* Milestones Execution Table */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#475569]">
                  Escrow Tranche Governance ({stp.milestones.length} Milestones)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {stp.milestones.map((ms) => (
                    <div
                      key={ms.id}
                      className="rounded-xl border border-[#E4E0D6] bg-[#FAF8F4] p-4 flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="font-bold text-[#B45309]">{ms.fund_percentage}%</span>
                          <span className="uppercase text-[#475569]">{ms.status}</span>
                        </div>
                        <div className="font-semibold text-sm text-[#0B1220]">{ms.title}</div>
                        <p className="text-xs text-[#647084] line-clamp-2">{ms.description}</p>
                      </div>

                      {(ms.status === 'pending' || ms.status === 'rejected') &&
                        (stp.status === 'active' || stp.status === 'funded') && (
                          <button
                            type="button"
                            onClick={() => {
                              setProofModalMs(ms)
                              setProofUrl(`https://${stp.name.toLowerCase().replace(/\s+/g, '')}.pk/audit/${ms.id}.pdf`)
                            }}
                            className="btn-obsidian py-1.5 px-3 text-xs w-full"
                          >
                            <ArrowUpTrayIcon className="h-3.5 w-3.5" />
                            Upload Audit Proof
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Submit Milestone Proof Modal */}
      {proofModalMs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleProofSubmit} className="w-full max-w-lg surface-card p-6 space-y-4">
            <h3 className="font-serif text-2xl text-[#0B1220]">
              Submit Milestone Audit Proof for Backer Vote
            </h3>
            <p className="text-xs text-[#475569]">
              <strong>{proofModalMs.title}</strong> ({proofModalMs.fund_percentage}% Tranche). Funds
              will NOT auto-release—backers will cast capital-weighted votes before Compliance
              disburses to your Corporate IBAN.
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Audit Dossier / GST Invoices / Telemetry URL
              </label>
              <input
                type="url"
                required
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                className="input-capnest font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Verified Vendor Utilization Amount (PKR)
              </label>
              <input
                type="number"
                min={0}
                required
                value={vendorUtilPkr}
                onChange={(e) => setVendorUtilPkr(Number(e.target.value))}
                className="input-capnest font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Executive Proof Summary (KPIs Achieved)
              </label>
              <textarea
                rows={3}
                required
                minLength={15}
                value={proofSummary}
                onChange={(e) => setProofSummary(e.target.value)}
                placeholder="Describe deployed units, signed customer SLAs, and bank collection proof..."
                className="input-capnest text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProofModalMs(null)}
                className="btn-ivory text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={submittingProof} className="btn-copper text-xs">
                {submittingProof ? 'Submitting...' : 'Submit for Dual-Key Vote'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Complete SECP CUIN Filing Modal */}
      {secpModalStp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleCompleteSecp} className="w-full max-w-lg surface-card p-6 space-y-4">
            <h3 className="font-serif text-2xl text-[#0B1220]">
              Complete SECP (Private) Limited Filing
            </h3>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Incorporated Legal Entity Name
              </label>
              <input
                type="text"
                required
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                className="input-capnest"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  7-Digit SECP CUIN
                </label>
                <input
                  type="text"
                  maxLength={7}
                  required
                  value={cuin}
                  onChange={(e) => setCuin(e.target.value.replace(/\D/g, ''))}
                  placeholder="0264192"
                  className="input-capnest font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Corporate FBR NTN
                </label>
                <input
                  type="text"
                  required
                  value={ntn}
                  onChange={(e) => setNtn(e.target.value)}
                  placeholder="8492014-7"
                  className="input-capnest font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                24-Character Corporate Escrow IBAN
              </label>
              <input
                type="text"
                maxLength={24}
                required
                value={corpIban}
                onChange={(e) => setCorpIban(e.target.value.toUpperCase())}
                className="input-capnest font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSecpModalStp(null)}
                className="btn-ivory text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={submittingSecp} className="btn-obsidian text-xs">
                {submittingSecp ? 'Filing...' : 'Verify & Promote to Compliance'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
