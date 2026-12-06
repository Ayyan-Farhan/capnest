import type {
  AuditTransaction,
  DealMessageItem,
  DealIntent,
  DealRoomComposerMessageType,
  DealRoomSummary,
  EscrowVoucher,
  IncubatorInfo,
  InvestmentPosition,
  SecondaryListing,
  StartupDeal,
} from './capnest'

export type SelfRegisterRole = 'investor' | 'founder' | 'incubator'

export interface LoginRequestPayload {
  email: string
  password: string
}

export interface RegisterRequestPayload extends LoginRequestPayload {
  full_name: string
  phone?: string
  city?: string
  role: SelfRegisterRole
  organization_name?: string
}

export interface VerifyEmailRequestPayload {
  email: string
  otp_code: string
}

export interface ResendOtpRequestPayload {
  email: string
  purpose?: string
}

export interface ResetPasswordRequestPayload {
  email: string
  otp_code: string
  new_password: string
}

export interface UpdateProfileRequestPayload {
  full_name?: string
  phone?: string
  city?: string
  organization_name?: string
  annual_income_pkr?: number
  fbr_filer?: boolean
  iban?: string
}

export interface ChangePasswordRequestPayload {
  current_password: string
  new_password: string
}

export interface KycOcrAnalyzeRequestPayload {
  ocr_raw_text: string
  typed_cnic: string
  typed_name: string
  has_front_image: boolean
  has_back_image: boolean
  has_live_selfie: boolean
  has_fbr_doc: boolean
}

export interface KycSubmitRequestPayload {
  cnic: string
  iban: string
  account_title: string
  fbr_filer: boolean
  annual_income_pkr: number
  risk_acknowledged: boolean
  fast_track_nadra_1link_check: boolean
  cnic_front_image: string | null
  cnic_back_image: string | null
  live_selfie_image: string | null
  fbr_doc_image: string | null
  ocr_extracted_cnic?: string | null
  ocr_extracted_name?: string | null
  ocr_extracted_dob?: string | null
  ocr_extracted_expiry?: string | null
  ocr_raw_text?: string
  ocr_confidence: number
  liveness_score: number
}

export interface StartupMilestoneRequestPayload {
  title: string
  description: string
  deliverable_kpi: string
  fund_percentage: number
  due_date_label: string
}

export interface StartupCreateRequestPayload {
  name: string
  tagline: string
  sector: string
  city: string
  incubator_name: string
  story: string
  business_model: string
  incorporation_status: 'pvt_ltd_registered' | 'incorporation_in_progress'
  secp_cuin?: string
  fbr_ntn?: string
  corporate_iban?: string
  pseb_cert_no: string
  icap_auditor_name: string
  audit_status: string
  statutory_docs: { label: string; filename: string }[]
  deal_instrument: 'diminishing_musharakah_revshare' | 'spv_musharakah_equity'
  funding_goal: number
  equity_offered: number
  min_investment: number
  revenue_share_percent: number
  return_cap_multiple: number
  monthly_revenue_pkr: number
  burn_rate_pkr: number
  open_to_acquisition: boolean
  acquisition_ask_pkr: number
  shariah_debt_ratio: number
  shariah_cash_ratio: number
  shariah_impure_income_ratio: number
  milestones: StartupMilestoneRequestPayload[]
}

export interface CompleteSecpRequestPayload {
  legal_entity_name: string
  secp_cuin: string
  fbr_ntn: string
  corporate_iban: string
}

export interface SubmitMilestoneProofRequestPayload {
  proof_url: string
  proof_summary: string
  vendor_utilization_pkr: number
}

export interface CastMilestoneVoteRequestPayload {
  vote: 'approve' | 'dispute'
  comment?: string
}

export interface CreateInvestmentRequestPayload {
  startup_id: string
  amount_pkr: number
  preferred_structure: string
}

export interface StartupQaRequestPayload {
  entry_type: 'question' | 'founder_update'
  content: string
}

export interface OpenDealRoomRequestPayload {
  startup_id: string
  intent_type: DealIntent
  subject: string
  opening_message: string
  proposed_amount_pkr: number
  proposed_equity_pct: number
  accept_mutual_nda: boolean
}

export interface DealRoomMessageRequestPayload {
  message_type: DealRoomComposerMessageType
  body: string
  offer_amount_pkr?: number
  offer_equity_pct?: number
}

export interface DealRoomDecisionRequestPayload {
  decision: 'ACCEPTED_IN_ESCROW' | 'DECLINED'
}

export interface IncubatorEndorseRequestPayload {
  incubator_name: string
  endorsement_note: string
  psf_grant_eligible: boolean
}

export interface AdminReviewRequestPayload {
  decision: 'approve' | 'reject'
  reason?: string
}

export interface AdminReleaseRequestPayload extends AdminReviewRequestPayload {
  human_notes: string
}

export interface FreezeRefundRequestPayload {
  reason: string
}

export interface GenerateVoucherRequestPayload {
  amount_pkr: number
  auto_settle_sandbox: boolean
}

export interface SettleVoucherRequestPayload {
  raast_stan?: string
}

export interface CreateSecondaryListingRequestPayload {
  investment_id: string
  asking_price_pkr: number
}

export interface GenerateDossierRequestPayload {
  proposed_company_name: string
  city: string
  sector: string
  principal_officer_name: string
  principal_officer_cnic: string
  incubator_name: string
}

export interface MessageResponse {
  message: string
}

export interface StartupListResponse {
  items: StartupDeal[]
  count?: number
  incubators?: IncubatorInfo[]
}

export interface StartupListQueryParams {
  sector?: string
  shariah_only?: boolean
  incubator_only?: boolean
  instrument?: StartupDeal['deal_instrument']
  search?: string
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
