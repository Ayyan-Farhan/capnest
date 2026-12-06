import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  AcademicCapIcon,
  CheckBadgeIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import { api, extractApiError, formatCompactPKR, formatPKR, type ApiResponse } from '../lib/api'
import type { IncubatorHub, StartupDeal } from '../types/capnest'
import type { IncubatorEndorseRequestPayload, MessageResponse } from '../types/api'

interface IncubatorMetrics {
  cohort_ventures_count: number
  verified_cohorts_count: number
  awaiting_endorsement_count: number
  total_private_capital_mobilized_pkr: number
  ignite_psf_30pct_grant_pipeline_pkr: number
}

export const IncubatorDashboard: React.FC = () => {
  const { user } = useAuth()
  const [metrics, setMetrics] = useState<IncubatorMetrics | null>(null)
  const [ventures, setVentures] = useState<StartupDeal[]>([])
  const [registry, setRegistry] = useState<IncubatorHub[]>([])
  const [loading, setLoading] = useState(true)

  // Endorse Modal State
  const [endorseTarget, setEndorseTarget] = useState<StartupDeal | null>(null)
  const [endorseHub, setEndorseHub] = useState('NIC Islamabad')
  const [endorseNote, setEndorseNote] = useState('')
  const [psfEligible, setPsfEligible] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const loadPortal = useCallback(async () => {
    try {
      const res = await api.get<{
        metrics: IncubatorMetrics
        ventures: StartupDeal[]
        incubators_registry: IncubatorHub[]
      }>('/incubator/dashboard')
      setMetrics(res.data.metrics)
      setVentures(res.data.ventures || [])
      setRegistry(res.data.incubators_registry || [])
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPortal()
  }, [loadPortal])

  const handleEndorse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!endorseTarget) return
    setSubmitting(true)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        IncubatorEndorseRequestPayload
      >(`/incubator/startups/${endorseTarget.id}/endorse`, {
        incubator_name: endorseHub,
        endorsement_note: endorseNote.trim(),
        psf_grant_eligible: psfEligible,
      })
      toast.success(res.data.message)
      setEndorseTarget(null)
      setEndorseNote('')
      await loadPortal()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="surface-obsidian p-7 sm:p-9 space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-amber-300">
          <AcademicCapIcon className="h-4 w-4" />
          NIC · NSTP · HEC University BIC Cohort Verification Desk
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl text-white">
          {user?.organization_name || 'Pakistan Incubation Partner Portal'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
          Verify graduated cohort startups, attach official due-diligence seals for retail syndicate
          confidence, and monitor 70% private syndicate commitments unlocking Ignite&apos;s 30%
          Pakistan Startup Fund (PSF) non-dilutive grants.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Cohort Ventures Registered</div>
          <div className="font-mono text-2xl font-bold text-[#0B1220] mt-1">
            {metrics?.cohort_ventures_count || 0}
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">
            {metrics?.awaiting_endorsement_count || 0} awaiting cohort sign-off
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Endorsed Cohort Seals</div>
          <div className="font-mono text-2xl font-bold text-emerald-800 mt-1">
            {metrics?.verified_cohorts_count || 0}
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Private Syndicate Capital Mobilized</div>
          <div className="font-mono text-2xl font-bold text-[#0B1220] mt-1">
            {formatCompactPKR(metrics?.total_private_capital_mobilized_pkr || 0)}
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="text-xs text-[#647084]">Ignite PSF 30% Grant Pipeline</div>
          <div className="font-mono text-2xl font-bold text-[#B45309] mt-1">
            {formatCompactPKR(metrics?.ignite_psf_30pct_grant_pipeline_pkr || 0)}
          </div>
        </div>
      </div>

      {/* Ventures Cohort Table */}
      <div className="surface-card p-6 sm:p-8 space-y-5">
        <h2 className="font-serif text-2xl text-[#0B1220]">
          Incubated Cohort Ventures &amp; Endorsement Queue
        </h2>

        {loading ? (
          <p className="text-xs text-[#647084] py-8 text-center">Loading cohort ventures...</p>
        ) : (
          <div className="space-y-4">
            {ventures.map((stp) => (
              <div
                key={stp.id}
                className={`rounded-xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
                  !stp.incubator_verified
                    ? 'border-amber-400 bg-amber-50/40'
                    : 'border-[#E4E0D6] bg-[#FAF8F4]'
                }`}
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/startups/${stp.id}`}
                      className="font-serif text-2xl text-[#0B1220] hover:text-[#B45309]"
                    >
                      {stp.name}
                    </Link>
                    <span className="rounded bg-[#0B1220] px-2 py-0.5 font-mono text-[10px] uppercase text-amber-300">
                      {stp.incubator_name}
                    </span>
                    {stp.incubator_verified ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        <CheckBadgeIcon className="h-3.5 w-3.5" /> Verified Cohort Seal
                      </span>
                    ) : (
                      <span className="rounded bg-amber-500 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0B1220]">
                        AWAITING ENDORSEMENT
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#475569]">{stp.tagline}</p>
                  {stp.incubator_endorsement_note && (
                    <p className="text-xs italic text-[#92400E]">
                      Endorsement: &ldquo;{stp.incubator_endorsement_note}&rdquo;
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 pt-1 text-xs font-mono text-[#647084]">
                    <span>SECP CUIN: {stp.secp_cuin || 'Pending'}</span>
                    <span>
                      Raised: {formatPKR(stp.amount_raised)} / {formatPKR(stp.funding_goal)}
                    </span>
                    {stp.psf_grant_eligible && (
                      <span className="inline-flex items-center gap-1 text-[#0F3D3E]">
                        <SparklesIcon className="h-3.5 w-3.5" /> PSF 30% Match:{' '}
                        {formatCompactPKR(stp.funding_goal * 0.3)}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEndorseTarget(stp)
                    setEndorseHub(stp.incubator_name || 'NIC Islamabad')
                    setEndorseNote(
                      stp.incubator_endorsement_note ||
                        `Verified graduate of ${stp.incubator_name}; commercial traction, founder governance, and field prototype validated by Cohort Committee.`
                    )
                  }}
                  className={stp.incubator_verified ? 'btn-ivory text-xs' : 'btn-copper text-xs'}
                >
                  <AcademicCapIcon className="h-4 w-4" />
                  {stp.incubator_verified ? 'Update Cohort Memo' : 'Endorse & Issue Seal'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Endorse Modal */}
      {endorseTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleEndorse} className="w-full max-w-lg surface-card p-6 space-y-4">
            <h3 className="font-serif text-2xl text-[#0B1220]">
              Issue Official Cohort Endorsement — {endorseTarget.name}
            </h3>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Certifying Incubation Center / BIC
              </label>
              <select
                value={endorseHub}
                onChange={(e) => setEndorseHub(e.target.value)}
                className="input-capnest text-xs"
              >
                {registry.map((h) => (
                  <option key={h.id} value={h.name}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Official Due-Diligence Endorsement Memo (Displayed in Deal Room)
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={endorseNote}
                onChange={(e) => setEndorseNote(e.target.value)}
                className="input-capnest text-xs"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#334155]">
              <input
                type="checkbox"
                checked={psfEligible}
                onChange={(e) => setPsfEligible(e.target.checked)}
                className="h-4 w-4 accent-[#0B1220]"
              />
              <span>Certify startup for Ignite Pakistan Startup Fund (PSF) 30% Co-Grant Track</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEndorseTarget(null)}
                className="btn-ivory text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-copper text-xs">
                {submitting ? 'Publishing Seal...' : 'Publish Official Cohort Seal'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
