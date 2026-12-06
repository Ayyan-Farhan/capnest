import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.database import get_db
from app.security import compute_audit_hash, get_current_user

router = APIRouter(prefix="/deals", tags=["Shark M&A Acquisition & Direct Founder-Investor Deal Room"])


class OpenDealRoomRequest(BaseModel):
    startup_id: str
    intent_type: str = "FULL_ACQUISITION"  # FULL_ACQUISITION | MAJORITY_BUYOUT | ANCHOR_LEAD_SYNDICATE | STRATEGIC_PILOT
    subject: str = Field(..., min_length=6)
    opening_message: str = Field(..., min_length=12)
    proposed_amount_pkr: Optional[float] = 0
    proposed_equity_pct: Optional[float] = 100.0
    accept_mutual_nda: bool = True


class PostDealMessageRequest(BaseModel):
    message_type: str = "MESSAGE"  # MESSAGE | FORMAL_OFFER | COUNTER_OFFER
    body: str = Field(..., min_length=4)
    offer_amount_pkr: Optional[float] = None
    offer_equity_pct: Optional[float] = None


class DealDecisionRequest(BaseModel):
    decision: str  # ACCEPTED_IN_ESCROW | DECLINED
    note: Optional[str] = None


def compute_tag_along_waterfall(stp: dict, offer_amount_pkr: float, offer_equity_pct: float) -> dict:
    """
    Ensures CapNest's micro-investors (from Rs. 500+) and Shark buyers work in 100% harmony:
    If a Shark acquires 100% (or majority) of an NIC startup, existing Single-Line Nominee SPV
    micro-investors receive automatic pro-rata Tag-Along payout via Partner-Bank Escrow!
    """
    implied_company_val = (
        (offer_amount_pkr / (offer_equity_pct / 100.0))
        if offer_equity_pct and offer_equity_pct > 0
        else float(stp.get("acquisition_ask_pkr") or stp.get("pre_money_valuation") or 80000000)
    )
    entry_val = float(stp.get("pre_money_valuation") or 50000000) + float(stp.get("funding_goal") or 10000000)
    gross_multiple = max(1.0, round(implied_company_val / max(1.0, entry_val), 2))
    # Net multiple after CapNest's ultra-low 2.5% carry on net gain only
    net_gain_per_1000 = max(0.0, (1000.0 * gross_multiple) - 1000.0)
    carry_per_1000 = round(net_gain_per_1000 * 0.025, 2)
    payout_per_1000_ticket = round(1000.0 + net_gain_per_1000 - carry_per_1000, 0)

    return {
        "implied_100pct_valuation_pkr": round(implied_company_val, 0),
        "entry_post_money_valuation_pkr": round(entry_val, 0),
        "spv_tag_along_gross_multiple": gross_multiple,
        "per_rs_1000_micro_investor_payout_pkr": payout_per_1000_ticket,
        "settlement_rail": "Meezan Bank Islamic Corporate M&A Escrow (Simultaneous SPV Tag-Along + Founder Payout)",
    }


@router.get("/rooms")
def list_my_deal_rooms(current_user: dict = Depends(get_current_user)):
    db = get_db()
    uid = current_user["id"]
    role = current_user["role"]

    rooms_q = db.table("capnest_deal_rooms").select("*").order("updated_at", desc=True)
    all_rooms = rooms_q.execute().data or []
    if role not in ("admin", "incubator"):
        all_rooms = [r for r in all_rooms if r["investor_id"] == uid or r["founder_id"] == uid]

    stps = {s["id"]: s for s in (db.table("capnest_startups").select("*").execute().data or [])}
    users = {u["id"]: u for u in (db.table("capnest_users").select("id, full_name, email, organization_name, role, city, investor_tier").execute().data or [])}
    msgs = db.table("capnest_deal_messages").select("*").order("created_at", desc=False).execute().data or []

    msgs_by_room: dict = {}
    for m in msgs:
        msgs_by_room.setdefault(m["deal_room_id"], []).append(m)

    enriched = []
    for r in all_rooms:
        stp = stps.get(r["startup_id"], {})
        rm_msgs = msgs_by_room.get(r["id"], [])
        enriched.append({
            **r,
            "startup": {
                "id": stp.get("id"),
                "name": stp.get("name"),
                "sector": stp.get("sector"),
                "city": stp.get("city"),
                "incubator_name": stp.get("incubator_name"),
                "incubator_verified": stp.get("incubator_verified"),
                "acquisition_ask_pkr": stp.get("acquisition_ask_pkr"),
                "monthly_revenue_pkr": stp.get("monthly_revenue_pkr"),
            },
            "investor": users.get(r["investor_id"], {}),
            "founder": users.get(r["founder_id"], {}),
            "message_count": len(rm_msgs),
            "last_message": rm_msgs[-1] if rm_msgs else None,
            "tag_along_waterfall": compute_tag_along_waterfall(
                stp,
                float(r.get("proposed_amount_pkr") or 0),
                float(r.get("proposed_equity_pct") or 100),
            ),
        })

    return {"rooms": enriched, "count": len(enriched)}


@router.get("/rooms/{room_id}")
def get_deal_room_detail(room_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    r_res = db.table("capnest_deal_rooms").select("*").eq("id", room_id).execute()
    if not r_res.data:
        raise HTTPException(status_code=404, detail="Deal room not found.")
    room = r_res.data[0]

    uid = current_user["id"]
    if current_user["role"] not in ("admin", "incubator") and uid not in (room["investor_id"], room["founder_id"]):
        raise HTTPException(status_code=403, detail="Access restricted to Mutual NDA signatories of this Deal Room.")

    stp = db.table("capnest_startups").select("*").eq("id", room["startup_id"]).execute().data[0]
    inv = db.table("capnest_users").select("id, full_name, email, organization_name, city, investor_tier").eq("id", room["investor_id"]).execute().data[0]
    fnd = db.table("capnest_users").select("id, full_name, email, organization_name, city").eq("id", room["founder_id"]).execute().data[0]
    msgs = (
        db.table("capnest_deal_messages")
        .select("*")
        .eq("deal_room_id", room_id)
        .order("created_at", desc=False)
        .execute()
        .data
        or []
    )

    return {
        "room": room,
        "startup": stp,
        "investor": inv,
        "founder": fnd,
        "messages": msgs,
        "tag_along_waterfall": compute_tag_along_waterfall(
            stp,
            float(room.get("proposed_amount_pkr") or 0),
            float(room.get("proposed_equity_pct") or 100),
        ),
    }


@router.post("/rooms")
def open_shark_or_direct_deal_room(
    req: OpenDealRoomRequest,
    current_user: dict = Depends(get_current_user),
):
    if not req.accept_mutual_nda:
        raise HTTPException(status_code=400, detail="You must execute the Mutual Digital Non-Disclosure Agreement (NDA) to open a Direct Deal Room.")
    if current_user.get("kyc_status") != "approved" and current_user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="NADRA CNIC & Pakistani IBAN KYC verification is required before opening a Shark Acquisition or Direct Founder Deal Room.",
        )

    db = get_db()
    stp_res = db.table("capnest_startups").select("*").eq("id", req.startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup not found.")
    stp = stp_res.data[0]

    if stp["founder_id"] == current_user["id"]:
        raise HTTPException(status_code=400, detail="Founders already manage this startup's incoming Deal Rooms from their Deal Desk.")

    room_id = f"dlr-{uuid.uuid4().hex[:8]}"
    now_iso = datetime.now(timezone.utc).isoformat()
    nda_hash = compute_audit_hash(f"nda:{room_id}:{current_user['id']}:{stp['founder_id']}:{now_iso}")

    offer_amt = round(float(req.proposed_amount_pkr or 0), 0)
    offer_eq = round(float(req.proposed_equity_pct or 100.0), 2)
    status_val = "TERM_SHEET_ISSUED" if offer_amt > 0 else "OPEN_NEGOTIATION"

    room_row = {
        "id": room_id,
        "startup_id": stp["id"],
        "investor_id": current_user["id"],
        "founder_id": stp["founder_id"],
        "intent_type": req.intent_type,
        "nda_signed": True,
        "nda_hash": nda_hash,
        "proposed_amount_pkr": int(offer_amt),
        "proposed_equity_pct": offer_eq,
        "spv_tag_along_protected": True,
        "status": status_val,
        "subject": req.subject.strip(),
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    db.table("capnest_deal_rooms").insert(room_row).execute()

    msg_type = "FORMAL_OFFER" if offer_amt > 0 else "MESSAGE"
    msg_row = {
        "id": f"dlm-{uuid.uuid4().hex[:8]}",
        "deal_room_id": room_id,
        "sender_id": current_user["id"],
        "sender_name": f"{current_user['full_name']} ({current_user.get('organization_name') or current_user['role'].title()})",
        "sender_role": current_user["role"],
        "message_type": msg_type,
        "body": req.opening_message.strip(),
        "offer_amount_pkr": int(offer_amt) if offer_amt > 0 else None,
        "offer_equity_pct": offer_eq if offer_amt > 0 else None,
        "created_at": now_iso,
    }
    db.table("capnest_deal_messages").insert(msg_row).execute()

    return {
        "message": "Mutual Digital NDA executed & Direct Founder Deal Room opened.",
        "room": room_row,
        "opening_message": msg_row,
    }


@router.post("/rooms/{room_id}/messages")
def post_deal_room_message(
    room_id: str,
    req: PostDealMessageRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    r_res = db.table("capnest_deal_rooms").select("*").eq("id", room_id).execute()
    if not r_res.data:
        raise HTTPException(status_code=404, detail="Deal room not found.")
    room = r_res.data[0]

    uid = current_user["id"]
    if current_user["role"] not in ("admin", "incubator") and uid not in (room["investor_id"], room["founder_id"]):
        raise HTTPException(status_code=403, detail="Not authorized to post in this Deal Room.")

    now_iso = datetime.now(timezone.utc).isoformat()
    offer_amt = int(round(float(req.offer_amount_pkr), 0)) if req.offer_amount_pkr and req.offer_amount_pkr > 0 else None
    offer_eq = round(float(req.offer_equity_pct), 2) if req.offer_equity_pct and req.offer_equity_pct > 0 else None

    msg_row = {
        "id": f"dlm-{uuid.uuid4().hex[:8]}",
        "deal_room_id": room_id,
        "sender_id": uid,
        "sender_name": f"{current_user['full_name']}",
        "sender_role": current_user["role"],
        "message_type": req.message_type,
        "body": req.body.strip(),
        "offer_amount_pkr": offer_amt,
        "offer_equity_pct": offer_eq,
        "created_at": now_iso,
    }
    db.table("capnest_deal_messages").insert(msg_row).execute()

    room_updates: dict = {"updated_at": now_iso}
    if offer_amt:
        room_updates["proposed_amount_pkr"] = offer_amt
        if offer_eq:
            room_updates["proposed_equity_pct"] = offer_eq
        room_updates["status"] = "COUNTERED" if req.message_type == "COUNTER_OFFER" else "TERM_SHEET_ISSUED"
    db.table("capnest_deal_rooms").update(room_updates).eq("id", room_id).execute()

    return {"message": "Sent to Deal Room.", "entry": msg_row}


@router.post("/rooms/{room_id}/decision")
def decide_deal_room_offer(
    room_id: str,
    req: DealDecisionRequest,
    current_user: dict = Depends(get_current_user),
):
    if req.decision not in ("ACCEPTED_IN_ESCROW", "DECLINED"):
        raise HTTPException(status_code=400, detail="Decision must be ACCEPTED_IN_ESCROW or DECLINED.")

    db = get_db()
    r_res = db.table("capnest_deal_rooms").select("*").eq("id", room_id).execute()
    if not r_res.data:
        raise HTTPException(status_code=404, detail="Deal room not found.")
    room = r_res.data[0]

    uid = current_user["id"]
    if uid not in (room["founder_id"], room["investor_id"]) and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only deal principals may accept or decline a Term Sheet.")

    now_iso = datetime.now(timezone.utc).isoformat()
    loi_ref = f"CN-MA-ESCROW-2026-{uuid.uuid4().hex[:6].upper()}"
    db.table("capnest_deal_rooms").update({
        "status": req.decision,
        "updated_at": now_iso,
    }).eq("id", room_id).execute()

    body_text = (
        f"TERM SHEET ACCEPTED INTO M&A ESCROW ({loi_ref}): PKR {int(room.get('proposed_amount_pkr') or 0):,} for "
        f"{float(room.get('proposed_equity_pct') or 100):.1f}% equity. Meezan Bank Tri-Party M&A Escrow & SPV Tag-Along Waterfall initiated. "
        f"{req.note or ''}".strip()
        if req.decision == "ACCEPTED_IN_ESCROW"
        else f"Term sheet declined by {current_user['full_name']}. {req.note or ''}".strip()
    )

    db.table("capnest_deal_messages").insert({
        "id": f"dlm-{uuid.uuid4().hex[:8]}",
        "deal_room_id": room_id,
        "sender_id": uid,
        "sender_name": current_user["full_name"],
        "sender_role": current_user["role"],
        "message_type": "ESCROW_LOI" if req.decision == "ACCEPTED_IN_ESCROW" else "MESSAGE",
        "body": body_text,
        "offer_amount_pkr": room.get("proposed_amount_pkr"),
        "offer_equity_pct": room.get("proposed_equity_pct"),
        "created_at": now_iso,
    }).execute()

    return {"message": body_text, "status": req.decision, "escrow_loi_reference": loi_ref if req.decision == "ACCEPTED_IN_ESCROW" else None}
