import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AcademicCapIcon,
  BoltIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import api, { formatCompactPKR } from '../lib/api'
import type { StartupDeal } from '../types/capnest'
import type { StartupListQueryParams, StartupListResponse } from '../types/api'
import { VentureCard } from '../components/ui/VentureCard'

const SECTORS = ['All', 'AgriTech', 'HealthTech', 'Climate & Energy', 'FinTech', 'B2B SaaS', 'EdTech']

export function StartupListPage() {
  const [startups, setStartups] = useState<StartupDeal[]>([])
  const [loading, setLoading] = useState(true)
  const [sector, setSector] = useState('All')
  const [search, setSearch] = useState('')
  const [shariahOnly, setShariahOnly] = useState(false)
  const [nicOnly, setNicOnly] = useState(false)
  const [instrument, setInstrument] = useState<'all' | StartupDeal['deal_instrument']>('all')

  useEffect(() => {
    setLoading(true)
    const params: StartupListQueryParams = {
      sector: sector === 'All' ? undefined : sector,
      shariah_only: shariahOnly || undefined,
      incubator_only: nicOnly || undefined,
      instrument: instrument === 'all' ? undefined : instrument,
      search: search.trim() || undefined,
    }
    api
      .get<StartupListResponse>('/startups', {
        params,
      })
      .then((res) => setStartups(res.data.items || []))
      .finally(() => setLoading(false))
  }, [sector, shariahOnly, nicOnly, instrument, search])

  const totalEscrow = startups.reduce((acc, s) => acc + (s.amount_raised || 0), 0)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* High-contrast startup list header */}
      <div className="hero-naya-mesh rounded-3xl border border-[#BBF7D0] p-8 sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#15803D]">
              Verified Pakistani Startups · Citizen Tickets from Rs 500
            </span>
            <h1 className="mt-3 font-display text-4xl font-bold text-[#16A34A] sm:text-5xl">
              Find Your Next <span className="text-[#0A0F0D]">Investment</span>
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#374151] sm:text-base">
              Every listed venture is SECP `(Private) Limited` verified, AAOIFI Shariah-screened, pre-audited by
              CapNest Sentinel AI, and locked under Dual-Key Meezan Bank Milestone Escrow.
            </p>
          </div>

          <div className="forest-stage rounded-2xl px-6 py-4 text-white shadow-md">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86EFAC]">
              Live Committed Volume
            </p>
            <p className="mt-0.5 num-mono text-2xl font-bold text-[#FACC15]">
              {formatCompactPKR(totalEscrow)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#DCFCE7]/80">
              Min Citizen Ticket: <strong className="text-white">Rs 500</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-[#9CA3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search startup, city (Islamabad, Lahore, Sialkot...), NIC cohort, or sector..."
              className="w-full rounded-xl border border-[#D1D5DB] bg-[#FAFCFA] py-2.5 pl-10 pr-4 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={instrument}
            onChange={(e) =>
              setInstrument(e.target.value as 'all' | StartupDeal['deal_instrument'])
            }
            className="rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm font-medium text-[#111827] focus:border-[#16A34A] focus:outline-none"
          >
            <option value="all">All Deal Structures</option>
            <option value="diminishing_musharakah_revshare">Revenue-Share (Diminishing Musharakah)</option>
            <option value="spv_musharakah_equity">Equity Pool (Single-Line SPV)</option>
          </select>

          <button
            type="button"
            onClick={() => setShariahOnly(!shariahOnly)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
              shariahOnly
                ? 'border-[#16A34A] bg-[#DCFCE7] text-[#15803D]'
                : 'border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F9FAFB]'
            }`}
          >
            <ShieldCheckIcon className="h-4 w-4" />
            Shariah Certified
          </button>

          <button
            type="button"
            onClick={() => setNicOnly(!nicOnly)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
              nicOnly
                ? 'border-[#CA8A04] bg-[#FEF9C3] text-[#854D0E]'
                : 'border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F9FAFB]'
            }`}
          >
            <AcademicCapIcon className="h-4 w-4" />
            NIC / BIC Graduates
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {SECTORS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSector(s)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  sector === s
                    ? 'bg-[#16A34A] text-white shadow-sm'
                    : 'bg-[#F3F4F6] text-[#374151] hover:bg-[#DCFCE7]/60'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <Link
            to="/deals"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
          >
            <BoltIcon className="h-4 w-4 text-[#CA8A04]" />
            Looking to buy 100% of a startup? Open Shark M&amp;A Desk &rarr;
          </Link>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white p-6" />
          ))}
        </div>
      ) : startups.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-[#E5E7EB] bg-white p-12 text-center">
          <p className="font-display text-xl font-bold text-[#111827]">
            No startups match your current filters
          </p>
          <button
            type="button"
            onClick={() => {
              setSector('All')
              setSearch('')
              setShariahOnly(false)
              setNicOnly(false)
              setInstrument('all')
            }}
            className="btn-emerald mt-4 px-5 py-2 text-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {startups.map((stp) => (
            <VentureCard key={stp.id} startup={stp} />
          ))}
        </div>
      )}
    </div>
  )
}
