import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  CheckBadgeIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../../contexts/AuthContext'
import { formatCompactPKR } from '../../lib/api'
import { CapNestLogo } from './CapNestLogo'

export function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  const navLinkCls = (path: string) =>
    `relative whitespace-nowrap px-2.5 py-1.5 text-sm font-medium transition-colors ${
      isActive(path)
        ? 'text-[#15803D] font-semibold after:absolute after:bottom-0 after:left-2.5 after:right-2.5 after:h-[2.5px] after:rounded-full after:bg-[#16A34A]'
        : 'text-[#374151] hover:text-[#15803D]'
    }`

  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    navigate('/')
  }

  return (
    <header className="glass-nav sticky top-0 z-40">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6 lg:gap-8">
          <Link to="/" className="shrink-0 focus:outline-none">
            <CapNestLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link to="/startups" className={navLinkCls('/startups')}>
              Startups
            </Link>
            <Link to="/deals" className={navLinkCls('/deals')}>
              Shark &amp; M&amp;A Desk
            </Link>
            <Link to="/exchange" className={navLinkCls('/exchange')}>
              NestExchange
            </Link>
            <Link to="/fbr-launchpad" className={navLinkCls('/fbr-launchpad')}>
              FBR &amp; SECP Guide
            </Link>
            {user && (
              <Link to="/dashboard" className={navLinkCls('/dashboard')}>
                {user.role === 'admin'
                  ? 'Compliance Console'
                  : user.role === 'incubator'
                  ? 'NIC Cohort Desk'
                  : user.role === 'founder'
                  ? 'Founder Studio'
                  : 'My Portfolio'}
              </Link>
            )}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <>
              {(user.role === 'investor' || user.role === 'founder') && (
                <Link
                  to="/escrow"
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-1.5 text-xs font-semibold text-[#15803D] transition hover:bg-[#DCFCE7]"
                >
                  <span>Escrow:</span>
                  <span className="num-mono font-bold text-[#052E16]">
                    {formatCompactPKR(user.escrow_balance || 0)}
                  </span>
                </Link>
              )}

              <Link
                to="/kyc"
                className={`whitespace-nowrap inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                  user.kyc_status === 'approved'
                    ? 'border-[#86EFAC] bg-[#DCFCE7]/70 text-[#166534]'
                    : 'border-[#FDE047] bg-[#FEF9C3] text-[#854D0E]'
                }`}
              >
                {user.kyc_status === 'approved' ? (
                  <>
                    <CheckBadgeIcon className="h-3.5 w-3.5" />
                    KYC Verified
                  </>
                ) : (
                  <>
                    <ExclamationTriangleIcon className="h-3.5 w-3.5" />
                    Verify CNIC &amp; Selfie
                  </>
                )}
              </Link>

              <Link
                to="/profile"
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:border-[#16A34A]"
              >
                <span className="max-w-[115px] truncate font-semibold">{user.full_name}</span>
                <span className="rounded-full bg-[#052E16] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FACC15]">
                  {user.role}
                </span>
              </Link>

              <button
                onClick={handleLogout}
                title="Sign out"
                className="rounded-full p-2 text-[#4B5563] hover:bg-[#F0FDF4] hover:text-[#15803D]"
              >
                <ArrowRightOnRectangleIcon className="h-5 w-5" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="whitespace-nowrap rounded-full border border-[#D1FAE5] bg-white/90 px-4 py-2 text-sm font-semibold text-[#111827] transition hover:border-[#16A34A] hover:text-[#15803D]"
              >
                Login
              </Link>
              <Link to="/register" className="btn-emerald whitespace-nowrap px-5 py-2 text-sm">
                <SparklesIcon className="h-4 w-4 text-[#FDE047]" />
                Start from Rs 500
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-xl p-2 text-[#111827] hover:bg-[#DCFCE7]/50 md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#DCFCE7] bg-white px-4 py-4 shadow-xl md:hidden">
          <div className="flex flex-col gap-1.5">
            <Link to="/startups" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F0FDF4]">
              Browse Startups (From Rs 500)
            </Link>
            <Link to="/deals" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F0FDF4]">
              Shark &amp; Strategic M&amp;A Desk
            </Link>
            <Link to="/exchange" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F0FDF4]">
              NestExchange Secondary Market
            </Link>
            <Link to="/fbr-launchpad" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F0FDF4]">
              FBR &amp; SECP Zero-to-Legal Guide
            </Link>
            {user ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#15803D] hover:bg-[#F0FDF4]">
                  Dashboard ({user.role})
                </Link>
                <Link to="/kyc" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F0FDF4]">
                  CNIC OCR &amp; Live Selfie KYC ({user.kyc_status})
                </Link>
                <Link to="/escrow" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F0FDF4]">
                  Raast Escrow ({formatCompactPKR(user.escrow_balance || 0)})
                </Link>
                <button
                  onClick={handleLogout}
                  className="mt-2 w-full rounded-full border border-red-200 bg-red-50 py-2 text-center text-sm font-semibold text-red-700"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-full border border-[#D1D5DB] py-2 text-center text-sm font-semibold">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-emerald py-2 text-center text-sm">
                  Start Investing
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
