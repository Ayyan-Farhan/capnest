import json
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.config import FEE_SCHEDULE, PAKISTAN_INCUBATORS, detect_pakistan_bank
from app.database import get_db
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/startups", tags=["SECP Pvt Ltd Startups & Shariah Screening"])

CUIN_REGEX = re.compile(r"^\d{7}$")
NTN_REGEX = re.compile(r"^\d{7}-\d$")


class MilestoneDraft(BaseModel):
    title: str
    description: str
    deliverable_kpi: Optional[str] = "Audited KPI & Vendor Tax Invoices"
    fund_percentage: float
    due_date_label: Optional[str] = "Within 90 Days"


class UseOfFundsItem(BaseModel):
    label: str
    percent: float


class ShariahScreenInput(BaseModel):
    prohibited_core_activity: bool = False
    debt_to_assets_percent: float = 0.0
    interest_cash_to_assets_percent: float = 0.0
    impure_income_percent: float = 0.0


class StartupCreateRequest(BaseModel):
    name: str = Field(..., min_length=2)
    legal_entity_name: Optional[str] = None
    tagline: str = Field(..., min_length=8)
    sector: str
    city: str = "Islamabad"
    story: str = Field(..., min_length=30)
    problem_statement: Optional[str] = None
    solution_summary: Optional[str] = None
    business_model: Optional[str] = None
    incorporation_status: str = "pvt_ltd_registered"  # pvt_ltd_registered | smc_converting | incorporation_in_progress
    secp_cuin: Optional[str] = None
    fbr_ntn: Optional[str] = None
    corporate_iban: Optional[str] = None
    deal_instrument: str = "spv_musharakah_equity"  # spv_musharakah_equity | diminishing_musharakah_revshare
    revenue_share_percent: float = 0.0
    return_cap_multiple: float = 1.8
    funding_goal: float = Field(..., ge=500000)
    soft_cap_percent: float = 80.0
    equity_offered: float = Field(..., gt=0.5, le=49.0)
    pre_money_valuation: Optional[float] = None
    min_investment: float = Field(default=1000, ge=500)
    open_to_acquisition: bool = True
    acquisition_ask_pkr: Optional[float] = None
    fbr_atl_status: str = "ACTIVE_FILER"
    pseb_cert_no: Optional[str] = None
    icap_auditor_name: Optional[str] = None
    audit_status: str = "OPENING_BALANCE_CERTIFIED"
    statutory_docs: Optional[list] = None
    shariah_debt_ratio: float = 0.0
    shariah_cash_ratio: float = 0.0
    shariah_impure_income_ratio: float = 0.0
    prohibited_core_activity: bool = False
    incubator_name: str = "Independent"
    psf_grant_eligible: bool = True
    monthly_revenue_pkr: float = 0.0
    burn_rate_pkr: float = 0.0
    team_size: int = 5
    founded_year: int = 2025
    pitch_deck_url: Optional[str] = None
    website_url: Optional[str] = None
    use_of_funds: Optional[List[UseOfFundsItem]] = None
    milestones: List[MilestoneDraft]


class CompleteSecpFilingRequest(BaseModel):
    legal_entity_name: str
    secp_cuin: str
    fbr_ntn: str
    corporate_iban: str


class CreateQAEntryRequest(BaseModel):
    entry_type: str = "question"  # question | founder_update | incubator_note
    content: str = Field(..., min_length=5)


class AnswerQARequest(BaseModel):
    answer_text: str = Field(..., min_length=5)


def evaluate_shariah(debt_ratio: float, cash_ratio: float, impure_ratio: float, prohibited_core: bool = False) -> dict:
    reasons = []
    if prohibited_core:
        reasons.append("Core business involves prohibited (non-halal / riba) activity.")
    if debt_ratio >= 33.0:
        reasons.append(f"Conventional interest-bearing debt ratio ({debt_ratio:.1f}%) exceeds 33.0% Islamic threshold.")
    if cash_ratio >= 33.0:
        reasons.append(f"Conventional interest-bearing cash ratio ({cash_ratio:.1f}%) exceeds 33.0% Islamic threshold.")
    if impure_ratio >= 5.0:
        reasons.append(f"Non-compliant ancillary income ({impure_ratio:.1f}%) exceeds 5.0% purification ceiling.")

    certified = len(reasons) == 0
    penalty = int(debt_ratio * 0.35 + cash_ratio * 0.2 + impure_ratio * 2.5)
    score = max(30, 100 - penalty) if certified else max(15, 55 - penalty)
    return {
        "shariah_certified": certified,
        "shariah_score": min(100, score),
        "thresholds": {
            "max_debt_to_assets_percent": 33.0,
            "max_riba_cash_to_assets_percent": 33.0,
            "max_impure_income_percent": 5.0,
        },
        "purification_required": certified and impure_ratio > 0,
        "reasons": reasons or ["Passes AAOIFI & Pakistan KMI-30 Shariah Quantitative & Qualitative Screening."],
    }


def enrich_startup(row: dict, milestones: list, investments: list) -> dict:
    s = dict(row)
    for num_field in (
        "funding_goal",
        "soft_cap_percent",
        "amount_raised",
        "escrow_released",
        "equity_offered",
        "pre_money_valuation",
        "min_investment",
        "revenue_share_percent",
        "return_cap_multiple",
        "shariah_debt_ratio",
        "shariah_cash_ratio",
        "shariah_impure_income_ratio",
        "monthly_revenue_pkr",
        "burn_rate_pkr",
    ):
        s[num_field] = float(s.get(num_field) or 0)

    goal = max(1.0, s["funding_goal"])
    raised = s["amount_raised"]
    s["progress_percent"] = round((raised / goal) * 100, 1)
    s["soft_cap_amount_pkr"] = round(goal * (s["soft_cap_percent"] / 100.0), 0)
    s["soft_cap_met"] = raised >= s["soft_cap_amount_pkr"]
    s["escrow_held_pkr"] = max(0.0, raised - s["escrow_released"])

    # Ignite Pakistan Startup Fund (PSF) 30% Non-Dilutive Last-Cheque Grant Calculation
    s["psf_potential_grant_pkr"] = round(goal * 0.30, 0) if s.get("psf_grant_eligible") else 0
    s["psf_private_co_investment_ready"] = bool(
        s.get("psf_grant_eligible")
        and s.get("incorporation_status") == "pvt_ltd_registered"
        and s["soft_cap_met"]
    )

    active_invs = [i for i in investments if i.get("status") != "refunded"]
    spv_backers = [i for i in active_invs if i.get("allocation_type") == "spv_nominee"]
    direct_backers = [i for i in active_invs if i.get("allocation_type") == "direct_private_placement"]

    # SECP Section 2(49) 50-Member Private Company Cap Protection!
    s["backer_count"] = len(active_invs)
    s["spv_pooled_backers_count"] = len(spv_backers)
    s["direct_cap_table_seats_used"] = len(direct_backers) + (1 if spv_backers else 0)
    s["secp_member_cap_limit"] = 50
    s["onboarding_fee_pkr"] = (
        FEE_SCHEDULE["startup_onboarding_incubator_pkr"]
        if s.get("incubator_name") and s.get("incubator_name") != "Independent"
        else FEE_SCHEDULE["startup_onboarding_standard_pkr"]
    )

    try:
        s["use_of_funds"] = json.loads(s.get("use_of_funds_json") or "[]")
    except Exception:
        s["use_of_funds"] = []

    s["milestones"] = sorted(milestones, key=lambda m: int(m.get("order_index") or 0))
    return s


@router.post("/shariah-preview")
def preview_shariah_screening(req: ShariahScreenInput):
    return evaluate_shariah(
        req.debt_to_assets_percent,
        req.interest_cash_to_assets_percent,
        req.impure_income_percent,
        req.prohibited_core_activity,
    )


@router.get("")
def list_startups(
    sector: Optional[str] = None,
    shariah_only: Optional[bool] = False,
    incubator_only: Optional[bool] = False,
    instrument: Optional[str] = None,
    search: Optional[str] = None,
    include_funded: Optional[bool] = True,
):
    db = get_db()
    allowed_statuses = ["active", "funded"] if include_funded else ["active"]
    rows = (
        db.table("capnest_startups")
        .select("*")
        .in_("status", allowed_statuses)
        .order("created_at", desc=True)
        .execute()
        .data
        or []
    )
    all_ms = db.table("capnest_milestones").select("*").execute().data or []
    all_invs = db.table("capnest_investments").select("startup_id, allocation_type, status").execute().data or []

    ms_by_stp: dict = {}
    for m in all_ms:
        ms_by_stp.setdefault(m["startup_id"], []).append(m)

    inv_by_stp: dict = {}
    for inv in all_invs:
        inv_by_stp.setdefault(inv["startup_id"], []).append(inv)

    results = []
    for r in rows:
        if sector and sector != "All" and r.get("sector") != sector:
            continue
        if shariah_only and not r.get("shariah_certified"):
            continue
        if incubator_only and not r.get("incubator_verified"):
            continue
        if instrument and instrument != "all" and r.get("deal_instrument") != instrument:
            continue
        if search:
            q = search.lower()
            haystack = f"{r.get('name','')} {r.get('tagline','')} {r.get('city','')} {r.get('incubator_name','')} {r.get('sector','')}".lower()
            if q not in haystack:
                continue
        results.append(enrich_startup(r, ms_by_stp.get(r["id"], []), inv_by_stp.get(r["id"], [])))

    return {"items": results, "count": len(results), "incubators": PAKISTAN_INCUBATORS}


@router.get("/my/list")
def list_founder_startups(current_user: dict = Depends(require_roles("founder", "admin"))):
    db = get_db()
    query = db.table("capnest_startups").select("*").order("created_at", desc=True)
    if current_user["role"] == "founder":
        query = query.eq("founder_id", current_user["id"])
    rows = query.execute().data or []

    all_ms = db.table("capnest_milestones").select("*").execute().data or []
    all_invs = db.table("capnest_investments").select("*").execute().data or []
    ms_by_stp: dict = {}
    for m in all_ms:
        ms_by_stp.setdefault(m["startup_id"], []).append(m)
    inv_by_stp: dict = {}
    for i in all_invs:
        inv_by_stp.setdefault(i["startup_id"], []).append(i)

    return {"items": [enrich_startup(r, ms_by_stp.get(r["id"], []), inv_by_stp.get(r["id"], [])) for r in rows]}


@router.get("/{startup_id}")
def get_startup_detail(startup_id: str):
    db = get_db()
    res = db.table("capnest_startups").select("*").eq("id", startup_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Startup deal room not found.")

    row = res.data[0]
    ms = db.table("capnest_milestones").select("*").eq("startup_id", startup_id).execute().data or []
    invs = db.table("capnest_investments").select("*").eq("startup_id", startup_id).execute().data or []
    qa = (
        db.table("capnest_qa_updates")
        .select("*")
        .eq("startup_id", startup_id)
        .order("created_at", desc=True)
        .execute()
        .data
        or []
    )
    votes = db.table("capnest_milestone_votes").select("*").eq("startup_id", startup_id).execute().data or []
    founder_res = db.table("capnest_users").select("full_name, city, organization_name, kyc_status").eq("id", row["founder_id"]).execute()

    from app.routers.ai_agent import compute_startup_viability_audit

    enriched = enrich_startup(row, ms, invs)
    enriched["qa_updates"] = qa
    enriched["milestone_votes"] = votes
    enriched["founder_profile"] = founder_res.data[0] if founder_res.data else None
    enriched["shariah_report"] = evaluate_shariah(
        enriched["shariah_debt_ratio"],
        enriched["shariah_cash_ratio"],
        enriched["shariah_impure_income_ratio"],
        False,
    )
    enriched["ai_audit"] = row.get("ai_audit_json") or compute_startup_viability_audit(row, ms)
    if not enriched["ai_audit"].get("signals"):
        enriched["ai_audit"] = compute_startup_viability_audit(row, ms)
    return enriched


@router.post("")
def create_startup_submission(
    req: StartupCreateRequest,
    current_user: dict = Depends(require_roles("founder", "admin")),
):
    if not current_user.get("email_verified"):
        raise HTTPException(status_code=403, detail="Please verify your email address before registering a venture.")

    if len(req.milestones) < 2 or len(req.milestones) > 5:
        raise HTTPException(status_code=400, detail="Define between 2 and 5 milestone-escrow tranches.")

    total_pct = round(sum(float(m.fund_percentage) for m in req.milestones), 2)
    if abs(total_pct - 100.0) > 0.01:
        raise HTTPException(
            status_code=400,
            detail=f"Milestone tranche percentages must sum to exactly 100% (currently {total_pct}%).",
        )

    # Handle SECP (Private) Limited Incorporation vs Guided Conversion Track
    inc_status = req.incorporation_status
    cuin_clean = (req.secp_cuin or "").strip()
    ntn_clean = (req.fbr_ntn or "").strip()
    iban_clean = (req.corporate_iban or "").replace(" ", "").upper()

    if inc_status == "pvt_ltd_registered":
        if not CUIN_REGEX.match(cuin_clean):
            raise HTTPException(
                status_code=400,
                detail="SECP Registered (Private) Limited startups must provide a valid 7-digit CUIN (e.g. 0248193).",
            )
        if not NTN_REGEX.match(ntn_clean):
            raise HTTPException(
                status_code=400,
                detail="Valid Corporate FBR NTN required in format XXXXXXX-X (e.g. 8492014-7).",
            )
        if not iban_clean.startswith("PK") or len(iban_clean) != 24:
            raise HTTPException(
                status_code=400,
                detail="Valid 24-character Pakistani Corporate Bank IBAN required for escrow tranche disbursement.",
            )
        workflow_status = "pending_review"
    else:
        # Unincorporated / Sole Prop / SMC-Private Limited -> Guided SECP eZfile Pvt-Ltd Conversion Track!
        workflow_status = "incorporation_pending"

    shariah_eval = evaluate_shariah(
        req.shariah_debt_ratio,
        req.shariah_cash_ratio,
        req.shariah_impure_income_ratio,
        req.prohibited_core_activity,
    )

    startup_id = f"stp-{uuid.uuid4().hex[:8]}"
    legal_name = (
        req.legal_entity_name.strip()
        if req.legal_entity_name
        else f"{req.name.strip()} (Private) Limited"
    )
    valuation = req.pre_money_valuation or round((req.funding_goal / (req.equity_offered / 100.0)) - req.funding_goal, 0)
    use_of_funds = (
        [u.model_dump() for u in req.use_of_funds]
        if req.use_of_funds
        else [
            {"label": "Product & Core Engineering", "percent": 45},
            {"label": "Market Deployment & Sales", "percent": 35},
            {"label": "SECP Audit, Shariah & Operations", "percent": 20},
        ]
    )

    startup_row = {
        "id": startup_id,
        "founder_id": current_user["id"],
        "name": req.name.strip(),
        "legal_entity_name": legal_name,
        "tagline": req.tagline.strip(),
        "sector": req.sector,
        "city": req.city.strip(),
        "story": req.story.strip(),
        "problem_statement": (req.problem_statement or "").strip() or None,
        "solution_summary": (req.solution_summary or "").strip() or None,
        "business_model": (req.business_model or "").strip() or None,
        "incorporation_status": inc_status,
        "secp_cuin": cuin_clean or None,
        "fbr_ntn": ntn_clean or None,
        "corporate_iban": iban_clean or None,
        "corporate_bank": detect_pakistan_bank(iban_clean) if iban_clean else None,
        "deal_instrument": req.deal_instrument,
        "revenue_share_percent": req.revenue_share_percent if req.deal_instrument == "diminishing_musharakah_revshare" else 0.0,
        "return_cap_multiple": req.return_cap_multiple if req.deal_instrument == "diminishing_musharakah_revshare" else 0.0,
        "funding_goal": req.funding_goal,
        "soft_cap_percent": req.soft_cap_percent,
        "amount_raised": 0,
        "escrow_released": 0,
        "equity_offered": req.equity_offered,
        "pre_money_valuation": valuation,
        "min_investment": max(500.0, float(req.min_investment)),
        "open_to_acquisition": req.open_to_acquisition,
        "acquisition_ask_pkr": int(round(req.acquisition_ask_pkr)) if req.acquisition_ask_pkr else int(round(valuation * 1.35)),
        "fbr_atl_status": req.fbr_atl_status,
        "pseb_cert_no": (req.pseb_cert_no or "").strip() or None,
        "icap_auditor_name": (req.icap_auditor_name or "").strip() or None,
        "audit_status": req.audit_status,
        "statutory_docs_json": req.statutory_docs or [],
        "max_direct_slots": 45,
        "spv_vehicle_code": f"CN-SPV-{req.name.strip()[:4].upper()}-{uuid.uuid4().hex[:3].upper()}",
        "shariah_certified": shariah_eval["shariah_certified"],
        "shariah_debt_ratio": req.shariah_debt_ratio,
        "shariah_cash_ratio": req.shariah_cash_ratio,
        "shariah_impure_income_ratio": req.shariah_impure_income_ratio,
        "shariah_score": shariah_eval["shariah_score"],
        "incubator_name": req.incubator_name,
        "incubator_verified": False,
        "psf_grant_eligible": req.psf_grant_eligible,
        "due_diligence_score": 85,
        "monthly_revenue_pkr": req.monthly_revenue_pkr,
        "burn_rate_pkr": req.burn_rate_pkr,
        "team_size": req.team_size,
        "founded_year": req.founded_year,
        "pitch_deck_url": req.pitch_deck_url,
        "website_url": req.website_url,
        "use_of_funds_json": json.dumps(use_of_funds),
        "status": workflow_status,
        "closing_date": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
    }

    db = get_db()
    db.table("capnest_startups").insert(startup_row).execute()

    ms_rows = []
    for idx, m in enumerate(req.milestones, start=1):
        ms_rows.append({
            "id": f"ms-{uuid.uuid4().hex[:8]}",
            "startup_id": startup_id,
            "order_index": idx,
            "title": m.title.strip(),
            "description": m.description.strip(),
            "deliverable_kpi": m.deliverable_kpi or "Audited Milestone Verification",
            "fund_percentage": m.fund_percentage,
            "due_date_label": m.due_date_label or f"Tranche {idx}",
            "status": "pending",
        })
    db.table("capnest_milestones").insert(ms_rows).execute()

    return {
        "message": (
            "Venture submitted to CapNest Compliance & Incubator Verification Desk."
            if workflow_status == "pending_review"
            else "Venture saved in SECP eZfile (Private) Limited Incorporation Track. Submit your 7-digit CUIN once issued to advance to Compliance Review."
        ),
        "startup": enrich_startup(startup_row, ms_rows, []),
        "shariah_evaluation": shariah_eval,
    }


@router.put("/{startup_id}/secp-complete")
def complete_secp_pvt_ltd_filing(
    startup_id: str,
    req: CompleteSecpFilingRequest,
    current_user: dict = Depends(require_roles("founder", "admin")),
):
    if not CUIN_REGEX.match(req.secp_cuin.strip()):
        raise HTTPException(status_code=400, detail="Invalid 7-digit SECP CUIN.")
    if not NTN_REGEX.match(req.fbr_ntn.strip()):
        raise HTTPException(status_code=400, detail="Invalid Corporate FBR NTN (expected XXXXXXX-X).")
    iban_clean = req.corporate_iban.replace(" ", "").upper()
    if not iban_clean.startswith("PK") or len(iban_clean) != 24:
        raise HTTPException(status_code=400, detail="Invalid 24-character Pakistani Corporate IBAN.")

    db = get_db()
    stp_res = db.table("capnest_startups").select("*").eq("id", startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup not found.")
    stp = stp_res.data[0]
    if current_user["role"] != "admin" and stp["founder_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to update this venture.")

    updated = (
        db.table("capnest_startups")
        .update({
            "legal_entity_name": req.legal_entity_name.strip(),
            "incorporation_status": "pvt_ltd_registered",
            "secp_cuin": req.secp_cuin.strip(),
            "fbr_ntn": req.fbr_ntn.strip(),
            "corporate_iban": iban_clean,
            "corporate_bank": detect_pakistan_bank(iban_clean),
            "status": "pending_review",
        })
        .eq("id", startup_id)
        .execute()
    )
    return {
        "message": "SECP (Private) Limited CUIN & Corporate IBAN verified. Venture promoted to Compliance Review.",
        "startup": updated.data[0],
    }


@router.post("/{startup_id}/qa")
def post_qa_or_update(
    startup_id: str,
    req: CreateQAEntryRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    stp_res = db.table("capnest_startups").select("id, founder_id").eq("id", startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup not found.")

    entry_type = req.entry_type
    if entry_type == "founder_update" and current_user["id"] != stp_res.data[0]["founder_id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only the startup founder can post official founder updates.")
    if entry_type == "incubator_note" and current_user["role"] not in ("incubator", "admin"):
        raise HTTPException(status_code=403, detail="Only verified Incubator Partners can post cohort notes.")

    row = {
        "id": f"qa-{uuid.uuid4().hex[:8]}",
        "startup_id": startup_id,
        "author_id": current_user["id"],
        "author_name": current_user["full_name"],
        "author_role": current_user["role"],
        "entry_type": entry_type,
        "content": req.content.strip(),
    }
    db.table("capnest_qa_updates").insert(row).execute()
    return {"message": "Posted to deal room.", "entry": row}


@router.post("/{startup_id}/qa/{qa_id}/answer")
def answer_investor_question(
    startup_id: str,
    qa_id: str,
    req: AnswerQARequest,
    current_user: dict = Depends(require_roles("founder", "incubator", "admin")),
):
    db = get_db()
    stp_res = db.table("capnest_startups").select("id, founder_id").eq("id", startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup not found.")
    if current_user["role"] == "founder" and stp_res.data[0]["founder_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only this startup's founder can answer deal room questions.")

    res = (
        db.table("capnest_qa_updates")
        .update({
            "answer_text": req.answer_text.strip(),
            "answered_by": f"{current_user['full_name']} ({current_user['role'].capitalize()})",
            "answered_at": datetime.now(timezone.utc).isoformat(),
        })
        .eq("id", qa_id)
        .execute()
    )
    return {"message": "Answer published to deal room.", "entry": res.data[0] if res.data else None}
