import { Link } from 'react-router-dom'
import { CapNestLogo } from './CapNestLogo'

export function Footer() {
  return (
    <footer className="forest-stage mt-20 border-t border-[#14532D] text-[#DCFCE7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <CapNestLogo dark />
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#BBF7D0]/85">
              CapNest Technologies (Private) Limited is Pakistan&apos;s non-custodial startup micro-investment,
              Single-Line Nominee SPV, Shark M&amp;A negotiation, and Dual-Key Milestone Escrow platform —
              connecting everyday Pakistani citizens (from <strong className="text-[#FACC15]">Rs 500</strong>) and
              strategic acquirers with graduated National Incubation Center (NIC &amp; BIC) ventures.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="rounded-full border border-[#FACC15]/40 bg-[#FACC15]/10 px-3 py-1 text-[#FACC15]">
                FROM RS 500 CITIZEN TICKET
              </span>
              <span className="rounded-full border border-[#4ADE80]/30 bg-[#14532D]/60 px-3 py-1 text-[#86EFAC]">
                SECP SEC. 2(49) &le; 50 CAP SAFE
              </span>
              <span className="rounded-full border border-[#4ADE80]/30 bg-[#14532D]/60 px-3 py-1 text-[#86EFAC]">
                SENTINEL AI + HUMAN COMMAND
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#FACC15]">
              Investor &amp; Founder Desk
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#DCFCE7]/85">
              <li>
                <Link to="/startups" className="hover:text-white transition">
                  Browse Verified Startups
                </Link>
              </li>
              <li>
                <Link to="/deals" className="hover:text-white transition">
                  Shark Buyout &amp; Direct Deal Room
                </Link>
              </li>
              <li>
                <Link to="/exchange" className="hover:text-white transition">
                  NestExchange Secondary Liquidity
                </Link>
              </li>
              <li>
                <Link to="/kyc" className="hover:text-white transition">
                  Smart CNIC OCR &amp; Live Selfie KYC
                </Link>
              </li>
              <li>
                <Link to="/fbr-launchpad" className="hover:text-white transition">
                  Zero-to-Legal FBR &amp; SECP Guide
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#FACC15]">
              Ground-Truth Fee Schedule
            </h4>
            <ul className="mt-4 space-y-2 text-xs text-[#DCFCE7]/85">
              <li className="flex justify-between">
                <span>Min Citizen Investment:</span>
                <span className="num-mono font-bold text-[#FACC15]">Rs 500</span>
              </li>
              <li className="flex justify-between">
                <span>Raast Escrow Deposit Fee:</span>
                <span className="num-mono font-bold text-[#4ADE80]">0.0%</span>
              </li>
              <li className="flex justify-between">
                <span>Annual Management Fee:</span>
                <span className="num-mono font-bold text-[#4ADE80]">0.0%</span>
              </li>
              <li className="flex justify-between">
                <span>Milestone Release Fee:</span>
                <span className="num-mono text-white">1.5%</span>
              </li>
              <li className="flex justify-between">
                <span>Profit Carry (on net gain):</span>
                <span className="num-mono text-white">2.5%</span>
              </li>
              <li className="flex justify-between">
                <span>NIC Alumni Onboarding:</span>
                <span className="num-mono text-white">Rs 7,500</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-[#14532D] pt-6 text-xs leading-relaxed text-[#86EFAC]/70">
          <p>
            <strong className="text-[#DCFCE7]">Regulatory, Custody &amp; AI Governance Disclosure:</strong> CapNest does
            not accept public deposits under Section 84 of the Companies Act 2017 or the Banking Companies Ordinance 1962.
            Funds settle directly into segregated Partner-Bank Islamic Corporate Escrow Trust sub-accounts via 1LINK / Raast.
            CapNest Sentinel AI assists with venture triage and milestone forensics, while 100% of final approval and bank
            release commands remain strictly in authorized human hands.
          </p>
          <p className="mt-2 num-mono text-[11px] text-[#86EFAC]/55">
            &copy; 2026 CapNest Technologies (Private) Limited · Islamabad, Pakistan.
          </p>
        </div>
      </div>
    </footer>
  )
}
