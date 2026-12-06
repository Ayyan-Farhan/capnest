import { Link } from 'react-router-dom'
import {
  AcademicCapIcon,
  ArrowRightIcon,
  BoltIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline'
import { formatCompactPKR, formatPKR } from '../../lib/api'
import { MIN_INVESTMENT_PKR } from '../../lib/constants'
import type { StartupDeal } from '../../types/capnest'

export function VentureCard({ startup }: { startup: StartupDeal }) {
  const pct = Math.min(100, Math.max(0, startup.progress_percent || 0))
  const minTicket = Math.max(MIN_INVESTMENT_PKR, startup.min_investment || MIN_INVESTMENT_PKR)

  return (
    <Link
      to={`/startups/${startup.id}`}
      className="venture-card group flex flex-col justify-between p-6"
    >
      <div>
        {/* Top Sector + Shariah + AI Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-semibold text-[#374151]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
            {startup.sector} · {startup.city}
          </span>

          <div className="flex items-center gap-1.5">
            {startup.shariah_certified && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                <ShieldCheckIcon className="h-3.5 w-3.5" />
                Halal {startup.shariah_score}
              </span>
            )}
            {startup.ai_viability_score && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#052E16] px-2 py-0.5 num-mono text-[10px] font-bold text-[#FACC15]">
                AI {startup.ai_viability_score}
              </span>
            )}
          </div>
        </div>

        {/* NIC Seal + PSF + Shark M&A Openness */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {startup.incubator_verified && startup.incubator_name !== 'Independent' && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#FDE047] bg-[#FEFCE8] px-2 py-0.5 text-[11px] font-semibold text-[#854D0E]">
              <AcademicCapIcon className="h-3.5 w-3.5 text-[#CA8A04]" />
              {startup.incubator_name}
            </span>
          )}
          {startup.psf_grant_eligible && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#065F46]">
              <SparklesIcon className="h-3 w-3 text-[#16A34A]" />
              PSF +30% Grant
            </span>
          )}
          {startup.open_to_acquisition !== false && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-semibold text-[#0369A1]">
              <BoltIcon className="h-3 w-3" />
              Shark M&amp;A Open
            </span>
          )}
        </div>

        {/* Venture Title & Tagline */}
        <h3 className="mt-3 font-display text-[22px] font-bold leading-snug text-[#0A0F0D] transition-colors group-hover:text-[#15803D]">
          {startup.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#4B5563]">
          {startup.tagline}
        </p>

        {/* Clean Plain-English Return Summary Box */}
        <div className="mt-4 rounded-xl border border-[#ECFDF5] bg-[#F8FCF9] px-3.5 py-2.5 text-xs">
          <div className="flex items-center justify-between text-[#374151]">
            <span className="font-medium">Model</span>
            <span className="font-bold text-[#052E16]">
              {startup.deal_instrument === 'diminishing_musharakah_revshare'
                ? `${startup.revenue_share_percent}% Rev-Share (${startup.return_cap_multiple}x Cap)`
                : `${startup.equity_offered}% Equity SPV Pool`}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#6B7280]">
            <span className="num-mono">SECP CUIN {startup.secp_cuin || 'Pending'}</span>
            <span className="num-mono font-semibold text-[#15803D]">
              MRR: {formatCompactPKR(startup.monthly_revenue_pkr)}
            </span>
          </div>
        </div>
      </div>

      {/* Progress Bar + Signature NayaCapital Gold Ticket Pill & Emerald CTA */}
      <div className="mt-5 pt-3 border-t border-[#F1F5F2]">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8F3EC]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="num-mono font-semibold text-[#111827]">
            {formatCompactPKR(startup.amount_raised)}{' '}
            <span className="font-normal text-[#6B7280]">of {formatCompactPKR(startup.funding_goal)}</span>
          </span>
          <span className="num-mono font-bold text-[#16A34A]">{startup.progress_percent}%</span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2.5">
          <span className="rounded-full bg-[#FEF08A] px-3.5 py-1.5 num-mono text-xs font-bold text-[#713F12]">
            From {formatPKR(minTicket, { maximumFractionDigits: 3 })}
          </span>
          <span className="btn-emerald flex-1 py-2 px-4 text-xs">
            View &amp; Invest
            <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  )
}
