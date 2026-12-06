import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AcademicCapIcon,
  ArrowRightIcon,
  BoltIcon,
  BuildingLibraryIcon,
  CpuChipIcon,
  DocumentCheckIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import api, { formatCompactPKR, formatPKR } from '../lib/api'
import {
  DEFAULT_INVESTMENT_PKR,
  INVESTMENT_TICKET_PRESETS_PKR,
  MIN_INVESTMENT_PKR,
  PKR_AMOUNT_STEP_PKR,
} from '../lib/constants'
import type { IncubatorInfo, StartupDeal } from '../types/capnest'
import type { IncubatorListResponse, StartupListResponse } from '../types/api'
import { SovereignGyroscope } from '../components/ui/SovereignGyroscope'
import { VentureCard } from '../components/ui/VentureCard'

export function LandingPage() {
  const [startups, setStartups] = useState<StartupDeal[]>([])
  const [incubators, setIncubators] = useState<IncubatorInfo[]>([])
  const [ticketPKR, setTicketPKR] = useState<number>(DEFAULT_INVESTMENT_PKR)
  const [monthlyRevPKR, setMonthlyRevPKR] = useState<number>(3200000)

  useEffect(() => {
    api
      .get<StartupListResponse>('/startups')
      .then((res) => setStartups((res.data.items || []).slice(0, 6)))
      .catch(() => {})
    api
      .get<IncubatorListResponse>('/ecosystem/incubators')
      .then((res) => setIncubators(res.data.incubators || []))
      .catch(() => {})
  }, [])

  // Interactive Micro-Investor Diminishing Musharakah Simulator (starts at Rs 500!)
  const poolGoal = 12000000
  const poolShare = ticketPKR / poolGoal
  const returnCapMultiple = 1.85
  const grossCapReturn = Math.round(ticketPKR * returnCapMultiple)
  const netProfitBeforeCarry = grossCapReturn - ticketPKR
  const capnestCarry = Math.round(netProfitBeforeCarry * 0.025) // strictly 2.5% on net gain
  const investorTakeHome = grossCapReturn - capnestCarry
  const quarterlyPayout = Math.max(45, Math.round(monthlyRevPKR * 3 * 0.06 * poolShare))
  const estMonthsToCap = Math.max(
    8,
    Math.min(48, Math.round((grossCapReturn / Math.max(1, quarterlyPayout)) * 3))
  )

  return (
    <div className="overflow-x-hidden">
      {/* 1. SIGNATURE NAYACAPITAL SUNLIT GOLD-MINT HERO + 3D GYROSCOPE */}
      <section className="hero-naya-mesh relative border-b border-[#DCFCE7]/80 pt-10 pb-16 lg:pt-14 lg:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#86EFAC] bg-white/90 px-4 py-1.5 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                  Pakistan&apos;s Verified Venture &amp; Milestone Escrow Platform
                </span>
              </div>

              <h1 className="mt-6 font-display text-5xl font-bold leading-[1.06] tracking-tight text-[#1E293B] sm:text-6xl lg:text-[68px]">
                Invest from{' '}
                <span className="inline-block text-[#16A34A] underline decoration-[#22C55E] decoration-4 underline-offset-8">
                  Rs 500.
                </span>
                <br />
                <span className="text-[#0A0F0D]">Own Pakistan&apos;s</span>
                <br />
                <span className="text-[#EAB308]">Future.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#374151] sm:text-lg">
                Back SECP-verified graduates from Pakistan&apos;s top{' '}
                <strong className="font-semibold text-[#0A0F0D]">National Incubation Centers (NICs)</strong>{' '}
                starting at <strong className="font-semibold text-[#15803D]">Rs 500</strong> — or open a{' '}
                <strong className="font-semibold text-[#0A0F0D]">Shark M&amp;A Deal Room</strong> to acquire
                breakout startups directly. Every Rupee stays locked in Partner-Bank Islamic Escrow until
                milestones are verified.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link to="/startups" className="btn-emerald px-7 py-3.5 text-base">
                  Start Investing
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link to="/deals" className="btn-outline-emerald px-6 py-3.5 text-base">
                  <BoltIcon className="h-4 w-4 text-[#CA8A04]" />
                  Shark Buyout &amp; M&amp;A Desk
                </Link>
              </div>

              {/* Ground-Truth Citizen Trust Strip */}
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <div className="flex -space-x-2">
                  {[
                    { code: 'BT', bg: 'bg-[#16A34A] text-white' },
                    { code: 'SM', bg: 'bg-[#15803D] text-white' },
                    { code: 'ZS', bg: 'bg-[#FACC15] text-[#052E16]' },
                    { code: 'OF', bg: 'bg-[#052E16] text-[#FACC15]' },
                    { code: 'AQ', bg: 'bg-[#22C55E] text-white' },
                  ].map((av) => (
                    <span
                      key={av.code}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-bold ${av.bg}`}
                    >
                      {av.code}
                    </span>
                  ))}
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] bg-white/90 px-4 py-2 text-xs text-[#374151] shadow-sm">
                  <span className="font-bold text-[#CA8A04]">★★★★★</span>{' '}
                  <span className="font-semibold text-[#0A0F0D]">0% Deposit Fee</span> · Raast, Meezan, HBL,
                  SadaPay, NayaPay &amp; JazzCash IBAN Ready
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <SovereignGyroscope />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. DEEP FOREST EMERALD + LUMINOUS GOLD CONTRAST STATS BAND */}
      <section className="forest-stage py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                value: 'Rs 60.45M+',
                label: 'Escrow-Protected Syndicate Volume',
                sub: 'Meezan Islamic Corporate Trust',
              },
              {
                value: 'Rs 500',
                label: 'Minimum Citizen Ticket',
                sub: 'Pooled in 1 SECP Sec. 2(49) SPV Seat',
              },
              {
                value: '9 NICs + BICs',
                label: 'National Incubator Pipeline',
                sub: 'Unlocks Ignite 30% PSF Free Grant',
              },
              {
                value: '2.5% Only',
                label: 'Profit Carry (On Net Gain)',
                sub: '0% Deposit · 0% Annual Mgmt Fee',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="forest-glass-card rounded-2xl p-6 text-center transition hover:border-[#FACC15]/45"
              >
                <p className="num-mono text-2xl font-bold tracking-tight text-[#FACC15] sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-white">{stat.label}</p>
                <p className="mt-1 text-xs text-[#86EFAC]/80">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED PAKISTANI STARTUPS (LIVE FROM CLOUD SUPABASE) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#16A34A]">
              SECP (Private) Limited · Shariah Screened · NIC Graduated
            </span>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-[#0A0F0D] sm:text-4xl">
              Featured <span className="text-[#16A34A]">Startups</span> Raising Now
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#4B5563]">
              Invest from Rs 500 in seconds as a citizen backer — or open a Mutual-NDA Deal Room to negotiate
              a strategic anchor stake or 100% Shark buyout.
            </p>
          </div>
          <Link to="/startups" className="btn-outline-emerald px-5 py-2.5 text-sm">
            View All Startups
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {startups.map((stp) => (
            <VentureCard key={stp.id} startup={stp} />
          ))}
        </div>
      </section>

      {/* 4. HUMAN-CRAFTED "MADE EFFORTLESS FOR INVESTORS · STRICT FOR STARTUPS" */}
      <section className="bg-gradient-to-b from-[#F2FBF5] to-white py-16 lg:py-20 border-y border-[#DCFCE7]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-3xl font-bold text-[#0A0F0D] sm:text-4xl">
              Effortless for Citizens. Institutional-Grade for Startups.
            </h2>
            <p className="mt-3 text-sm text-[#4B5563] sm:text-base">
              We stripped out every barrier for everyday Pakistani investors while enforcing ironclad SECP,
              FBR, NADRA biometric, and milestone-escrow rules on founders.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: DocumentCheckIcon,
                title: 'Smart CNIC OCR + Live Selfie',
                desc: 'Upload your CNIC front/back and snap a live camera selfie. On-device OCR extracts your 13-digit CNIC, checks your FBR ATL tax status, and verifies your Pakistani IBAN title.',
              },
              {
                step: '02',
                icon: BuildingLibraryIcon,
                title: 'Invest from Rs 500 via Raast Escrow',
                desc: 'Fund via 1LINK / Raast from Meezan, HBL, SadaPay, NayaPay, or JazzCash with 0% fee. 1,000+ micro-investors pool cleanly into 1 Single-Line Nominee SPV seat.',
              },
              {
                step: '03',
                icon: CpuChipIcon,
                title: 'Sentinel AI Audits · Humans Command',
                desc: 'Founders never get a blank cheque. CapNest Sentinel AI audits GST invoices & KPI telemetry at 1M-startup scale, backers vote, and a Human Escrow Officer signs every bank release.',
              },
            ].map((card) => (
              <div
                key={card.step}
                className="relative rounded-2xl border border-[#DCFCE7] bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <span className="num-mono absolute right-6 top-5 text-3xl font-bold text-[#DCFCE7]">
                  {card.step}
                </span>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
                  <card.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-[#0A0F0D]">{card.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563]">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE MICRO-TICKET RETURN CALCULATOR + SHARK M&A / FBR LAUNCHPAD */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Micro-Investor Return Simulator */}
          <div className="rounded-3xl border border-[#DCFCE7] bg-white p-7 shadow-sm sm:p-9 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF08A] px-3 py-1 text-xs font-bold text-[#713F12]">
              Interactive Citizen Return Simulator · Starts at Rs 500
            </span>
            <h3 className="mt-3 font-display text-2xl font-bold text-[#0A0F0D] sm:text-3xl">
              See How Your Micro-Ticket Grows
            </h3>
            <p className="mt-1.5 text-sm text-[#4B5563]">
              Model a Shariah-compliant Diminishing Musharakah revenue-share unit (`1.85x` buyout cap, `0%`
              deposit fee, `2.5%` carry strictly on net profit).
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <div className="flex justify-between text-sm font-semibold">
                  <span>Your Investment Ticket</span>
                  <span className="num-mono text-lg font-bold text-[#16A34A]">
                    {formatPKR(ticketPKR)}
                  </span>
                </div>
                <input
                  type="range"
                  min={MIN_INVESTMENT_PKR}
                  max={250000}
                  step={PKR_AMOUNT_STEP_PKR}
                  value={ticketPKR}
                  onChange={(e) => setTicketPKR(Number(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer accent-[#16A34A]"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {INVESTMENT_TICKET_PRESETS_PKR.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setTicketPKR(v)}
                      className={`rounded-full px-3 py-1 num-mono text-xs font-semibold transition ${
                        ticketPKR === v
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                      }`}
                    >
                      {formatPKR(v, { maximumFractionDigits: 3 })}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm font-semibold">
                  <span>Startup Monthly Revenue</span>
                  <span className="num-mono font-bold text-[#0A0F0D]">
                    {formatCompactPKR(monthlyRevPKR)} / mo
                  </span>
                </div>
                <input
                  type="range"
                  min={1000000}
                  max={12000000}
                  step={200000}
                  value={monthlyRevPKR}
                  onChange={(e) => setMonthlyRevPKR(Number(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer accent-[#CA8A04]"
                />
              </div>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3.5 rounded-2xl bg-[#052E16] p-5 text-white sm:grid-cols-4">
              <div>
                <p className="text-[11px] text-[#86EFAC]">Target Net Payout</p>
                <p className="mt-1 num-mono text-lg font-bold text-[#FACC15]">
                  {formatPKR(investorTakeHome)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#86EFAC]">Your Net Gain</p>
                <p className="mt-1 num-mono text-lg font-bold text-[#4ADE80]">
                  +{formatPKR(investorTakeHome - ticketPKR)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#86EFAC]">Upfront Fee</p>
                <p className="mt-1 num-mono text-lg font-bold text-white">Rs 0 (0%)</p>
              </div>
              <div>
                <p className="text-[11px] text-[#86EFAC]">Est. Payback Horizon</p>
                <p className="mt-1 num-mono text-lg font-bold text-[#FDE047]">~{estMonthsToCap} mos</p>
              </div>
            </div>
          </div>

          {/* Right Column: Shark Buyout Desk + Zero-to-Legal FBR Launchpad */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            <div className="forest-stage rounded-3xl p-7 text-white shadow-lg">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15]/20 px-3 py-1 text-xs font-bold text-[#FACC15]">
                <UserGroupIcon className="h-4 w-4" />
                Shark M&amp;A &amp; Direct Founder Channel
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold text-white">
                Want to Acquire an NIC Startup Outright?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#DCFCE7]/85">
                Industrial groups, overseas Pakistani angels, and corporate &ldquo;Sharks&rdquo; can sign a
                1-click Mutual NDA, chat directly with founders, and submit 100% buyout term sheets — with
                automatic <strong className="text-[#FACC15]">Tag-Along Escrow Payouts</strong> protecting every
                Rs 500 citizen investor.
              </p>
              <Link to="/deals" className="btn-gold mt-5 px-5 py-2.5 text-sm">
                Open Shark &amp; M&amp;A Desk
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
                <AcademicCapIcon className="h-4 w-4" />
                Coming from Stage Zero?
              </div>
              <h3 className="mt-3 font-display text-xl font-bold text-[#0A0F0D]">
                Zero-to-Legal SECP, FBR Form 181 &amp; ICAP Audit Studio
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                New startup without an NTN or company yet? Generate your FBR IRIS Form 181 Board Resolution,
                SECP eZfile `(Private) Limited` schedule, PSEB startup checklist, and ICAP Form-29 auditor pack.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link to="/fbr-launchpad" className="btn-emerald px-5 py-2 text-xs">
                  Open FBR &amp; SECP Studio
                </Link>
                <Link to="/founder/new" className="btn-outline-emerald px-4 py-2 text-xs">
                  List Incorporated Startup
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Pakistan NIC Ecosystem Pill Strip */}
        {incubators.length > 0 && (
          <div className="mt-14 rounded-2xl border border-[#DCFCE7] bg-[#F8FCF9] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                Integrated Across Pakistan&apos;s National Incubation Centers &amp; University BICs (Rs 7,500 Subsidized Onboarding)
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#052E16]">
                <LockClosedIcon className="h-3.5 w-3.5 text-[#16A34A]" />
                Ignite PSF 70% Private + 30% Equity-Free Grant Ready
              </span>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {incubators.map((inc) => (
                <span
                  key={inc.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-white px-3 py-1 text-xs font-medium text-[#111827]"
                >
                  <ShieldCheckIcon className="h-3.5 w-3.5 text-[#16A34A]" />
                  {inc.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
