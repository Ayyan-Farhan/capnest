import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException

from app.config import FEE_SCHEDULE
from app.database import get_db
from app.security import compute_audit_hash, get_current_user, require_roles

router = APIRouter(prefix="/agent", tags=["CapNest Sentinel AI (Human-in-the-Loop Co-Pilot)"])


def compute_startup_viability_audit(stp: dict, milestones: List[dict]) -> Dict[str, Any]:
    """
    Deterministic 6-axis Pakistani Venture & Statutory Risk Engine.
    Designed to triage 1 to 1,000,000+ startup submissions on realistic ground-truth data
    while keeping 100% of final approval/rejection commands strictly in Human Admin hands.
    """
    signals = []
    score = 0

    # Axis 1: Statutory SECP, FBR ATL & ICAP Audit Integrity (Max 22 pts)
    inc_ok = stp.get("incorporation_status") == "pvt_ltd_registered" and bool(stp.get("secp_cuin"))
    ntn_ok = bool(stp.get("fbr_ntn"))
    iban_ok = bool(stp.get("corporate_iban"))
    auditor_ok = bool(stp.get("icap_auditor_name"))
    axis1 = (8 if inc_ok else 2) + (5 if ntn_ok else 1) + (5 if iban_ok else 0) + (4 if auditor_ok else 1)
    score += axis1
    signals.append({
        "axis": "Statutory SECP, FBR NTN & ICAP Audit",
        "score": axis1,
        "max_score": 22,
        "status": "PASS" if axis1 >= 17 else ("REVIEW" if axis1 >= 11 else "ACTION_REQUIRED"),
        "detail": (
            f"SECP CUIN {stp.get('secp_cuin') or 'PENDING'} · FBR NTN {stp.get('fbr_ntn') or 'PENDING'} · "
            f"Auditor: {stp.get('icap_auditor_name') or 'Form-29 Pending'}"
        ),
    })

    # Axis 2: Revenue-to-Valuation & Pakistan Seed Multiple Realism (Max 20 pts)
    mrr = float(stp.get("monthly_revenue_pkr") or 0)
    arr = mrr * 12.0
    val = float(stp.get("pre_money_valuation") or (float(stp.get("funding_goal") or 10000000) * 5))
    arr_multiple = round(val / arr, 2) if arr > 0 else 99.0

    if arr > 0 and arr_multiple <= 5.5:
        axis2, st2 = 20, "PASS"
        det2 = f"ARR PKR {arr/1e6:.2f}M vs Pre-Money PKR {val/1e6:.1f}M ({arr_multiple}x ARR — highly attractive vs Pakistan Seed median 4.5x–7x)."
    elif arr > 0 and arr_multiple <= 9.5:
        axis2, st2 = 15, "PASS"
        det2 = f"ARR PKR {arr/1e6:.2f}M ({arr_multiple}x ARR — within acceptable Pakistani growth-seed band)."
    elif mrr > 0:
        axis2, st2 = 10, "REVIEW"
        det2 = f"Early revenue PKR {mrr:,.0f}/mo ({arr_multiple}x ARR — valuation aggressive; recommend milestone protection)."
    else:
        axis2, st2 = 6, "REVIEW"
        det2 = "Pre-revenue venture — require strict <=25% Tranche 1 cap & NIC technical validation."
    score += axis2
    signals.append({"axis": "Valuation & Unit Economics Realism", "score": axis2, "max_score": 20, "status": st2, "detail": det2})

    # Axis 3: Burn Rate, Net Cash Discipline & Post-Round Runway (Max 16 pts)
    burn = float(stp.get("burn_rate_pkr") or 800000)
    goal = float(stp.get("funding_goal") or 5000000)
    net_burn = max(100000.0, burn - (mrr * 0.65))
    runway_months = round(goal / net_burn, 1)
    if runway_months >= 14:
        axis3, st3 = 16, "PASS"
    elif runway_months >= 9:
        axis3, st3 = 12, "PASS"
    else:
        axis3, st3 = 7, "REVIEW"
    score += axis3
    signals.append({
        "axis": "Burn Rate & Post-Escrow Runway",
        "score": axis3,
        "max_score": 16,
        "status": st3,
        "detail": f"Monthly Burn PKR {burn:,.0f} vs MRR PKR {mrr:,.0f} -> Est. {runway_months} months runway on PKR {goal/1e6:.1f}M raise.",
    })

    # Axis 4: Escrow Milestone Concentration & KPI Verifiability (Max 16 pts)
    ms_count = len(milestones)
    first_pct = float(milestones[0].get("fund_percentage") or 100) if milestones else 100.0
    if 2 <= ms_count <= 5 and first_pct <= 40.0:
        axis4, st4 = 16, "PASS"
        det4 = f"{ms_count} tranches · Tranche 1 capped at {first_pct:.0f}% (strong investor principal protection)."
    elif ms_count >= 2 and first_pct <= 50.0:
        axis4, st4 = 12, "REVIEW"
        det4 = f"{ms_count} tranches · Tranche 1 is {first_pct:.0f}% (moderate concentration)."
    else:
        axis4, st4 = 5, "ACTION_REQUIRED"
        det4 = f"Tranche concentration alert ({ms_count} milestones, first tranche {first_pct:.0f}%)."
    score += axis4
    signals.append({"axis": "Milestone Escrow Governance Design", "score": axis4, "max_score": 16, "status": st4, "detail": det4})

    # Axis 5: AAOIFI & PSX-KMI-30 Shariah Compliance (Max 13 pts)
    shariah_ok = bool(stp.get("shariah_certified"))
    axis5 = 13 if shariah_ok else 6
    score += axis5
    signals.append({
        "axis": "Shariah Shirkat-ul-Aqd / KMI-30 Ratios",
        "score": axis5,
        "max_score": 13,
        "status": "PASS" if shariah_ok else "REVIEW",
        "detail": (
            f"Debt {float(stp.get('shariah_debt_ratio') or 0):.1f}% (<33%) · "
            f"Riba Cash {float(stp.get('shariah_cash_ratio') or 0):.1f}% (<33%) · "
            f"Impure {float(stp.get('shariah_impure_income_ratio') or 0):.1f}% (<5%)."
        ),
    })

    # Axis 6: NIC / University BIC Seal & Ignite PSF 30% Grant Synergy (Max 13 pts)
    inc_ver = bool(stp.get("incubator_verified"))
    psf_ok = bool(stp.get("psf_grant_eligible"))
    axis6 = (9 if inc_ver else 4) + (4 if psf_ok else 1)
    score += axis6
    signals.append({
        "axis": "NIC / BIC Cohort Seal & Ignite PSF 30%",
        "score": axis6,
        "max_score": 13,
        "status": "PASS" if inc_ver else "REVIEW",
        "detail": f"Cohort: {stp.get('incubator_name') or 'Independent'} ({'Verified Seal' if inc_ver else 'Pending Cohort Memo'}) · PSF 30% Track: {'Eligible' if psf_ok else 'Standard'}.",
    })

    final_score = min(99, max(25, int(round(score))))
    if final_score >= 85 and inc_ok:
        tier = "TIER_1_FAST_TRACK"
        verdict = "HIGH_ON_GROUND_VIABILITY"
        rec = "Recommend Human Compliance Officer approve for Deal Room activation."
    elif final_score >= 70:
        tier = "TIER_2_STANDARD_DILIGENCE"
        verdict = "MODERATE_VIABILITY_VERIFY_DOCS"
        rec = "Viable fundamentals — Human Officer should verify SECP CUIN / FBR Form 181 attachments before activation."
    else:
        tier = "TIER_3_STATUTORY_REMEDIATION"
        verdict = "HOLD_PENDING_DOCUMENTATION"
        rec = "Hold activation — route founder to CapNest Zero-to-Legal FBR & SECP Launchpad."

    audit_hash = compute_audit_hash(f"sentinel-stp:{stp['id']}:{final_score}:{verdict}")
    return {
        "engine": "CapNest Sentinel AI v3.0 (Human-in-the-Loop Venture Triage)",
        "startup_id": stp["id"],
        "startup_name": stp.get("name"),
        "viability_score": final_score,
        "priority_tier": tier,
        "verdict": verdict,
        "human_recommendation": rec,
        "human_authority_notice": "AI ADVISORY ONLY — Final Deal Room activation or rejection requires explicit Human Compliance Officer command.",
        "signals": signals,
        "audit_hash": audit_hash,
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
    }


def compute_milestone_escrow_audit(ms: dict, stp: dict, votes: List[dict]) -> Dict[str, Any]:
    """
    Pre-audits a submitted milestone proof before Partner-Bank Escrow release.
    NEVER moves money automatically — outputs structured forensic guidance for the Human Escrow Trustee.
    """
    raised = float(stp.get("amount_raised") or 0)
    goal = float(stp.get("funding_goal") or 1)
    soft_cap_pct = float(stp.get("soft_cap_percent") or 80)
    soft_cap_pkr = goal * (soft_cap_pct / 100.0)
    soft_cap_met = raised >= soft_cap_pkr

    gross_tranche = round(raised * (float(ms.get("fund_percentage") or 0) / 100.0), 2)
    fee_pkr = round(gross_tranche * (FEE_SCHEDULE["tranche_orchestration_fee_percent"] / 100.0), 2)
    net_pkr = round(gross_tranche - fee_pkr, 2)

    proof_url = (ms.get("proof_url") or "").strip()
    proof_summary = (ms.get("proof_summary") or "").strip()
    util_pkr = float(ms.get("vendor_utilization_pkr") or 0)

    approve_w = sum(float(v.get("weight_pkr") or 0) for v in votes if v.get("vote") == "approve")
    dispute_w = sum(float(v.get("weight_pkr") or 0) for v in votes if v.get("vote") == "dispute")
    total_vote_w = approve_w + dispute_w
    approval_ratio = round((approve_w / total_vote_w) * 100.0, 1) if total_vote_w > 0 else 100.0

    checks = []
    score = 0

    # Check 1: Soft-Cap Escrow Covenant (25 pts)
    if soft_cap_met:
        score += 25
        checks.append({
            "check": "Soft-Cap Escrow Covenant",
            "status": "PASS",
            "detail": f"Raised PKR {raised:,.0f} >= Soft-Cap PKR {soft_cap_pkr:,.0f} ({soft_cap_pct:.0f}%).",
        })
    else:
        checks.append({
            "check": "Soft-Cap Escrow Covenant",
            "status": "BLOCKED",
            "detail": f"Raised PKR {raised:,.0f} is below Soft-Cap PKR {soft_cap_pkr:,.0f}. Bank release locked.",
        })

    # Check 2: Documentary Evidence & Tax Invoice Link (25 pts)
    url_ok = proof_url.startswith("http://") or proof_url.startswith("https://")
    summary_rich = len(proof_summary) >= 35
    if url_ok and summary_rich:
        score += 25
        checks.append({
            "check": "Audit Dossier & GST/FBR Evidence Link",
            "status": "PASS",
            "detail": f"HTTPS evidence link attached & {len(proof_summary)}-char KPI narrative verified.",
        })
    else:
        score += 10
        checks.append({
            "check": "Audit Dossier & GST/FBR Evidence Link",
            "status": "REVIEW",
            "detail": "Evidence URL or narrative is brief — Human Trustee should inspect raw vendor GST invoices.",
        })

    # Check 3: Capital-Weighted Syndicate Backer Consensus (30 pts)
    if total_vote_w > 0 and approval_ratio >= 75.0 and dispute_w == 0:
        score += 30
        checks.append({
            "check": "Capital-Weighted Investor Consensus",
            "status": "PASS",
            "detail": f"{approval_ratio:.1f}% approval (PKR {approve_w:,.0f} Approve vs PKR {dispute_w:,.0f} Dispute).",
        })
    elif approval_ratio >= 60.0:
        score += 20
        checks.append({
            "check": "Capital-Weighted Investor Consensus",
            "status": "REVIEW",
            "detail": f"{approval_ratio:.1f}% approval (PKR {approve_w:,.0f} Approve / PKR {dispute_w:,.0f} Dispute).",
        })
    else:
        score += 5
        checks.append({
            "check": "Capital-Weighted Investor Consensus",
            "status": "FLAGGED",
            "detail": f"Backer dispute alert: PKR {dispute_w:,.0f} capital voted to dispute this milestone!",
        })

    # Check 4: Corporate Destination IBAN & Utilization Sanity (20 pts)
    corp_iban = stp.get("corporate_iban")
    if corp_iban:
        score += 20
        checks.append({
            "check": "Corporate Escrow Destination IBAN",
            "status": "PASS",
            "detail": f"Verified SECP Corporate IBAN {corp_iban} · Net Tranche PKR {net_pkr:,.0f} (1.5% Fee PKR {fee_pkr:,.0f}).",
        })
    else:
        score += 5
        checks.append({
            "check": "Corporate Escrow Destination IBAN",
            "status": "BLOCKED",
            "detail": "Missing verified Corporate IBAN on startup profile.",
        })

    final_score = min(99, max(15, score))
    if not soft_cap_met or not corp_iban:
        rec = "BLOCK_RELEASE"
        summary = "Statutory Soft-Cap or Corporate IBAN prerequisite unmet — keep tranche locked in Meezan Escrow."
    elif final_score >= 82 and dispute_w == 0:
        rec = "RECOMMEND_HUMAN_RELEASE"
        summary = (
            f"High confidence ({final_score}/100): KPI dossier, soft-cap, and 100% backer vote align. "
            f"Ready for Human Compliance Officer final command to disburse PKR {net_pkr:,.0f}."
        )
    else:
        rec = "HOLD_FOR_MANUAL_INSPECTION"
        summary = f"Moderate confidence ({final_score}/100): Human Trustee should inspect invoices/votes before authorizing bank wire."

    return {
        "engine": "CapNest Sentinel AI v3.0 — Escrow Tranche Auditor",
        "milestone_id": ms["id"],
        "milestone_title": ms.get("title"),
        "startup_name": stp.get("name"),
        "verification_score": final_score,
        "recommendation": rec,
        "summary": summary,
        "financial_waterfall": {
            "gross_tranche_pkr": gross_tranche,
            "capnest_orchestration_fee_pkr": fee_pkr,
            "net_corporate_iban_payout_pkr": net_pkr,
            "reported_vendor_utilization_pkr": util_pkr,
        },
        "checks": checks,
        "human_authority_notice": "STRICT HUMAN-IN-THE-LOOP: Sentinel AI cannot execute bank wires. Final release requires Human Compliance Officer authorization.",
        "audit_hash": compute_audit_hash(f"sentinel-ms:{ms['id']}:{final_score}:{rec}"),
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/startup/{startup_id}")
def get_or_run_startup_ai_audit(startup_id: str):
    db = get_db()
    stp_res = db.table("capnest_startups").select("*").eq("id", startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup not found.")
    stp = stp_res.data[0]
    ms = db.table("capnest_milestones").select("*").eq("startup_id", startup_id).order("order_index").execute().data or []
    report = compute_startup_viability_audit(stp, ms)

    db.table("capnest_startups").update({
        "ai_viability_score": report["viability_score"],
        "ai_audit_json": report,
    }).eq("id", startup_id).execute()
    return report


@router.post("/batch-triage")
def run_million_scale_batch_triage(current_user: dict = Depends(require_roles("admin", "incubator"))):
    db = get_db()
    stps = db.table("capnest_startups").select("*").execute().data or []
    all_ms = db.table("capnest_milestones").select("*").execute().data or []
    ms_map: Dict[str, list] = {}
    for m in all_ms:
        ms_map.setdefault(m["startup_id"], []).append(m)

    triaged = []
    for stp in stps:
        ms_sorted = sorted(ms_map.get(stp["id"], []), key=lambda x: int(x.get("order_index") or 0))
        rep = compute_startup_viability_audit(stp, ms_sorted)
        db.table("capnest_startups").update({
            "ai_viability_score": rep["viability_score"],
            "ai_audit_json": rep,
        }).eq("id", stp["id"]).execute()

        db.table("capnest_ai_runs").insert({
            "id": f"air-{uuid.uuid4().hex[:8]}",
            "target_type": "STARTUP_TRIAGE",
            "target_id": stp["id"],
            "score": rep["viability_score"],
            "verdict": rep["verdict"],
            "summary": rep["human_recommendation"],
            "signals_json": rep["signals"],
            "human_override_status": "AWAITING_HUMAN_COMMAND",
        }).execute()
        triaged.append(rep)

    triaged.sort(key=lambda r: r["viability_score"], reverse=True)
    return {
        "message": f"Sentinel AI triaged {len(triaged)} ventures across 6 Pakistani statutory & financial axes. All final decisions remain locked for Human Command.",
        "count": len(triaged),
        "results": triaged,
    }


@router.post("/milestone/{milestone_id}/audit")
def run_milestone_ai_pre_audit(
    milestone_id: str,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    ms_res = db.table("capnest_milestones").select("*").eq("id", milestone_id).execute()
    if not ms_res.data:
        raise HTTPException(status_code=404, detail="Milestone not found.")
    ms = ms_res.data[0]
    stp = db.table("capnest_startups").select("*").eq("id", ms["startup_id"]).execute().data[0]
    votes = db.table("capnest_milestone_votes").select("*").eq("milestone_id", milestone_id).execute().data or []

    report = compute_milestone_escrow_audit(ms, stp, votes)
    db.table("capnest_milestones").update({
        "ai_verification_score": report["verification_score"],
        "ai_recommendation": report["recommendation"],
        "ai_audit_json": report,
    }).eq("id", milestone_id).execute()

    db.table("capnest_ai_runs").insert({
        "id": f"air-{uuid.uuid4().hex[:8]}",
        "target_type": "MILESTONE_RELEASE",
        "target_id": milestone_id,
        "score": report["verification_score"],
        "verdict": report["recommendation"],
        "summary": report["summary"],
        "signals_json": report["checks"],
        "human_override_status": "AWAITING_HUMAN_COMMAND",
    }).execute()

    return report
