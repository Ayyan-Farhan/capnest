import React, { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowsRightLeftIcon,
  CheckBadgeIcon,
  PlusCircleIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import { api, extractApiError, formatPKR, type ApiResponse } from '../lib/api'
import { PKR_AMOUNT_STEP_PKR } from '../lib/constants'
import type { InvestmentPosition, SecondaryListing } from '../types/capnest'
import type {
  CreateSecondaryListingRequestPayload,
  InvestorPortfolioResponse,
  MessageResponse,
  SecondaryListingsResponse,
} from '../types/api'

export const SecondaryMarketPage: React.FC = () => {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [listings, setListings] = useState<SecondaryListing[]>([])
  const [myPositions, setMyPositions] = useState<InvestmentPosition[]>([])
  const [loading, setLoading] = useState(true)
  const [buyingId, setBuyingId] = useState<string | null>(null)

  // List Unit Modal State
  const [listModalOpen, setListModalOpen] = useState(false)
  const [selectedInvId, setSelectedInvId] = useState('')
  const [askingPrice, setAskingPrice] = useState<number>(50000)
  const [submittingList, setSubmittingList] = useState(false)

  const fetchBoard = useCallback(async () => {
    try {
      const res = await api.get<SecondaryListingsResponse>('/secondary/listings')
      setListings(res.data.items || [])
      if (user?.role === 'investor') {
        const portRes = await api.get<InvestorPortfolioResponse>('/investments/portfolio')
        const eligible = (portRes.data.investments || []).filter(
          (i) =>
            i.allocation_type === 'spv_nominee' &&
            i.status !== 'refunded' &&
            i.status !== 'transferred_secondary'
        )
        setMyPositions(eligible)
        if (eligible.length > 0 && !selectedInvId) {
          setSelectedInvId(eligible[0].id)
          setAskingPrice(eligible[0].amount_pkr)
        }
      }
    } catch {
      // ignore unauth portfolio
    } finally {
      setLoading(false)
    }
  }, [user, selectedInvId])

  useEffect(() => {
    fetchBoard()
  }, [fetchBoard])

  const handleBuyUnit = async (listing: SecondaryListing) => {
    if (!user) {
      navigate('/login', { state: { from: '/exchange' } })
      return
    }
    if (user.kyc_status !== 'approved') {
      toast.error('Complete NADRA CNIC & IBAN KYC before acquiring secondary SPV units')
      navigate('/kyc')
      return
    }
    setBuyingId(listing.id)
    try {
      const res = await api.post<MessageResponse>(`/secondary/listings/${listing.id}/buy`)
      toast.success(res.data.message)
      await Promise.all([fetchBoard(), refreshUser()])
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setBuyingId(null)
    }
  }

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedInvId) return
    setSubmittingList(true)
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        CreateSecondaryListingRequestPayload
      >('/secondary/listings', {
        investment_id: selectedInvId,
        asking_price_pkr: askingPrice,
      })
      toast.success(res.data.message)
      setListModalOpen(false)
      await fetchBoard()
    } catch (err) {
      toast.error(extractApiError(err))
    } finally {
      setSubmittingList(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="surface-obsidian p-7 sm:p-9 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-amber-300">
            <ArrowsRightLeftIcon className="h-4 w-4" />
            NestExchange · Beneficial SPV Secondary Liquidity
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-white">
            Exit or Acquire SPV Syndicate Units Before Series-A
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Because citizen backers hold beneficial units inside a deal-specific Nominee SPV,
            secondary unit transfers settle atomically via Partner-Bank Escrow with{' '}
            <strong className="text-white">zero SECP Form-3A refiling friction</strong> on the
            startup&apos;s cap table (1.0% flat transfer orchestration fee).
          </p>
        </div>

        {user?.role === 'investor' && (
          <button onClick={() => setListModalOpen(true)} className="btn-copper">
            <PlusCircleIcon className="h-5 w-5" />
            List My SPV Unit for Sale
          </button>
        )}
      </div>

      {/* Listings Table / Cards */}
      {loading ? (
        <div className="surface-card p-12 text-center text-sm text-[#647084]">
          Loading NestExchange order book...
        </div>
      ) : listings.length === 0 ? (
        <div className="surface-card p-12 text-center space-y-3">
          <h3 className="font-serif text-2xl text-[#0B1220]">No Open Secondary Offers</h3>
          <p className="text-sm text-[#647084]">
            All listed beneficial SPV units have been matched. Investors can list active SPV units
            from their portfolio at any time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {listings.map((item) => (
            <div key={item.id} className="surface-card p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[#F3EFE6] px-2.5 py-0.5 text-xs font-semibold text-[#0B1220]">
                    {item.startup?.sector || 'Venture'} · {item.startup?.city || 'Pakistan'}
                  </span>
                  {item.startup?.shariah_certified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F3D3E]">
                      <CheckBadgeIcon className="h-4 w-4" />
                      Shariah Certified
                    </span>
                  )}
                </div>

                <Link
                  to={`/startups/${item.startup_id}`}
                  className="block font-serif text-2xl text-[#0B1220] hover:text-[#B45309]"
                >
                  {item.startup?.name || 'Vetted Venture'}
                </Link>
                <p className="text-xs text-[#647084]">
                  Seller: <strong className="text-[#0B1220]">{item.seller_name}</strong> · Vehicle:{' '}
                  <span className="font-mono">{item.startup?.spv_vehicle_code}</span>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-lg bg-[#FAF8F4] border border-[#EAE5DA] p-3.5 text-xs font-mono">
                <div>
                  <div className="font-sans text-[#647084]">Original Face</div>
                  <div className="font-semibold text-[#0B1220] mt-0.5">
                    {formatPKR(item.original_amount_pkr)}
                  </div>
                </div>
                <div>
                  <div className="font-sans text-[#647084]">Beneficial Share</div>
                  <div className="font-semibold text-[#0B1220] mt-0.5">
                    {item.equity_percent.toFixed(4)}%
                  </div>
                </div>
                <div>
                  <div className="font-sans text-[#647084]">Asking Price</div>
                  <div className="font-bold text-[#B45309] mt-0.5">
                    {formatPKR(item.asking_price_pkr)}{' '}
                    <span className="text-[10px]">
                      ({item.premium_discount_percent >= 0 ? '+' : ''}
                      {item.premium_discount_percent}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#ECE8DF]">
                <span className="inline-flex items-center gap-1 text-[11px] text-[#647084]">
                  <ShieldCheckIcon className="h-4 w-4 text-[#0F3D3E]" />
                  Atomic Escrow Settlement · 1.0% Seller Fee
                </span>

                <button
                  type="button"
                  disabled={buyingId === item.id || user?.id === item.seller_id}
                  onClick={() => handleBuyUnit(item)}
                  className="btn-obsidian py-2 px-4 text-xs"
                >
                  {user?.id === item.seller_id
                    ? 'Your Listing'
                    : buyingId === item.id
                    ? 'Settling Swap...'
                    : `Acquire for ${formatPKR(item.asking_price_pkr)}`}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List SPV Unit Modal */}
      {listModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md surface-card p-6 space-y-5">
            <h3 className="font-serif text-2xl text-[#0B1220]">
              List Beneficial SPV Unit on NestExchange
            </h3>
            {myPositions.length === 0 ? (
              <p className="text-xs text-[#647084]">
                You do not currently hold any active Nominee SPV units available to list.
              </p>
            ) : (
              <form onSubmit={handleCreateListing} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Select SPV Position
                  </label>
                  <select
                    value={selectedInvId}
                    onChange={(e) => {
                      setSelectedInvId(e.target.value)
                      const found = myPositions.find((p) => p.id === e.target.value)
                      if (found) setAskingPrice(found.amount_pkr)
                    }}
                    className="input-capnest text-xs"
                  >
                    {myPositions.map((pos) => (
                      <option key={pos.id} value={pos.id}>
                        {pos.startup?.name} — {formatPKR(pos.amount_pkr)} ({pos.certificate_no})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Asking Price (PKR)
                  </label>
                  <input
                    type="number"
                    min={5000}
                    step={PKR_AMOUNT_STEP_PKR}
                    required
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(Number(e.target.value))}
                    className="input-capnest font-mono"
                  />
                  <p className="mt-1 text-[11px] text-[#647084]">
                    1.0% transfer orchestration fee is deducted only when a verified buyer settles.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setListModalOpen(false)}
                    className="btn-ivory text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingList} className="btn-copper text-xs">
                    {submittingList ? 'Publishing...' : 'Publish Listing'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
