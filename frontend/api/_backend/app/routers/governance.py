import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.config import FEE_SCHEDULE, PAKISTAN_INCUBATORS
from app.database import get_db
from app.security import compute_audit_hash, require_roles, sanitize_user

router = APIRouter(tags=["Dual-Key Milestones, Incubator Desk & Compliance Admin"])


class SubmitMilestoneProofRequest(BaseModel):
    proof_url: str = Field(..., min_length=6)
    proof_summary: str = Field(..., min_length=15)
    vendor_utilization_pkr: float = Field(default=0, ge=0)


class CastMilestoneVoteRequest(BaseModel):
    vote: str  # approve | dispute
    comment: Optional[str] = None


class IncubatorEndorseRequest(BaseModel):
    incubator_name: Optional[str] = None
    endorsement_note: str = Field(..., min_length=10)
    psf_grant_eligible: bool = True


class AdminReviewDecisionRequest(BaseModel):
    decision: str  # approve | reject
    reason: Optional[str] = None


class FreezeRefundRequest(BaseModel):
    reason: str = Field(..., min_length=8)


# --- 1. Milestone Proof Submission & Capital-Weighted Investor Governance ---

@router.post("/milestones/{milestone_id}/submit")
def submit_milestone_proof(
    milestone_id: str,
    req: SubmitMilestoneProofRequest,
    current_user: dict = Depends(require_roles("founder", "admin")),
):
    db = get_db()
    ms_res = db.table("capnest_milestones").select("*").eq("id", milestone_id).execute()
    if not ms_res.data:
        raise HTTPException(status_code=404, detail="Milestone not found.")
    ms = ms_res.data[0]

    stp = db.table("capnest_startups").select("*").eq("id", ms["startup_id"]).execute().data[0]
    if current_user["role"] == "founder" and stp["founder_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only this venture's founder can submit milestone proofs.")
    if ms["status"] == "approved":
        raise HTTPException(status_code=400, detail="Milestone tranche has already been approved and disbursed.")

    # NOTE: NEVER auto-release funds here! Moves strictly to 'submitted' for Dual-Key Investor Vote + Admin Escrow Sign-Off.
    updated = (
        db.table("capnest_milestones")
        .update({
            "status": "submitted",
            "proof_url": req.proof_url.strip(),
            "proof_summary": req.proof_summary.strip(),
            "vendor_utilization_pkr": round(float(req.vendor_utilization_pkr), 2),
            "rejection_reason": None,
            "submitted_at": datetime.now(timezone.utc).isoformat(),
        })
        .eq("id", milestone_id)
        .execute()
    )
    return {
        "message": "Milestone proof submitted. Now open for Capital-Weighted Syndicate Vote & Compliance Escrow Audit.",
        "milestone": updated.data[0],
    }


@router.post("/milestones/{milestone_id}/vote")
def vote_on_milestone(
    milestone_id: str,
    req: CastMilestoneVoteRequest,
    current_user: dict = Depends(require_roles("investor")),
):
    if req.vote not in ("approve", "dispute"):
        raise HTTPException(status_code=400, detail="Vote must be 'approve' or 'dispute'.")

    db = get_db()
    ms_res = db.table("capnest_milestones").select("*").eq("id", milestone_id).execute()
    if not ms_res.data:
        raise HTTPException(status_code=404, detail="Milestone not found.")
    ms = ms_res.data[0]
    if ms["status"] != "submitted":
        raise HTTPException(status_code=400, detail="Voting is only open on milestones in 'submitted' status.")

    invs = (
        db.table("capnest_investments")
        .select("amount_pkr, status")
        .eq("startup_id", ms["startup_id"])
        .eq("investor_id", current_user["id"])
        .execute()
        .data
        or []
    )
    active_weight = sum(float(i["amount_pkr"]) for i in invs if i["status"] not in ("refunded", "transferred_secondary"))
    if active_weight <= 0:
        raise HTTPException(status_code=403, detail="Only active syndicate backers of this startup may vote on its milestone tranches.")

    existing_vote = (
        db.table("capnest_milestone_votes")
        .select("*")
        .eq("milestone_id", milestone_id)
        .eq("investor_id", current_user["id"])
        .execute()
        .data
    )
    if existing_vote:
        db.table("capnest_milestone_votes").update({
            "vote": req.vote,
            "weight_pkr": active_weight,
            "comment": (req.comment or "").strip() or None,
        }).eq("id", existing_vote[0]["id"]).execute()
    else:
        db.table("capnest_milestone_votes").insert({
            "id": f"vote-{uuid.uuid4().hex[:8]}",
            "milestone_id": milestone_id,
            "startup_id": ms["startup_id"],
            "investor_id": current_user["id"],
            "vote": req.vote,
            "weight_pkr": active_weight,
            "comment": (req.comment or "").strip() or None,
        }).execute()

    # Recompute capital-weighted tallies
    all_votes = db.table("capnest_milestone_votes").select("*").eq("milestone_id", milestone_id).execute().data or []
    approve_w = sum(float(v["weight_pkr"]) for v in all_votes if v["vote"] == "approve")
    dispute_w = sum(float(v["weight_pkr"]) for v in all_votes if v["vote"] == "dispute")

    db.table("capnest_milestones").update({
        "approval_votes_weight": approve_w,
        "dispute_votes_weight": dispute_w,
    }).eq("id", milestone_id).execute()

    return {
        "message": f"Your capital-weighted '{req.vote}' vote (PKR {active_weight:,.0f} weight) has been recorded.",
        "approval_votes_weight": approve_w,
        "dispute_votes_weight": dispute_w,
    }


# --- 2. Incubator Partner Portal (NICs, NSTP, Air University BIC, Plan9, LUMS LCE) ---

@router.get("/incubator/dashboard")
def get_incubator_dashboard(current_user: dict = Depends(require_roles("incubator", "admin"))):
    db = get_db()
    stps = db.table("capnest_startups").select("*").order("created_at", desc=True).execute().data or []

    cohort_ventures = [s for s in stps if s.get("incubator_name") and s.get("incubator_name") != "Independent"]
    total_cohort_raised = sum(float(s.get("amount_raised") or 0) for s in cohort_ventures)
    psf_unlockable = sum(
        round(float(s.get("funding_goal") or 0) * 0.30, 0)
        for s in cohort_ventures
        if s.get("psf_grant_eligible")
    )

    return {
        "partner_user": sanitize_user(current_user),
        "incubators_registry": PAKISTAN_INCUBATORS,
        "metrics": {
            "cohort_ventures_count": len(cohort_ventures),
            "verified_cohorts_count": len([s for s in cohort_ventures if s.get("incubator_verified")]),
            "awaiting_endorsement_count": len([s for s in cohort_ventures if not s.get("incubator_verified")]),
            "total_private_capital_mobilized_pkr": total_cohort_raised,
            "ignite_psf_30pct_grant_pipeline_pkr": psf_unlockable,
        },
        "ventures": cohort_ventures,
    }


@router.post("/incubator/startups/{startup_id}/endorse")
def endorse_cohort_startup(
    startup_id: str,
    req: IncubatorEndorseRequest,
    current_user: dict = Depends(require_roles("incubator", "admin")),
):
    db = get_db()
    stp_res = db.table("capnest_startups").select("*").eq("id", startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup not found.")
    stp = stp_res.data[0]

    inc_name = (req.incubator_name or stp.get("incubator_name") or "NIC Islamabad").strip()
    updated = (
        db.table("capnest_startups")
        .update({
            "incubator_name": inc_name,
            "incubator_verified": True,
            "incubator_endorsement_note": req.endorsement_note.strip(),
            "psf_grant_eligible": req.psf_grant_eligible,
            "due_diligence_score": min(99, int(stp.get("due_diligence_score") or 85) + 6),
        })
        .eq("id", startup_id)
        .execute()
    )

    db.table("capnest_qa_updates").insert({
        "id": f"qa-{uuid.uuid4().hex[:8]}",
        "startup_id": startup_id,
        "author_id": current_user["id"],
        "author_name": f"{current_user['full_name']} ({inc_name})",
        "author_role": "incubator",
        "entry_type": "incubator_note",
        "content": f"Official Cohort Endorsement ({inc_name}): {req.endorsement_note.strip()}",
    }).execute()

    return {
        "message": f"{stp['name']} officially endorsed under {inc_name} Cohort Seal.",
        "startup": updated.data[0],
    }


# --- 3. Compliance & Escrow Operations Admin Command Center ---

@router.get("/admin/overview")
def get_admin_overview(current_user: dict = Depends(require_roles("admin"))):
    db = get_db()
    from app.routers.ai_agent import compute_milestone_escrow_audit, compute_startup_viability_audit

    users = db.table("capnest_users").select("*").order("created_at", desc=True).execute().data or []
    kyc_docs_list = db.table("capnest_kyc_documents").select("*").execute().data or []
    kyc_doc_map = {d["user_id"]: d for d in kyc_docs_list}

    startups = db.table("capnest_startups").select("*").order("created_at", desc=True).execute().data or []
    milestones = db.table("capnest_milestones").select("*").order("created_at", desc=True).execute().data or []
    all_votes = db.table("capnest_milestone_votes").select("*").execute().data or []
    investments = db.table("capnest_investments").select("*").execute().data or []
    vouchers = db.table("capnest_escrow_vouchers").select("*").order("created_at", desc=True).limit(25).execute().data or []
    txs = db.table("capnest_transactions").select("*").order("created_at", desc=True).limit(40).execute().data or []

    stp_map = {s["id"]: s for s in startups}
    ms_by_stp: dict = {}
    for m in milestones:
        ms_by_stp.setdefault(m["startup_id"], []).append(m)
    votes_by_ms: dict = {}
    for v in all_votes:
        votes_by_ms.setdefault(v["milestone_id"], []).append(v)

    pending_kyc = [
        {**sanitize_user(u), "kyc_documents": kyc_doc_map.get(u["id"])}
        for u in users
        if u.get("kyc_status") == "pending_review"
    ]
    pending_startups = [
        {**s, "ai_audit": compute_startup_viability_audit(s, ms_by_stp.get(s["id"], []))}
        for s in startups
        if s.get("status") in ("pending_review", "incorporation_pending")
    ]
    submitted_milestones = [
        {
            **m,
            "startup": stp_map.get(m["startup_id"], {}),
            "ai_escrow_audit": compute_milestone_escrow_audit(
                m, stp_map.get(m["startup_id"], {}), votes_by_ms.get(m["id"], [])
            ),
        }
        for m in milestones
        if m.get("status") == "submitted"
    ]

    total_escrow_committed = sum(float(s.get("amount_raised") or 0) for s in startups)
    total_escrow_disbursed = sum(float(s.get("escrow_released") or 0) for s in startups)
    total_platform_fees = sum(float(t.get("fee_pkr") or 0) for t in txs)

    return {
        "metrics": {
            "total_users": len(users),
            "kyc_approved_users": len([u for u in users if u.get("kyc_status") == "approved"]),
            "pending_kyc_count": len(pending_kyc),
            "pending_startups_count": len(pending_startups),
            "submitted_milestones_count": len(submitted_milestones),
            "active_startups_count": len([s for s in startups if s.get("status") == "active"]),
            "total_committed_pkr": total_escrow_committed,
            "total_held_in_escrow_pkr": max(0.0, total_escrow_committed - total_escrow_disbursed),
            "total_disbursed_pkr": total_escrow_disbursed,
            "total_orchestration_fees_pkr": total_platform_fees,
            "active_investments_count": len(investments),
        },
        "pending_kyc": pending_kyc,
        "pending_startups": pending_startups,
        "submitted_milestones": submitted_milestones,
        "all_startups": startups,
        "recent_vouchers": vouchers,
        "recent_transactions": txs,
    }


@router.post("/admin/kyc/{user_id}/review")
def admin_review_kyc(
    user_id: str,
    req: AdminReviewDecisionRequest,
    current_user: dict = Depends(require_roles("admin")),
):
    if req.decision not in ("approve", "reject"):
        raise HTTPException(status_code=400, detail="Decision must be 'approve' or 'reject'.")
    db = get_db()
    next_status = "approved" if req.decision == "approve" else "rejected"
    res = (
        db.table("capnest_users")
        .update({
            "kyc_status": next_status,
            "kyc_rejection_reason": None if next_status == "approved" else (req.reason or "Incomplete NADRA/IBAN verification."),
        })
        .eq("id", user_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"message": f"User KYC marked as {next_status}.", "user": sanitize_user(res.data[0])}


@router.post("/admin/startups/{startup_id}/review")
def admin_review_startup(
    startup_id: str,
    req: AdminReviewDecisionRequest,
    current_user: dict = Depends(require_roles("admin")),
):
    if req.decision not in ("approve", "reject"):
        raise HTTPException(status_code=400, detail="Decision must be 'approve' or 'reject'.")
    db = get_db()
    stp_res = db.table("capnest_startups").select("*").eq("id", startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup not found.")
    stp = stp_res.data[0]

    if req.decision == "approve" and stp.get("incorporation_status") != "pvt_ltd_registered":
        raise HTTPException(
            status_code=400,
            detail="Cannot activate deal room until SECP (Private) Limited 7-digit CUIN & Corporate IBAN are filed.",
        )

    next_status = "active" if req.decision == "approve" else "rejected"
    res = (
        db.table("capnest_startups")
        .update({
            "status": next_status,
            "rejection_reason": None if next_status == "active" else (req.reason or "Did not pass SECP/Shariah due diligence."),
        })
        .eq("id", startup_id)
        .execute()
    )
    return {"message": f"Venture '{stp['name']}' status updated to {next_status}.", "startup": res.data[0]}


@router.post("/admin/milestones/{milestone_id}/release")
def admin_release_or_reject_milestone(
    milestone_id: str,
    req: AdminReviewDecisionRequest,
    current_user: dict = Depends(require_roles("admin")),
):
    if req.decision not in ("approve", "reject"):
        raise HTTPException(status_code=400, detail="Decision must be 'approve' or 'reject'.")

    db = get_db()
    ms_res = db.table("capnest_milestones").select("*").eq("id", milestone_id).execute()
    if not ms_res.data:
        raise HTTPException(status_code=404, detail="Milestone not found.")
    ms = ms_res.data[0]
    if ms["status"] != "submitted":
        raise HTTPException(status_code=400, detail="Only 'submitted' milestones can be adjudicated.")

    stp = db.table("capnest_startups").select("*").eq("id", ms["startup_id"]).execute().data[0]

    if req.decision == "reject":
        updated = (
            db.table("capnest_milestones")
            .update({
                "status": "rejected",
                "rejection_reason": req.reason or "Proof package requires third-party tax invoices / KPI verification.",
            })
            .eq("id", milestone_id)
            .execute()
        )
        return {"message": "Milestone proof rejected. Funds remain safely locked in Partner-Bank Escrow.", "milestone": updated.data[0]}

    # Check Soft-Cap Protection before releasing bank escrow tranche!
    raised = float(stp["amount_raised"] or 0)
    soft_cap_pkr = float(stp["funding_goal"]) * (float(stp.get("soft_cap_percent") or 80) / 100.0)
    if raised < soft_cap_pkr:
        raise HTTPException(
            status_code=400,
            detail=f"Soft-Cap Escrow Protection Active: {stp['name']} has raised PKR {raised:,.0f}, below its soft-cap threshold of PKR {soft_cap_pkr:,.0f}. Tranches cannot disburse until soft-cap is met.",
        )

    gross_tranche = round(raised * (float(ms["fund_percentage"]) / 100.0), 2)
    available_escrow = max(0.0, raised - float(stp["escrow_released"] or 0))
    gross_tranche = min(gross_tranche, available_escrow)

    orch_fee = round(gross_tranche * (FEE_SCHEDULE["tranche_orchestration_fee_percent"] / 100.0), 2)
    net_disbursement = round(gross_tranche - orch_fee, 2)

    # Update Milestone -> Update Startup Escrow Released -> Credit Founder Corporate Payout Ledger -> Audit Log
    now_iso = datetime.now(timezone.utc).isoformat()
    db.table("capnest_milestones").update({
        "status": "approved",
        "approved_at": now_iso,
        "human_final_decision_by": f"{current_user['full_name']} ({current_user['email']})",
        "human_decision_notes": (req.reason or "Human Compliance Officer verified Sentinel AI dossier & backer votes.").strip(),
    }).eq("id", milestone_id).execute()

    db.table("capnest_startups").update({
        "escrow_released": float(stp["escrow_released"] or 0) + gross_tranche,
    }).eq("id", stp["id"]).execute()

    founder_row = db.table("capnest_users").select("escrow_balance").eq("id", stp["founder_id"]).execute().data[0]
    db.table("capnest_users").update({
        "escrow_balance": float(founder_row["escrow_balance"] or 0) + net_disbursement,
    }).eq("id", stp["founder_id"]).execute()

    tx_id = f"tx-{uuid.uuid4().hex[:8]}"
    db.table("capnest_transactions").insert({
        "id": tx_id,
        "user_id": stp["founder_id"],
        "startup_id": stp["id"],
        "type": "tranche_release",
        "amount_pkr": net_disbursement,
        "fee_pkr": orch_fee,
        "direction": "credit",
        "reference": f"Dual-Key Tranche Released · {stp['name']} ({ms['title']}) to {stp.get('corporate_iban') or 'Corporate IBAN'}",
        "audit_hash": compute_audit_hash(f"{tx_id}:{stp['id']}:{milestone_id}:{net_disbursement}:{orch_fee}"),
    }).execute()

    return {
        "message": f"Disbursed PKR {net_disbursement:,.0f} to {stp['name']} Corporate IBAN (1.5% Orchestration Fee: PKR {orch_fee:,.0f}).",
        "gross_tranche_pkr": gross_tranche,
        "orchestration_fee_pkr": orch_fee,
        "net_disbursed_pkr": net_disbursement,
    }


@router.post("/admin/startups/{startup_id}/freeze-refund")
def admin_emergency_escrow_freeze_and_refund(
    startup_id: str,
    req: FreezeRefundRequest,
    current_user: dict = Depends(require_roles("admin")),
):
    db = get_db()
    stp_res = db.table("capnest_startups").select("*").eq("id", startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup not found.")
    stp = stp_res.data[0]
    if stp["status"] == "frozen_refunded":
        raise HTTPException(status_code=400, detail="Escrow has already been frozen and refunded for this startup.")

    raised = float(stp["amount_raised"] or 0)
    released = float(stp["escrow_released"] or 0)
    unreleased_pool = max(0.0, raised - released)
    unreleased_ratio = (unreleased_pool / raised) if raised > 0 else 0.0

    invs = (
        db.table("capnest_investments")
        .select("*")
        .eq("startup_id", startup_id)
        .execute()
        .data
        or []
    )
    active_invs = [i for i in invs if i["status"] not in ("refunded", "transferred_secondary")]

    refunded_total = 0.0
    for inv in active_invs:
        inv_amt = float(inv["amount_pkr"])
        refund_amt = round(inv_amt * unreleased_ratio, 2)
        if refund_amt > 0:
            u_row = db.table("capnest_users").select("escrow_balance").eq("id", inv["investor_id"]).execute().data[0]
            db.table("capnest_users").update({
                "escrow_balance": float(u_row["escrow_balance"] or 0) + refund_amt,
            }).eq("id", inv["investor_id"]).execute()

            tx_id = f"tx-{uuid.uuid4().hex[:8]}"
            db.table("capnest_transactions").insert({
                "id": tx_id,
                "user_id": inv["investor_id"],
                "startup_id": startup_id,
                "type": "pro_rata_refund",
                "amount_pkr": refund_amt,
                "fee_pkr": 0,
                "direction": "credit",
                "reference": f"Emergency Escrow Kill-Switch Pro-Rata Refund · {stp['name']} ({req.reason.strip()})",
                "audit_hash": compute_audit_hash(f"refund:{tx_id}:{inv['investor_id']}:{refund_amt}"),
            }).execute()
            refunded_total += refund_amt

        db.table("capnest_investments").update({"status": "refunded"}).eq("id", inv["id"]).execute()

    db.table("capnest_startups").update({
        "status": "frozen_refunded",
        "rejection_reason": f"Escrow Frozen & Unreleased Principal Refunded: {req.reason.strip()}",
    }).eq("id", startup_id).execute()

    db.table("capnest_milestones").update({"status": "frozen"}).eq("startup_id", startup_id).neq("status", "approved").execute()

    return {
        "message": f"Emergency Escrow Kill-Switch executed. PKR {refunded_total:,.0f} in unreleased escrow returned pro-rata to {len(active_invs)} investors with 0% fee.",
        "refunded_total_pkr": refunded_total,
        "investors_refunded": len(active_invs),
    }
