import type {
  AuditTransaction,
  DealMessageItem,
  DealRoomSummary,
  EscrowVoucher,
  IncubatorInfo,
  InvestmentPosition,
  SecondaryListing,
  StartupDeal,
} from './capnest'

export interface MessageResponse {
  message: string
}

export interface StartupListResponse {
  items: StartupDeal[]
  count?: number
  incubators?: IncubatorInfo[]
}

export interface IncubatorListResponse {
  incubators: IncubatorInfo[]
}

export interface PortfolioSummaryResponse {
  total_committed_pkr: number
  escrow_protected_pkr: number
  deployed_in_ventures_pkr: number
  available_escrow_balance_pkr: number
  active_positions_count: number
  fbr_filer: boolean
  estimated_cgt_rate_percent: number
  syndicate_carry_percent: number
}

export interface InvestorPortfolioResponse {
  summary: PortfolioSummaryResponse
  investments: InvestmentPosition[]
}

export interface EscrowSummaryResponse {
  vouchers: EscrowVoucher[]
  transactions: AuditTransaction[]
  custodian_trust_bank?: string
}

export interface SecondaryListingsResponse {
  items: SecondaryListing[]
}

export interface DealRoomsResponse {
  rooms: DealRoomSummary[]
  count: number
}

export interface DealRoomDetailResponse {
  room: DealRoomSummary
  startup: Pick<StartupDeal, 'id' | 'name'> & Partial<StartupDeal>
  investor: Record<string, unknown>
  founder: Record<string, unknown>
  messages: DealMessageItem[]
  tag_along_waterfall: DealRoomSummary['tag_along_waterfall']
}

export interface DealRoomCreatedResponse extends MessageResponse {
  room: Pick<DealRoomSummary, 'id'>
}

export interface OtpPreviewResponse {
  sandbox_otp_preview?: string
}
