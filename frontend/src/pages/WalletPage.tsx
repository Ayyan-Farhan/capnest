import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  BuildingLibraryIcon,
  CheckCircleIcon,
  ClockIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import { api, extractApiError, formatPKR, type ApiResponse } from '../lib/api'
import {
  DEFAULT_INVESTMENT_PKR,
  INVESTMENT_TICKET_PRESETS_PKR,
  MIN_INVESTMENT_PKR,
  PKR_AMOUNT_STEP_PKR,
} from '../lib/constants'
import type { AuditTransaction, EscrowVoucher } from '../types/capnest'
import type {
  EscrowSummaryResponse,
  GenerateVoucherRequestPayload,
  MessageResponse,
  SettleVoucherRequestPayload,
} from '../types/api'

export const WalletPage: React.FC = () => {
  const { user, refreshUser } = useAuth()

  const [vouchers, setVouchers] = useState<EscrowVoucher[]>([])
  const [transactions, setTransactions] = useState<AuditTransaction[]>([])
  const [custodianBank, setCustodianBank] = useState(
    'Meezan Bank Limited — Islamic Corporate Escrow Trust'
  )
  const [loading, setLoading] = useState(true)

  // Frictionless Micro-Ticket Escrow Voucher Form (starts at Rs 500!)
  const [depositAmount, setDepositAmount] = useState<number>(DEFAULT_INVESTMENT_PKR)
  const [instantSandboxSettle, setInstantSandboxSettle] = useState<boolean>(true)
  const [stanInputMap, setStanInputMap] = useState<Record<string, string>>({})
  const [generating, setGenerating] = useState(false)

  const loadEscrow = useCallback(async () => {
    try {
      const res = await api.get<EscrowSummaryResponse>('/escrow/summary')
      setVouchers(res.data.vouchers || [])
      setTransactions(res.data.transactions || [])
      if (res.data.custodian_trust_bank) setCustodianBank(res.data.custodian_trust_bank)
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadEscrow()
  }, [loadEscrow])

  const handleGenerateVoucher = async (e: React.FormEvent) => {
    e.preventDefault()
    setGenerating(true)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        GenerateVoucherRequestPayload
      >('/escrow/vouchers', {
        amount_pkr: depositAmount,
        auto_settle_sandbox: instantSandboxSettle,
      })
      toast.success(res.data.message)
      await Promise.all([loadEscrow(), refreshUser()])
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setGenerating(false)
    }
  }

  const handleSettlePendingVoucher = async (voucherId: string) => {
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        SettleVoucherRequestPayload
      >(`/escrow/vouchers/${voucherId}/settle`, {
        raast_stan: stanInputMap[voucherId] || undefined,
      })
      toast.success(res.data.message)
      await Promise.all([loadEscrow(), refreshUser()])
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Non-Custodial Deep Forest Banner */}
      <div className="forest-stage grid grid-cols-1 items-center gap-6 rounded-3xl p-7 text-white shadow-xl lg:grid-cols-12 sm:p-9">
        <div className="space-y-2 lg:col-span-7">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
            <BuildingLibraryIcon className="h-4 w-4" />
            Non-Custodial Partner-Bank Raast / 1bill Escrow · 0% Deposit Fee
          </div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Segregated Escrow Trust Sub-Ledger
          </h1>
          <p className="text-xs leading-relaxed text-[#DCFCE7]/90 sm:text-sm">
            CapNest never holds public deposits on its corporate balance sheet. Funds settle directly from your
            title-matched IBAN (<span className="num-mono">{user?.iban || 'Unlinked'}</span>) into{' '}
            <strong className="text-[#FACC15]">{custodianBank}</strong> starting from <strong>Rs 500</strong>.
          </p>
        </div>

        <div className="forest-glass-card space-y-2 rounded-2xl p-6 lg:col-span-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#86EFAC]">
            {user?.role === 'founder'
              ? 'Disbursed Corporate Tranche Ledger'
              : 'Available Unallocated Escrow Balance'}
          </div>
          <div className="num-mono text-3xl font-bold text-[#FACC15] sm:text-4xl">
            {formatPKR(user?.escrow_balance || 0)}
          </div>
          <div className="flex items-center justify-between pt-1 text-xs text-[#DCFCE7]">
            <span>Bank: {user?.bank_name || 'Complete KYC to Link IBAN'}</span>
            {user?.kyc_status !== 'approved' && (
              <Link to="/kyc" className="font-bold text-[#FACC15] underline">
                Verify CNIC OCR &amp; Live Selfie &rarr;
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Raast / 1bill Escrow Voucher Generator (Starts at Rs 500!) */}
        <div className="space-y-5 rounded-3xl border border-[#DCFCE7] bg-white p-6 shadow-sm sm:p-7 lg:col-span-5">
          <div>
            <span className="rounded-full bg-[#FEF08A] px-2.5 py-0.5 text-xs font-bold text-[#713F12]">
              Starts at Rs 500 · 0% Fee
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#0A0F0D]">
              Fund via Raast / 1bill Voucher
            </h2>
            <p className="mt-1 text-xs text-[#4B5563]">
              Works with Meezan, HBL, UBL, Alfalah, SadaPay, NayaPay, JazzCash &amp; EasyPaisa IBANs.
            </p>
          </div>

          <form onSubmit={handleGenerateVoucher} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#111827]">
                Escrow Amount (PKR — Min Rs 500)
              </label>
              <input
                type="number"
                min={MIN_INVESTMENT_PKR}
                step={PKR_AMOUNT_STEP_PKR}
                required
                value={depositAmount}
                onChange={(e) => setDepositAmount(Number(e.target.value))}
                className="w-full rounded-xl border-2 border-[#BBF7D0] bg-[#FAFCFA] px-4 py-3 num-mono text-xl font-bold text-[#0A0F0D] focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {INVESTMENT_TICKET_PRESETS_PKR.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDepositAmount(preset)}
                    className={`rounded-full px-3 py-1 num-mono text-xs font-bold transition ${
                      depositAmount === preset
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    {formatPKR(preset, { maximumFractionDigits: 3 })}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#14532D]">
              <input
                type="checkbox"
                checked={instantSandboxSettle}
                onChange={(e) => setInstantSandboxSettle(e.target.checked)}
                className="mt-0.5 accent-[#16A34A]"
              />
              <span>
                <strong>Instant 1LINK STAN Settlement (Sandbox):</strong> Reconcile Raast voucher immediately so
                you can invest right away (uncheck to test two-step manual STAN entry).
              </span>
            </label>

            <button type="submit" disabled={generating} className="btn-emerald w-full py-3.5 text-sm">
              <ShieldCheckIcon className="h-5 w-5" />
              {generating
                ? 'Issuing 20-Digit 1bill Voucher...'
                : `Fund ${formatPKR(depositAmount)} into Meezan Escrow`}
            </button>
          </form>
        </div>

        {/* Right: Active Vouchers + Immutable Audit Ledger */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl border border-[#DCFCE7] bg-white p-6 shadow-sm">
            <h3 className="font-display text-xl font-bold text-[#0A0F0D]">
              1bill / Raast Escrow Vouchers ({vouchers.length})
            </h3>
            {loading ? (
              <p className="mt-3 text-xs text-[#6B7280]">Loading escrow vouchers...</p>
            ) : vouchers.length === 0 ? (
              <p className="mt-3 text-xs text-[#6B7280]">No Raast vouchers generated yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {vouchers.slice(0, 6).map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAFCFA] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="text-xs">
                      <div className="flex items-center gap-2">
                        <span className="num-mono text-sm font-bold text-[#0A0F0D]">
                          {formatPKR(v.amount_pkr)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            v.status === 'settled'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEF08A] text-[#854D0E]'
                          }`}
                        >
                          {v.status === 'settled' ? (
                            <CheckCircleIcon className="h-3.5 w-3.5" />
                          ) : (
                            <ClockIcon className="h-3.5 w-3.5" />
                          )}
                          {v.status}
                        </span>
                      </div>
                      <p className="mt-1 num-mono text-[11px] text-[#4B5563]">
                        1bill ID: {v.voucher_code} {v.raast_stan ? `· STAN ${v.raast_stan}` : ''}
                      </p>
                    </div>

                    {v.status !== 'settled' && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="STAN #"
                          value={stanInputMap[v.id] || ''}
                          onChange={(e) => setStanInputMap((p) => ({ ...p, [v.id]: e.target.value }))}
                          className="w-28 rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 num-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSettlePendingVoucher(v.id)}
                          className="btn-emerald px-3.5 py-1.5 text-xs"
                        >
                          Confirm STAN
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#DCFCE7] bg-white p-6 shadow-sm">
            <h3 className="font-display text-xl font-bold text-[#0A0F0D]">
              Immutable Escrow Sub-Ledger Audit Trail
            </h3>
            <div className="mt-4 space-y-2.5">
              {transactions.slice(0, 8).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#F1F5F2] bg-[#FAFCFA] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#0A0F0D]">
                      {tx.reference || tx.description || tx.type}
                    </p>
                    <p className="num-mono text-[11px] text-[#6B7280]">
                      {tx.audit_hash?.slice(0, 26) || tx.reference_code}
                    </p>
                  </div>
                  <span
                    className={`num-mono shrink-0 font-bold ${
                      tx.direction === 'credit' ? 'text-[#16A34A]' : 'text-[#0A0F0D]'
                    }`}
                  >
                    {tx.direction === 'credit' ? '+' : '-'}
                    {formatPKR(tx.amount_pkr)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
