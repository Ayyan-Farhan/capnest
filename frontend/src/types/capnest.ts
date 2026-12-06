export type UserRole = 'investor' | 'founder' | 'incubator' | 'admin'
export type StartupSubmissionStatus = Exclude<
  StartupDeal['incorporation_status'],
  'smc_converting'
>

export interface UserProfile {
  id: string
  email: string
  full_name: string
  phone?: string
  city?: string
  role: UserRole
  email_verified: boolean
  kyc_status: 'unsubmitted' | 'pending_review' | 'approved' | 'rejected'
  cnic?: string | null
  iban?: string | null
  bank_name?: string | null
  account_title?: string | null
  fbr_filer: boolean
  investor_tier: 'retail_spv' | 'eligible_angel' | 'institutional'
  annual_income_pkr: number
  risk_acknowledged: boolean
  organization_name?: string | null
  escrow_balance: number
  kyc_rejection_reason?: string | null
  kyc_submitted_at?: string | null
  created_at?: string
  kyc_documents?: KYCDocumentForensics | null
}

export interface KYCDocumentForensics {
  user_id: string
  cnic_front_image?: string | null
  cnic_back_image?: string | null
  live_selfie_image?: string | null
  fbr_doc_image?: string | null
  ocr_extracted_cnic?: string | null
  ocr_extracted_name?: string | null
  ocr_extracted_dob?: string | null
  ocr_extracted_expiry?: string | null
  ocr_confidence?: number
  liveness_score?: number
  fbr_atl_verified?: boolean
  fbr_ntn_number?: string | null
  nadra_region?: string | null
  gender_decoded?: string | null
  document_hash?: string | null
  ai_forensics_json?: Record<string, unknown>
}

export interface SentinelSignal {
  axis?: string
  check?: string
  score?: number
  max_score?: number
  status: string
  detail: string
}

export interface SentinelAuditReport {
  engine: string
  startup_id?: string
  startup_name?: string
  viability_score: number
  priority_tier: string
  verdict: string
  human_recommendation: string
  human_authority_notice: string
  signals: SentinelSignal[]
  audit_hash: string
  evaluated_at: string
}

export interface MilestoneEscrowAudit {
  engine: string
  milestone_id: string
  milestone_title: string
  startup_name: string
  verification_score: number
  recommendation: string
  summary: string
  financial_waterfall: {
    gross_tranche_pkr: number
    capnest_orchestration_fee_pkr: number
    net_corporate_iban_payout_pkr: number
    reported_vendor_utilization_pkr: number
  }
  checks: SentinelSignal[]
  human_authority_notice: string
  audit_hash: string
}

export interface MilestoneItem {
  id: string
  startup_id: string
  order_index: number
  title: string
  description: string
  deliverable_kpi?: string
  fund_percentage: number
  due_date_label?: string
  status: 'pending' | 'submitted' | 'approved' | 'rejected' | 'frozen'
  proof_url?: string | null
  proof_summary?: string | null
  vendor_utilization_pkr?: number
  approval_votes_weight?: number
  dispute_votes_weight?: number
  rejection_reason?: string | null
  submitted_at?: string | null
  approved_at?: string | null
  my_vote?: 'approve' | 'dispute' | null
  ai_verification_score?: number | null
  ai_recommendation?: string | null
  ai_audit_json?: MilestoneEscrowAudit | null
  ai_escrow_audit?: MilestoneEscrowAudit | null
  human_final_decision_by?: string | null
}

export interface UseOfFundsSlice {
  label: string
  percent: number
}

export interface QAEntry {
  id: string
  startup_id: string
  author_id: string
  author_name: string
  author_role: string
  entry_type: 'question' | 'founder_update' | 'incubator_note'
  content: string
  answer_text?: string | null
  answered_by?: string | null
  answered_at?: string | null
  created_at: string
}

export interface StartupDeal {
  id: string
  founder_id: string
  name: string
  legal_entity_name?: string
  tagline: string
  sector: string
  city: string
  story: string
  problem_statement?: string
  solution_summary?: string
  business_model?: string
  incorporation_status: 'pvt_ltd_registered' | 'smc_converting' | 'incorporation_in_progress'
  secp_cuin?: string | null
  fbr_ntn?: string | null
  fbr_atl_status?: string
  pseb_cert_no?: string | null
  icap_auditor_name?: string | null
  audit_status?: string
  corporate_iban?: string | null
  corporate_bank?: string | null
  deal_instrument: 'spv_musharakah_equity' | 'diminishing_musharakah_revshare'
  revenue_share_percent: number
  return_cap_multiple: number
  funding_goal: number
  soft_cap_percent: number
  soft_cap_amount_pkr: number
  soft_cap_met: boolean
  amount_raised: number
  escrow_released: number
  disbursed_pkr?: number
  escrow_held_pkr: number
  progress_percent: number
  equity_offered: number
  pre_money_valuation: number
  min_investment: number
  open_to_acquisition?: boolean
  acquisition_ask_pkr?: number | null
  ai_viability_score?: number
  ai_audit?: SentinelAuditReport
  max_direct_slots: number
  spv_vehicle_code?: string
  shariah_certified: boolean
  shariah_debt_ratio: number
  shariah_cash_ratio: number
  shariah_impure_income_ratio: number
  shariah_score: number
  incubator_name: string
  incubator_verified: boolean
  incubator_endorsement_note?: string | null
  psf_grant_eligible: boolean
  psf_potential_grant_pkr: number
  psf_private_co_investment_ready: boolean
  syndicate_lead_name?: string
  syndicate_lead_memo?: string
  due_diligence_score: number
  monthly_revenue_pkr: number
  burn_rate_pkr: number
  team_size: number
  founded_year: number
  pitch_deck_url?: string
  website_url?: string
  use_of_funds: UseOfFundsSlice[]
  milestones: MilestoneItem[]
  backer_count: number
  spv_pooled_backers_count: number
  direct_cap_table_seats_used: number
  secp_member_cap_limit: number
  onboarding_fee_pkr: number
  status: 'draft' | 'incorporation_pending' | 'pending_review' | 'active' | 'funded' | 'frozen_refunded' | 'rejected'
  rejection_reason?: string | null
  closing_date?: string
  qa_updates?: QAEntry[]
  founder_profile?: {
    full_name: string
    city?: string
    organization_name?: string
    kyc_status?: string
  } | null
}

export interface InvestmentPosition {
  id: string
  investor_id: string
  startup_id: string
  amount_pkr: number
  orchestration_fee_pkr: number
  equity_percent: number
  allocation_type: 'spv_nominee' | 'direct_private_placement'
  certificate_no: string
  payment_rail: string
  raast_ref?: string
  status: 'escrow_active' | 'partially_deployed' | 'fully_deployed' | 'refunded' | 'transferred_secondary'
  deployed_pkr: number
  escrow_protected_pkr: number
  created_at: string
  startup: StartupDeal
  milestones: MilestoneItem[]
}

export interface EscrowVoucher {
  id: string
  user_id: string
  voucher_code: string
  onebill_id: string
  amount_pkr: number
  sender_iban?: string
  sender_bank?: string
  escrow_trust_bank: string
  raast_stan?: string | null
  status: 'pending_settlement' | 'settled' | 'cancelled'
  settled_at?: string | null
  created_at: string
}

export interface AuditTransaction {
  id: string
  user_id: string
  startup_id?: string | null
  type: string
  amount_pkr: number
  fee_pkr: number
  direction: 'credit' | 'debit'
  reference: string
  description?: string
  reference_code?: string
  audit_hash: string
  created_at: string
}

export interface SecondaryListingItem {
  id: string
  investment_id: string
  startup_id: string
  seller_id: string
  asking_price_pkr: number
  original_principal_pkr?: number
  original_amount_pkr: number
  premium_discount_percent: number
  equity_percent: number
  status: 'open' | 'completed' | 'cancelled'
  created_at: string
  startup: {
    id: string
    name: string
    sector: string
    city: string
    deal_instrument: string
    shariah_certified: boolean
    incubator_name: string
    incubator_verified: boolean
    progress_percent?: number
    spv_vehicle_code?: string
  }
  seller_name: string
  certificate_no: string
}

export interface IncubatorInfo {
  id: string
  name: string
  operator: string
  city: string
  focus: string
  onboarding_fee_pkr: number
  psf_fast_track: boolean
}

export type SecondaryListing = SecondaryListingItem
export type IncubatorHub = IncubatorInfo

export interface CertificateDossier {
  certificate_no: string
  startup_name?: string
  startup_legal_name: string
  secp_cuin: string
  fbr_ntn: string
  spv_vehicle_code: string
  shariah_certified: boolean
  investor_name: string
  investor_cnic: string
  investor_iban: string
  amount_pkr: number
  equity_percent: number
  deal_instrument: string
  allocation_type: string
  escrow_trustee: string
  carry_fee_note: string
  audit_hash: string
  issued_at: string
}

export interface DealMessageItem {
  id: string
  deal_room_id: string
  sender_id: string
  sender_name: string
  sender_role: string
  message_type: 'MESSAGE' | 'FORMAL_OFFER' | 'COUNTER_OFFER' | 'NDA_EXECUTED' | 'ESCROW_LOI'
  body: string
  offer_amount_pkr?: number | null
  offer_equity_pct?: number | null
  created_at: string
}

export type DealIntent = DealRoomSummary['intent_type']
export type DealRoomComposerMessageType = Extract<
  DealMessageItem['message_type'],
  'MESSAGE' | 'FORMAL_OFFER' | 'COUNTER_OFFER'
>

export interface DealRoomSummary {
  id: string
  startup_id: string
  investor_id: string
  founder_id: string
  intent_type: 'FULL_ACQUISITION' | 'MAJORITY_BUYOUT' | 'ANCHOR_LEAD_SYNDICATE' | 'STRATEGIC_PILOT'
  nda_signed: boolean
  nda_hash: string
  proposed_amount_pkr: number
  proposed_equity_pct: number
  spv_tag_along_protected: boolean
  status: 'OPEN_NEGOTIATION' | 'TERM_SHEET_ISSUED' | 'COUNTERED' | 'ACCEPTED_IN_ESCROW' | 'DECLINED'
  subject: string
  created_at: string
  updated_at: string
  startup?: {
    id: string
    name: string
    sector: string
    city: string
    incubator_name: string
    incubator_verified: boolean
    acquisition_ask_pkr?: number
    monthly_revenue_pkr?: number
  }
  investor?: {
    id: string
    full_name: string
    organization_name?: string
    city?: string
  }
  founder?: {
    id: string
    full_name: string
    organization_name?: string
    city?: string
  }
  message_count?: number
  last_message?: DealMessageItem | null
  tag_along_waterfall?: {
    implied_100pct_valuation_pkr: number
    entry_post_money_valuation_pkr: number
    spv_tag_along_gross_multiple: number
    per_rs_1000_micro_investor_payout_pkr: number
    settlement_rail: string
  }
}
