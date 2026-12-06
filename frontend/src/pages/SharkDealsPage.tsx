import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  BoltIcon,
  CheckBadgeIcon,
  LockClosedIcon,
  PaperAirplaneIcon,
  PlusCircleIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import api, {
  extractErrorMessage,
  formatCompactPKR,
  formatPKR,
  type ApiResponse,
} from '../lib/api'
import type { DealMessageItem, DealRoomSummary, StartupDeal } from '../types/capnest'
import type {
  DealRoomCreatedResponse,
  DealRoomDetailResponse,
  DealRoomDecisionRequestPayload,
  DealRoomMessageRequestPayload,
  DealRoomsResponse,
  MessageResponse,
  OpenDealRoomRequestPayload,
  StartupListResponse,
} from '../types/api'

export function SharkDealsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [rooms, setRooms] = useState<DealRoomSummary[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('room'))
  const [detail, setDetail] = useState<{
    room: DealRoomSummary
    startup: Pick<StartupDeal, 'id' | 'name'> & Partial<StartupDeal>
    messages: DealMessageItem[]
    tag_along_waterfall: DealRoomSummary['tag_along_waterfall']
  } | null>(null)
  const [startups, setStartups] = useState<StartupDeal[]>([])
  const [loading, setLoading] = useState(true)

  // Message / Counter-Offer Composer
  const [msgMode, setMsgMode] = useState<DealRoomMessageRequestPayload['message_type']>('MESSAGE')
  const [msgBody, setMsgBody] = useState('')
  const [offerPKR, setOfferPKR] = useState<number>(95000000)
  const [offerEq, setOfferEq] = useState<number>(100)
  const [sending, setSending] = useState(false)

  // New Deal Room Modal
  const [newOpen, setNewOpen] = useState(false)
  const [newStartupId, setNewStartupId] = useState('')
  const [newIntent, setNewIntent] = useState<OpenDealRoomRequestPayload['intent_type']>(
    'FULL_ACQUISITION'
  )
  const [newSubject, setNewSubject] = useState('100% Strategic Acquisition & Scale-Up Proposal')
  const [newOffer, setNewOffer] = useState<number>(95000000)
  const [newEq, setNewEq] = useState<number>(100)
  const [newMsg, setNewMsg] = useState('')

  const loadRooms = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    try {
      const res = await api.get<DealRoomsResponse>('/deals/rooms')
      const list: DealRoomSummary[] = res.data.rooms || []
      setRooms(list)
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].id)
      }
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [user, selectedId])

  useEffect(() => {
    api.get<StartupListResponse>('/startups').then((r) => {
      const items: StartupDeal[] = r.data.items || []
      setStartups(items)
      if (items[0]) setNewStartupId(items[0].id)
    })
    loadRooms()
  }, [loadRooms])

  useEffect(() => {
    if (!selectedId || !user) return
    api
      .get<DealRoomDetailResponse>(`/deals/rooms/${selectedId}`)
      .then((res) => {
        setDetail(res.data)
        if (res.data.room?.proposed_amount_pkr) setOfferPKR(res.data.room.proposed_amount_pkr)
        if (res.data.room?.proposed_equity_pct) setOfferEq(res.data.room.proposed_equity_pct)
      })
      .catch(() => {})
  }, [selectedId, user])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedId || !msgBody.trim()) return
    setSending(true)
    try {
      await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        DealRoomMessageRequestPayload
      >(`/deals/rooms/${selectedId}/messages`, {
        message_type: msgMode,
        body: msgBody.trim(),
        offer_amount_pkr: msgMode === 'MESSAGE' ? undefined : offerPKR,
        offer_equity_pct: msgMode === 'MESSAGE' ? undefined : offerEq,
      })
      setMsgBody('')
      toast.success(msgMode === 'MESSAGE' ? 'Message sent' : 'Structured Term Sheet transmitted')
      const refreshed = await api.get<DealRoomDetailResponse>(`/deals/rooms/${selectedId}`)
      setDetail(refreshed.data)
      await loadRooms()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  const handleDecision = async (decision: 'ACCEPTED_IN_ESCROW' | 'DECLINED') => {
    if (!selectedId) return
    try {
      const res = await api.post<
        MessageResponse,
        ApiResponse<MessageResponse>,
        DealRoomDecisionRequestPayload
      >(`/deals/rooms/${selectedId}/decision`, { decision })
      toast.success(res.data.message)
      const refreshed = await api.get<DealRoomDetailResponse>(`/deals/rooms/${selectedId}`)
      setDetail(refreshed.data)
      await loadRooms()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await api.post<
        DealRoomCreatedResponse,
        ApiResponse<DealRoomCreatedResponse>,
        OpenDealRoomRequestPayload
      >('/deals/rooms', {
        startup_id: newStartupId,
        intent_type: newIntent,
        subject: newSubject,
        opening_message: newMsg,
        proposed_amount_pkr: newOffer,
        proposed_equity_pct: newEq,
        accept_mutual_nda: true,
      })
      toast.success(res.data.message)
      setNewOpen(false)
      await loadRooms()
      setSelectedId(res.data.room.id)
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Banner */}
      <div className="forest-stage rounded-3xl p-8 text-white shadow-xl">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
              <BoltIcon className="h-4 w-4" />
              NIC Graduate Strategic Buyouts · Lead Syndicates · Mutual-NDA Messaging
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-5xl">
              Shark Acquisition &amp; Direct Founder Deal Desk
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#DCFCE7]/90">
              When breakout startups graduate from Pakistan&apos;s top incubation centers (NIC Islamabad, Lahore,
              Karachi, Sialkot, NSTP), strategic &ldquo;Sharks&rdquo; and corporate acquirers can negotiate 100%
              buyouts or anchor stakes directly with founders — while automatic{' '}
              <strong className="text-[#FACC15]">Tag-Along Escrow Waterfalls</strong> guarantee every Rs 500+
              micro-investor gets paid their full buyout multiple simultaneously.
            </p>
          </div>

          {user ? (
            <button onClick={() => setNewOpen(true)} className="btn-gold shrink-0 px-6 py-3 text-sm">
              <PlusCircleIcon className="h-5 w-5" />
              Open New Shark Deal Room
            </button>
          ) : (
            <button onClick={() => navigate('/login')} className="btn-gold shrink-0 px-6 py-3 text-sm">
              Sign In to Enter Shark Desk &rarr;
            </button>
          )}
        </div>
      </div>

      {/* Guest Preview Showcase of NIC Acquisition Opportunities */}
      {!user ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {startups.slice(0, 3).map((s) => (
            <div key={s.id} className="venture-card p-6">
              <span className="rounded-full bg-[#FEF08A] px-3 py-1 text-xs font-bold text-[#713F12]">
                {s.incubator_name} Graduate
              </span>
              <h3 className="mt-3 font-display text-xl font-bold text-[#0A0F0D]">{s.name}</h3>
              <p className="mt-1 text-xs text-[#4B5563]">{s.tagline}</p>
              <div className="mt-4 rounded-xl bg-[#F0FDF4] p-3 text-xs">
                <p className="text-[#15803D]">Indicative 100% Buyout Valuation:</p>
                <p className="num-mono text-lg font-bold text-[#052E16]">
                  {formatCompactPKR(s.acquisition_ask_pkr || 96000000)}
                </p>
              </div>
              <Link to="/login" className="btn-emerald mt-4 w-full py-2.5 text-xs">
                Sign In (1-Click Demo) to View Live Term Sheets
              </Link>
            </div>
          ))}
        </div>
      ) : loading ? (
        <div className="mt-10 text-center text-sm text-[#4B5563]">Loading encrypted Mutual-NDA Deal Rooms...</div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Deal Rooms List */}
          <div className="space-y-3 lg:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
              Active Mutual-NDA Deal Rooms ({rooms.length})
            </h3>
            {rooms.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-xs text-[#4B5563]">
                No direct deal threads yet. Click <strong>Open New Shark Deal Room</strong> above to initiate a
                buyout or partnership conversation with any startup founder.
              </div>
            ) : (
              rooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selectedId === r.id
                      ? 'border-[#16A34A] bg-[#F0FDF4] shadow-sm'
                      : 'border-[#E5E7EB] bg-white hover:border-[#86EFAC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#052E16] px-2.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                      {r.intent_type.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] font-bold uppercase text-[#15803D]">{r.status}</span>
                  </div>
                  <h4 className="mt-2 font-display text-lg font-bold text-[#0A0F0D]">
                    {r.startup?.name || 'Startup Venture'}
                  </h4>
                  <p className="line-clamp-1 text-xs text-[#4B5563]">{r.subject}</p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-[#DCFCE7] pt-2 text-[11px]">
                    <span className="num-mono font-bold text-[#052E16]">
                      Offer: {formatCompactPKR(r.proposed_amount_pkr)} ({r.proposed_equity_pct}%)
                    </span>
                    <span className="text-[#6B7280]">{r.message_count} msgs</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Right: Encrypted Deal Messenger + Tag-Along Waterfall + Term Sheet Controls */}
          <div className="lg:col-span-8">
            {detail ? (
              <div className="rounded-3xl border border-[#DCFCE7] bg-white p-6 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#15803D]">
                      <LockClosedIcon className="h-4 w-4" />
                      <span className="num-mono">Mutual NDA {detail.room.nda_hash.slice(0, 22)}...</span>
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-bold text-[#0A0F0D]">
                      {detail.startup.name} — {detail.room.subject}
                    </h2>
                  </div>

                  {detail.room.status !== 'ACCEPTED_IN_ESCROW' && detail.room.status !== 'DECLINED' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecision('ACCEPTED_IN_ESCROW')}
                        className="btn-emerald px-4 py-2 text-xs"
                      >
                        <CheckBadgeIcon className="h-4 w-4" />
                        Accept into M&amp;A Escrow
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision('DECLINED')}
                        className="rounded-full border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>

                {/* SPV Micro-Investor Tag-Along Protection Waterfall */}
                {detail.tag_along_waterfall && (
                  <div className="mt-4 rounded-2xl bg-[#052E16] p-4 text-xs text-white">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#FACC15]">
                        <ShieldCheckIcon className="h-4 w-4" />
                        CapNest SPV Micro-Investor Tag-Along Waterfall (Automatic Protection)
                      </span>
                      <span className="num-mono font-bold text-[#4ADE80]">
                        {detail.tag_along_waterfall.spv_tag_along_gross_multiple}x Exit Multiple
                      </span>
                    </div>
                    <p className="mt-1 text-[#DCFCE7]/90">
                      At the current proposed valuation of{' '}
                      <strong className="num-mono text-white">
                        {formatPKR(detail.tag_along_waterfall.implied_100pct_valuation_pkr)}
                      </strong>
                      , every citizen who invested <strong className="text-[#FACC15]">Rs 1,000</strong> receives{' '}
                      <strong className="num-mono text-[#FACC15]">
                        {formatPKR(detail.tag_along_waterfall.per_rs_1000_micro_investor_payout_pkr)}
                      </strong>{' '}
                      automatically via {detail.tag_along_waterfall.settlement_rail}.
                    </p>
                  </div>
                )}

                {/* Messages Thread */}
                <div className="mt-5 max-h-[360px] space-y-3 overflow-y-auto pr-1">
                  {detail.messages.map((m) => {
                    const isMine = m.sender_id === user.id
                    return (
                      <div
                        key={m.id}
                        className={`rounded-2xl border p-4 text-sm ${
                          m.message_type === 'ESCROW_LOI'
                            ? 'border-[#16A34A] bg-[#DCFCE7]/60'
                            : isMine
                            ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                            : 'border-[#E5E7EB] bg-[#FAFCFA]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#0A0F0D]">{m.sender_name}</span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#15803D] border border-[#DCFCE7]">
                            {m.message_type.replace('_', ' ')}
                          </span>
                        </div>
                        {m.offer_amount_pkr ? (
                          <div className="mt-2 inline-block rounded-lg bg-[#052E16] px-3 py-1 num-mono text-xs font-bold text-[#FACC15]">
                            Structured Offer: {formatPKR(m.offer_amount_pkr)} for {m.offer_equity_pct}% Equity
                          </div>
                        ) : null}
                        <p className="mt-2 leading-relaxed text-[#1F2937]">{m.body}</p>
                      </div>
                    )
                  })}
                </div>

                {/* Composer */}
                <form onSubmit={handleSendMessage} className="mt-5 border-t border-[#E5E7EB] pt-4 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { k: 'MESSAGE', l: 'Direct Message' },
                      { k: 'FORMAL_OFFER', l: 'Issue Formal Buyout / Anchor Offer' },
                      { k: 'COUNTER_OFFER', l: 'Submit Counter-Offer' },
                    ].map((opt) => (
                      <button
                        key={opt.k}
                        type="button"
                        onClick={() => setMsgMode(opt.k as typeof msgMode)}
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          msgMode === opt.k
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-[#F3F4F6] text-[#374151]'
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>

                  {msgMode !== 'MESSAGE' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#374151]">Offer Amount (PKR)</label>
                        <input
                          type="number"
                          value={offerPKR}
                          onChange={(e) => setOfferPKR(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 num-mono text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#374151]">Equity Stake (%)</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={offerEq}
                          onChange={(e) => setOfferEq(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 num-mono text-sm font-bold"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={msgBody}
                      onChange={(e) => setMsgBody(e.target.value)}
                      placeholder="Write diligence message, payout tranche terms, or acquisition conditions..."
                      className="flex-1 rounded-xl border border-[#D1D5DB] px-4 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
                    />
                    <button type="submit" disabled={sending} className="btn-emerald px-5 py-2.5 text-xs">
                      <PaperAirplaneIcon className="h-4 w-4" />
                      Send
                    </button>
                  </div>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* New Shark Deal Room Modal */}
      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-7 shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-[#0A0F0D]">
              Initiate Shark Buyout / Direct Founder Thread
            </h3>
            <form onSubmit={handleCreateRoom} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold">Select Verified Startup</label>
                <select
                  value={newStartupId}
                  onChange={(e) => setNewStartupId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 text-sm"
                >
                  {startups.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.incubator_name} · Ask {formatCompactPKR(s.acquisition_ask_pkr || 95000000)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold">Deal Type</label>
                  <select
                    value={newIntent}
                    onChange={(e) => {
                      const val = e.target.value as OpenDealRoomRequestPayload['intent_type']
                      setNewIntent(val)
                      if (val === 'FULL_ACQUISITION') setNewEq(100)
                      else if (val === 'MAJORITY_BUYOUT') setNewEq(51)
                      else if (val === 'ANCHOR_LEAD_SYNDICATE') setNewEq(20)
                      else setNewEq(0)
                    }}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 text-sm"
                  >
                    <option value="FULL_ACQUISITION">100% Full Buyout</option>
                    <option value="MAJORITY_BUYOUT">Majority Stake (51%+)</option>
                    <option value="ANCHOR_LEAD_SYNDICATE">Lead Anchor Ticket</option>
                    <option value="STRATEGIC_PILOT">Commercial Partnership</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold">Proposed Offer (PKR)</label>
                  <input
                    type="number"
                    value={newOffer}
                    onChange={(e) => setNewOffer(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 num-mono text-sm font-bold"
                  />
                </div>
              </div>
              <input
                type="text"
                required
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Subject"
                className="w-full rounded-xl border border-[#D1D5DB] px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                required
                value={newMsg}
                onChange={(e) => setNewMsg(e.target.value)}
                placeholder="Opening message & acquisition structure..."
                className="w-full rounded-xl border border-[#D1D5DB] p-3 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewOpen(false)}
                  className="rounded-full border border-[#D1D5DB] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-emerald px-5 py-2 text-xs">
                  Sign Mutual NDA &amp; Open Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
