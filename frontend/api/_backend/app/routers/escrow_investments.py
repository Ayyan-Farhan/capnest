import secrets
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.config import FEE_SCHEDULE
from app.database import get_db
from app.routers.kyc import get_tier_limits
from app.security import compute_audit_hash, get_current_user, require_roles

router = APIRouter(tags=["Raast Partner-Bank Escrow, Investments & NestExchange"])


class GenerateVoucherRequest(BaseModel):
    amount_pkr: float = Field(..., ge=500, le=50000000)
    auto_settle_sandbox: bool = False
    raast_stan: Optional[str] = None


class SettleVoucherRequest(BaseModel):
    raast_stan: Optional[str] = None


class CreateInvestmentRequest(BaseModel):
    startup_id: str
    amount_pkr: float = Field(..., ge=500)
    preferred_structure: Optional[str] = "auto"  # auto | spv_nominee | direct_private_placement


class CreateSecondaryListingRequest(BaseModel):
    investment_id: str
    asking_price_pkr: float = Field(..., ge=500)


@router.get("/escrow/summary")
def get_escrow_summary(current_user: dict = Depends(get_current_user)):
    db = get_db()
    uid = current_user["id"]
    vouchers = (
        db.table("capnest_escrow_vouchers")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", desc=True)
        .execute()
        .data
        or []
    )
    txs = (
        db.table("capnest_transactions")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", desc=True)
        .limit(50)
        .execute()
        .data
        or []
    )

    return {
        "escrow_sub_ledger_balance_pkr": float(current_user.get("escrow_balance") or 0),
        "custodian_trust_bank": "Meezan Bank Limited — Islamic Corporate Escrow Trust (Non-Custodial Tri-Party Ledger)",
        "linked_iban": current_user.get("iban"),
        "linked_bank": current_user.get("bank_name"),
        "kyc_status": current_user.get("kyc_status"),
        "fee_schedule": FEE_SCHEDULE,
        "vouchers": vouchers,
        "transactions": txs,
    }


@router.post("/escrow/vouchers")
def generate_raast_escrow_voucher(
    req: GenerateVoucherRequest,
    current_user: dict = Depends(get_current_user),
):
    if not current_user.get("email_verified"):
        raise HTTPException(status_code=403, detail="Please verify your email address first.")
    if current_user.get("kyc_status") != "approved":
        raise HTTPException(
            status_code=403,
            detail="NADRA CNIC & Pakistani IBAN Title-Match KYC must be approved before generating a Partner-Bank Escrow deposit voucher.",
        )

    db = get_db()
    vch_id = f"vch-{uuid.uuid4().hex[:8]}"
    voucher_code = f"RAAST-PK-2026-{secrets.randbelow(900000) + 100000}"
    onebill_id = f"100928{secrets.randbelow(90000000000000) + 10000000000000}"
    now_iso = datetime.now(timezone.utc).isoformat()

    status_val = "settled" if req.auto_settle_sandbox else "pending_settlement"
    stan_val = (req.raast_stan or f"STAN-{secrets.randbelow(900000) + 100000}") if req.auto_settle_sandbox else None

    vch_row = {
        "id": vch_id,
        "user_id": current_user["id"],
        "voucher_code": voucher_code,
        "onebill_id": onebill_id,
        "amount_pkr": round(float(req.amount_pkr), 2),
        "sender_iban": current_user.get("iban"),
        "sender_bank": current_user.get("bank_name"),
        "escrow_trust_bank": "Meezan Bank Limited — Islamic Corporate Escrow Trust",
        "raast_stan": stan_val,
        "status": status_val,
        "settled_at": now_iso if req.auto_settle_sandbox else None,
    }
    db.table("capnest_escrow_vouchers").insert(vch_row).execute()

    new_balance = float(current_user.get("escrow_balance") or 0)
    if req.auto_settle_sandbox:
        new_balance += float(req.amount_pkr)
        db.table("capnest_users").update({"escrow_balance": new_balance}).eq("id", current_user["id"]).execute()
        tx_id = f"tx-{uuid.uuid4().hex[:8]}"
        db.table("capnest_transactions").insert({
            "id": tx_id,
            "user_id": current_user["id"],
            "type": "escrow_topup",
            "amount_pkr": round(float(req.amount_pkr), 2),
            "fee_pkr": 0,
            "direction": "credit",
            "reference": f"Raast / 1bill Partner-Bank Escrow Deposit · {voucher_code} ({stan_val})",
            "audit_hash": compute_audit_hash(f"{tx_id}:{current_user['id']}:{req.amount_pkr}:{stan_val}"),
        }).execute()

    return {
        "message": (
            "Raast 1LINK Escrow Transfer settled into Meezan Islamic Corporate Trust Sub-Ledger."
            if req.auto_settle_sandbox
            else "Raast / 1bill Escrow Payment Voucher generated. Pay from your verified IBAN and enter your Bank STAN reference to settle."
        ),
        "voucher": vch_row,
        "new_escrow_balance_pkr": new_balance,
    }


@router.post("/escrow/vouchers/{voucher_id}/settle")
def settle_raast_escrow_voucher(
    voucher_id: str,
    req: SettleVoucherRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    res = db.table("capnest_escrow_vouchers").select("*").eq("id", voucher_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Escrow voucher not found.")

    vch = res.data[0]
    if vch["user_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to settle this voucher.")
    if vch["status"] == "settled":
        raise HTTPException(status_code=400, detail="This Raast escrow voucher has already been settled.")

    stan_code = (req.raast_stan or "").strip() or f"STAN-{secrets.randbelow(900000) + 100000}"
    now_iso = datetime.now(timezone.utc).isoformat()

    db.table("capnest_escrow_vouchers").update({
        "status": "settled",
        "raast_stan": stan_code,
        "settled_at": now_iso,
    }).eq("id", voucher_id).execute()

    owner_res = db.table("capnest_users").select("escrow_balance").eq("id", vch["user_id"]).execute()
    current_bal = float(owner_res.data[0]["escrow_balance"] or 0)
    next_bal = current_bal + float(vch["amount_pkr"])
    db.table("capnest_users").update({"escrow_balance": next_bal}).eq("id", vch["user_id"]).execute()

    tx_id = f"tx-{uuid.uuid4().hex[:8]}"
    db.table("capnest_transactions").insert({
        "id": tx_id,
        "user_id": vch["user_id"],
        "type": "escrow_topup",
        "amount_pkr": float(vch["amount_pkr"]),
        "fee_pkr": 0,
        "direction": "credit",
        "reference": f"1LINK / Raast STAN Reconciled · {vch['voucher_code']} ({stan_code})",
        "audit_hash": compute_audit_hash(f"{tx_id}:{vch['user_id']}:{vch['amount_pkr']}:{stan_code}"),
    }).execute()

    return {
        "message": f"Voucher {vch['voucher_code']} reconciled with STAN {stan_code}. Funds credited to Partner-Bank Escrow sub-ledger.",
        "new_escrow_balance_pkr": next_bal,
    }


@router.post("/investments")
def create_escrow_investment(
    req: CreateInvestmentRequest,
    current_user: dict = Depends(require_roles("investor")),
):
    if not current_user.get("email_verified"):
        raise HTTPException(status_code=403, detail="Please verify your email address before investing.")
    if current_user.get("kyc_status") != "approved":
        raise HTTPException(
            status_code=403,
            detail="Approved NADRA CNIC & IBAN KYC is required before locking funds into startup escrow.",
        )

    db = get_db()
    stp_res = db.table("capnest_startups").select("*").eq("id", req.startup_id).execute()
    if not stp_res.data:
        raise HTTPException(status_code=404, detail="Startup deal room not found.")
    stp = stp_res.data[0]

    if stp["status"] != "active":
        raise HTTPException(status_code=400, detail=f"This venture is currently '{stp['status']}' and not accepting new syndicate commitments.")

    amount = round(float(req.amount_pkr), 2)
    min_inv = max(500.0, float(stp.get("min_investment") or 500))
    if amount < min_inv:
        raise HTTPException(status_code=400, detail=f"Minimum syndicate commitment for {stp['name']} is PKR {min_inv:,.0f}.")

    tier_limits = get_tier_limits(current_user.get("investor_tier") or "retail_spv")
    if amount > tier_limits["single_deal_max_pkr"]:
        raise HTTPException(
            status_code=400,
            detail=f"Your investor tier ({tier_limits['tier_label']}) caps single-venture exposure at PKR {tier_limits['single_deal_max_pkr']:,.0f}. Update income verification in KYC/Profile to unlock Eligible Angel limits.",
        )

    remaining_room = float(stp["funding_goal"]) - float(stp["amount_raised"])
    if amount > remaining_room:
        raise HTTPException(
            status_code=400,
            detail=f"Commitment exceeds remaining round allocation of PKR {remaining_room:,.0f}.",
        )

    avail_balance = float(current_user.get("escrow_balance") or 0)
    if avail_balance < amount:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient Partner-Bank Escrow sub-ledger balance (Available: PKR {avail_balance:,.0f}). Generate & settle a Raast Escrow Deposit Voucher first.",
        )

    # Determine SECP-Compliant Allocation Structure (Nominee SPV vs Direct Private Placement)
    existing_direct = (
        db.table("capnest_investments")
        .select("id")
        .eq("startup_id", req.startup_id)
        .eq("allocation_type", "direct_private_placement")
        .neq("status", "refunded")
        .execute()
        .data
        or []
    )
    if (
        req.preferred_structure == "direct_private_placement"
        and amount >= 500000
        and tier_limits["direct_cap_table_eligible"]
        and len(existing_direct) < int(stp.get("max_direct_slots") or 45)
    ):
        allocation_type = "direct_private_placement"
    else:
        allocation_type = "spv_nominee"

    equity_pct = round((amount / float(stp["funding_goal"])) * float(stp["equity_offered"]), 5)
    cert_no = f"CN-SPV-2026-{secrets.randbelow(90000) + 10000}"
    inv_id = f"inv-{uuid.uuid4().hex[:8]}"

    # Deduct from investor's unallocated Escrow sub-ledger -> Lock into Startup Escrow sub-ledger
    next_user_bal = avail_balance - amount
    db.table("capnest_users").update({"escrow_balance": next_user_bal}).eq("id", current_user["id"]).execute()

    next_raised = float(stp["amount_raised"]) + amount
    next_stp_status = "funded" if next_raised >= float(stp["funding_goal"]) else "active"
    db.table("capnest_startups").update({
        "amount_raised": next_raised,
        "status": next_stp_status,
    }).eq("id", req.startup_id).execute()

    inv_row = {
        "id": inv_id,
        "investor_id": current_user["id"],
        "startup_id": req.startup_id,
        "amount_pkr": amount,
        "orchestration_fee_pkr": 0,
        "equity_percent": equity_pct,
        "allocation_type": allocation_type,
        "certificate_no": cert_no,
        "payment_rail": f"Raast Partner-Bank Escrow ({current_user.get('bank_name') or '1LINK'})",
        "raast_ref": f"RAAST-LOCK-{secrets.randbelow(900000) + 100000}",
        "status": "escrow_active",
    }
    db.table("capnest_investments").insert(inv_row).execute()

    tx_id = f"tx-{uuid.uuid4().hex[:8]}"
    db.table("capnest_transactions").insert({
        "id": tx_id,
        "user_id": current_user["id"],
        "startup_id": req.startup_id,
        "type": "investment_lock",
        "amount_pkr": amount,
        "fee_pkr": 0,
        "direction": "debit",
        "reference": f"Escrow Locked · {stp['name']} ({cert_no})",
        "audit_hash": compute_audit_hash(f"{tx_id}:{current_user['id']}:{req.startup_id}:{amount}:{cert_no}"),
    }).execute()

    return {
        "message": f"PKR {amount:,.0f} locked in Tri-Party Milestone Escrow for {stp['name']}. Beneficial SPV Certificate {cert_no} issued.",
        "investment": inv_row,
        "new_escrow_balance_pkr": next_user_bal,
    }


@router.get("/investments/portfolio")
def get_investor_portfolio(current_user: dict = Depends(get_current_user)):
    db = get_db()
    uid = current_user["id"]
    invs = (
        db.table("capnest_investments")
        .select("*")
        .eq("investor_id", uid)
        .order("created_at", desc=True)
        .execute()
        .data
        or []
    )
    stps = db.table("capnest_startups").select("*").execute().data or []
    ms_all = db.table("capnest_milestones").select("*").execute().data or []
    votes_all = db.table("capnest_milestone_votes").select("*").eq("investor_id", uid).execute().data or []

    stp_map = {s["id"]: s for s in stps}
    ms_by_stp: dict = {}
    for m in ms_all:
        ms_by_stp.setdefault(m["startup_id"], []).append(m)
    voted_ms_ids = {v["milestone_id"]: v["vote"] for v in votes_all}

    enriched_invs = []
    total_committed = 0.0
    total_escrow_protected = 0.0
    total_deployed = 0.0

    for inv in invs:
        amt = float(inv["amount_pkr"])
        s = stp_map.get(inv["startup_id"], {})
        ms_list = sorted(ms_by_stp.get(inv["startup_id"], []), key=lambda x: int(x.get("order_index") or 0))
        approved_pct = sum(float(m["fund_percentage"]) for m in ms_list if m["status"] == "approved")

        if inv["status"] not in ("refunded", "transferred_secondary"):
            deployed = round(amt * (approved_pct / 100.0), 2)
            protected = max(0.0, amt - deployed)
            total_committed += amt
            total_deployed += deployed
            total_escrow_protected += protected
        else:
            deployed = 0.0
            protected = 0.0

        enriched_invs.append({
            **inv,
            "amount_pkr": amt,
            "equity_percent": float(inv["equity_percent"]),
            "deployed_pkr": deployed,
            "escrow_protected_pkr": protected,
            "startup": s,
            "milestones": [
                {**m, "my_vote": voted_ms_ids.get(m["id"])}
                for m in ms_list
            ],
        })

    fbr_filer = bool(current_user.get("fbr_filer", True))
    return {
        "summary": {
            "total_committed_pkr": total_committed,
            "escrow_protected_pkr": total_escrow_protected,
            "deployed_in_ventures_pkr": total_deployed,
            "available_escrow_balance_pkr": float(current_user.get("escrow_balance") or 0),
            "active_positions_count": len([i for i in invs if i["status"] not in ("refunded", "transferred_secondary")]),
            "fbr_filer": fbr_filer,
            "estimated_cgt_rate_percent": 15.0 if fbr_filer else 30.0,
            "syndicate_carry_percent": FEE_SCHEDULE["syndicate_profit_carry_percent"],
        },
        "investments": enriched_invs,
    }


@router.get("/investments/{investment_id}/certificate")
def get_investment_certificate(investment_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    inv_res = db.table("capnest_investments").select("*").eq("id", investment_id).execute()
    if not inv_res.data:
        raise HTTPException(status_code=404, detail="Certificate not found.")
    inv = inv_res.data[0]
    if inv["investor_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to view this certificate.")

    stp = db.table("capnest_startups").select("*").eq("id", inv["startup_id"]).execute().data[0]
    inv_user = db.table("capnest_users").select("full_name, cnic, iban, city, fbr_filer").eq("id", inv["investor_id"]).execute().data[0]

    return {
        "certificate_no": inv["certificate_no"],
        "issued_at": inv["created_at"],
        "investor_name": inv_user["full_name"],
        "investor_cnic": inv_user.get("cnic") or "Verified on File",
        "investor_iban": inv_user.get("iban") or "Verified 1LINK Rail",
        "startup_legal_name": stp.get("legal_entity_name") or stp["name"],
        "secp_cuin": stp.get("secp_cuin") or "Pending",
        "fbr_ntn": stp.get("fbr_ntn") or "On File",
        "spv_vehicle_code": stp.get("spv_vehicle_code"),
        "deal_instrument": stp.get("deal_instrument"),
        "shariah_certified": bool(stp.get("shariah_certified")),
        "amount_pkr": float(inv["amount_pkr"]),
        "equity_percent": float(inv["equity_percent"]),
        "allocation_type": inv["allocation_type"],
        "escrow_trustee": "Meezan Bank Limited — Islamic Corporate Escrow Trust",
        "carry_fee_note": f"{FEE_SCHEDULE['syndicate_profit_carry_percent']}% profit share ONLY on realized net profit; 0% annual management fee.",
        "audit_hash": compute_audit_hash(f"{inv['certificate_no']}:{inv['investor_id']}:{inv['startup_id']}:{inv['amount_pkr']}"),
    }


# --- NestExchange: Beneficial SPV Unit Secondary Liquidity Board ---

@router.get("/secondary/listings")
def list_secondary_market():
    db = get_db()
    rows = (
        db.table("capnest_secondary_listings")
        .select("*")
        .eq("status", "open")
        .order("created_at", desc=True)
        .execute()
        .data
        or []
    )
    stps = {s["id"]: s for s in (db.table("capnest_startups").select("*").execute().data or [])}
    users = {u["id"]: u["full_name"] for u in (db.table("capnest_users").select("id, full_name").execute().data or [])}

    enriched = []
    for r in rows:
        orig = float(r["original_amount_pkr"])
        ask = float(r["asking_price_pkr"])
        premium_pct = round(((ask - orig) / max(1.0, orig)) * 100.0, 1)
        enriched.append({
            **r,
            "original_amount_pkr": orig,
            "asking_price_pkr": ask,
            "equity_percent": float(r["equity_percent"]),
            "premium_discount_percent": premium_pct,
            "seller_name": users.get(r["seller_id"], "Verified SPV Member"),
            "startup": stps.get(r["startup_id"], {}),
            "transfer_fee_percent": FEE_SCHEDULE["secondary_transfer_fee_percent"],
        })
    return {"items": enriched}


@router.post("/secondary/listings")
def create_secondary_listing(
    req: CreateSecondaryListingRequest,
    current_user: dict = Depends(require_roles("investor")),
):
    db = get_db()
    inv_res = db.table("capnest_investments").select("*").eq("id", req.investment_id).execute()
    if not inv_res.data:
        raise HTTPException(status_code=404, detail="Investment position not found.")
    inv = inv_res.data[0]
    if inv["investor_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="You can only list your own SPV units.")
    if inv["allocation_type"] != "spv_nominee":
        raise HTTPException(status_code=400, detail="Only Nominee SPV beneficial units support instant digital transfer without SECP Form-3A refiling.")
    if inv["status"] in ("refunded", "transferred_secondary"):
        raise HTTPException(status_code=400, detail="This position is no longer active.")

    open_existing = (
        db.table("capnest_secondary_listings")
        .select("id")
        .eq("investment_id", req.investment_id)
        .eq("status", "open")
        .execute()
        .data
    )
    if open_existing:
        raise HTTPException(status_code=400, detail="This SPV unit already has an open listing on NestExchange.")

    listing_id = f"sec-{uuid.uuid4().hex[:8]}"
    row = {
        "id": listing_id,
        "investment_id": req.investment_id,
        "seller_id": current_user["id"],
        "startup_id": inv["startup_id"],
        "original_amount_pkr": float(inv["amount_pkr"]),
        "asking_price_pkr": round(float(req.asking_price_pkr), 2),
        "equity_percent": float(inv["equity_percent"]),
        "status": "open",
    }
    db.table("capnest_secondary_listings").insert(row).execute()
    return {"message": "Beneficial SPV unit listed on NestExchange.", "listing": row}


@router.post("/secondary/listings/{listing_id}/buy")
def buy_secondary_spv_unit(
    listing_id: str,
    current_user: dict = Depends(require_roles("investor")),
):
    if current_user.get("kyc_status") != "approved":
        raise HTTPException(status_code=403, detail="Approved NADRA CNIC & IBAN KYC required to acquire SPV units on NestExchange.")

    db = get_db()
    res = db.table("capnest_secondary_listings").select("*").eq("id", listing_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Listing not found.")
    listing = res.data[0]
    if listing["status"] != "open":
        raise HTTPException(status_code=400, detail="Listing is no longer open.")
    if listing["seller_id"] == current_user["id"]:
        raise HTTPException(status_code=400, detail="You cannot purchase your own secondary listing.")

    ask_price = float(listing["asking_price_pkr"])
    buyer_bal = float(current_user.get("escrow_balance") or 0)
    if buyer_bal < ask_price:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient Partner-Bank Escrow balance (Need PKR {ask_price:,.0f}, Available PKR {buyer_bal:,.0f}).",
        )

    fee = round(ask_price * (FEE_SCHEDULE["secondary_transfer_fee_percent"] / 100.0), 2)
    seller_net = round(ask_price - fee, 2)

    # Atomic Escrow Settlement: Debit Buyer -> Credit Seller -> Re-issue SPV Beneficial Unit
    db.table("capnest_users").update({"escrow_balance": buyer_bal - ask_price}).eq("id", current_user["id"]).execute()
    seller_row = db.table("capnest_users").select("escrow_balance").eq("id", listing["seller_id"]).execute().data[0]
    db.table("capnest_users").update({"escrow_balance": float(seller_row["escrow_balance"] or 0) + seller_net}).eq("id", listing["seller_id"]).execute()

    db.table("capnest_investments").update({"status": "transferred_secondary"}).eq("id", listing["investment_id"]).execute()

    new_cert = f"CN-SPV-2026-{secrets.randbelow(90000) + 10000}"
    new_inv = {
        "id": f"inv-{uuid.uuid4().hex[:8]}",
        "investor_id": current_user["id"],
        "startup_id": listing["startup_id"],
        "amount_pkr": float(listing["original_amount_pkr"]),
        "orchestration_fee_pkr": fee,
        "equity_percent": float(listing["equity_percent"]),
        "allocation_type": "spv_nominee",
        "certificate_no": new_cert,
        "payment_rail": "NestExchange Atomic SPV Escrow Swap",
        "raast_ref": f"NEX-SWAP-{secrets.randbelow(900000) + 100000}",
        "status": "escrow_active",
    }
    db.table("capnest_investments").insert(new_inv).execute()

    db.table("capnest_secondary_listings").update({
        "status": "sold",
        "buyer_id": current_user["id"],
        "sold_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", listing_id).execute()

    db.table("capnest_transactions").insert([
        {
            "id": f"tx-{uuid.uuid4().hex[:8]}",
            "user_id": current_user["id"],
            "startup_id": listing["startup_id"],
            "type": "secondary_buy",
            "amount_pkr": ask_price,
            "fee_pkr": 0,
            "direction": "debit",
            "reference": f"NestExchange SPV Unit Acquired · Cert {new_cert}",
            "audit_hash": compute_audit_hash(f"buy:{listing_id}:{current_user['id']}:{ask_price}"),
        },
        {
            "id": f"tx-{uuid.uuid4().hex[:8]}",
            "user_id": listing["seller_id"],
            "startup_id": listing["startup_id"],
            "type": "secondary_sell",
            "amount_pkr": seller_net,
            "fee_pkr": fee,
            "direction": "credit",
            "reference": f"NestExchange SPV Unit Sold (Net of 1% Transfer Fee)",
            "audit_hash": compute_audit_hash(f"sell:{listing_id}:{listing['seller_id']}:{seller_net}"),
        },
    ]).execute()

    return {
        "message": f"Beneficial SPV unit transferred! New Certificate {new_cert} issued with zero SECP cap-table friction.",
        "new_investment": new_inv,
    }
