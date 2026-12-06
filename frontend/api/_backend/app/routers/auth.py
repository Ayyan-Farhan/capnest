import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.config import DEMO_OTP_PREVIEW, detect_pakistan_bank
from app.database import get_db
from app.security import (
    create_access_token,
    generate_otp_code,
    get_current_user,
    hash_password,
    sanitize_user,
    send_otp_email,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication & Profile"])

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


class RegisterRequest(BaseModel):
    email: str
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=2)
    phone: Optional[str] = "+92-300-0000000"
    city: Optional[str] = "Islamabad"
    role: str = "investor"
    organization_name: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class VerifyEmailRequest(BaseModel):
    email: str
    otp_code: str = Field(..., min_length=6, max_length=6)


class ResendOtpRequest(BaseModel):
    email: str
    purpose: str = "verify_email"


class ResetPasswordRequest(BaseModel):
    email: str
    otp_code: str = Field(..., min_length=6, max_length=6)
    new_password: str = Field(..., min_length=8)


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    organization_name: Optional[str] = None
    annual_income_pkr: Optional[float] = None
    fbr_filer: Optional[bool] = None
    iban: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8)


@router.post("/register")
def register_user(req: RegisterRequest):
    email_clean = req.email.strip().lower()
    if not EMAIL_REGEX.match(email_clean):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    if req.role not in ("investor", "founder", "incubator"):
        raise HTTPException(
            status_code=400,
            detail="Self-registration supports Investor, Startup Founder, or Incubator Partner roles.",
        )

    db = get_db()
    existing = db.table("capnest_users").select("id").eq("email", email_clean).execute()
    if existing.data:
        raise HTTPException(status_code=409, detail="An account with this email already exists on CapNest.")

    user_id = f"usr-{uuid.uuid4().hex[:10]}"
    pw_hash = hash_password(req.password)
    user_record = {
        "id": user_id,
        "email": email_clean,
        "password_hash": pw_hash,
        "full_name": req.full_name.strip(),
        "phone": (req.phone or "").strip(),
        "city": (req.city or "Islamabad").strip(),
        "role": req.role,
        "email_verified": False,
        "kyc_status": "unsubmitted",
        "fbr_filer": True,
        "investor_tier": "retail_spv",
        "annual_income_pkr": 0,
        "risk_acknowledged": False,
        "organization_name": (req.organization_name or "").strip() or None,
        "escrow_balance": 0,
    }
    db.table("capnest_users").insert(user_record).execute()

    otp_code = generate_otp_code()
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
    db.table("capnest_email_otps").insert({
        "email": email_clean,
        "otp_code": otp_code,
        "purpose": "verify_email",
        "expires_at": expires_at,
        "used": False,
    }).execute()

    delivery = send_otp_email(email_clean, req.full_name.strip(), otp_code, "verify_email")
    token = create_access_token(user_id=user_id, email=email_clean, role=req.role)

    resp = {
        "message": "Account created. Please verify your 6-digit email verification code.",
        "access_token": token,
        "token_type": "bearer",
        "user": sanitize_user(user_record),
        "email_delivery": delivery,
    }
    if DEMO_OTP_PREVIEW and not delivery.get("sent_via_smtp"):
        resp["sandbox_otp_preview"] = otp_code
    return resp


@router.post("/login")
def login_user(req: LoginRequest):
    email_clean = req.email.strip().lower()
    db = get_db()
    res = db.table("capnest_users").select("*").eq("email", email_clean).execute()
    if not res.data:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    user = res.data[0]
    if not verify_password(req.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token(user_id=user["id"], email=user["email"], role=user["role"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": sanitize_user(user),
    }


@router.post("/verify-email")
def verify_email_otp(req: VerifyEmailRequest):
    email_clean = req.email.strip().lower()
    db = get_db()
    otp_rows = (
        db.table("capnest_email_otps")
        .select("*")
        .eq("email", email_clean)
        .eq("purpose", "verify_email")
        .eq("used", False)
        .order("id", desc=True)
        .limit(5)
        .execute()
    )
    if not otp_rows.data:
        raise HTTPException(status_code=400, detail="No active verification code found. Please request a new code.")

    latest = otp_rows.data[0]
    exp_dt = datetime.fromisoformat(latest["expires_at"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > exp_dt:
        raise HTTPException(status_code=400, detail="Verification code has expired. Please request a new 6-digit code.")

    if latest["otp_code"] != req.otp_code.strip():
        raise HTTPException(status_code=400, detail="Incorrect 6-digit verification code.")

    db.table("capnest_email_otps").update({"used": True}).eq("id", latest["id"]).execute()
    updated = (
        db.table("capnest_users")
        .update({"email_verified": True})
        .eq("email", email_clean)
        .execute()
    )
    if not updated.data:
        raise HTTPException(status_code=404, detail="User account not found.")

    return {
        "message": "Email verified successfully.",
        "user": sanitize_user(updated.data[0]),
    }


@router.post("/resend-otp")
def resend_email_otp(req: ResendOtpRequest):
    email_clean = req.email.strip().lower()
    db = get_db()
    user_res = db.table("capnest_users").select("*").eq("email", email_clean).execute()
    if not user_res.data:
        raise HTTPException(status_code=404, detail="No CapNest account registered under that email.")

    user = user_res.data[0]
    otp_code = generate_otp_code()
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
    db.table("capnest_email_otps").insert({
        "email": email_clean,
        "otp_code": otp_code,
        "purpose": req.purpose,
        "expires_at": expires_at,
        "used": False,
    }).execute()

    delivery = send_otp_email(email_clean, user["full_name"], otp_code, req.purpose)
    resp = {
        "message": "A fresh 6-digit verification code has been issued.",
        "email_delivery": delivery,
    }
    if DEMO_OTP_PREVIEW and not delivery.get("sent_via_smtp"):
        resp["sandbox_otp_preview"] = otp_code
    return resp


@router.post("/reset-password")
def reset_password_with_otp(req: ResetPasswordRequest):
    email_clean = req.email.strip().lower()
    db = get_db()
    otp_rows = (
        db.table("capnest_email_otps")
        .select("*")
        .eq("email", email_clean)
        .eq("purpose", "reset_password")
        .eq("used", False)
        .order("id", desc=True)
        .limit(5)
        .execute()
    )
    if not otp_rows.data:
        raise HTTPException(status_code=400, detail="No active password reset code found.")

    latest = otp_rows.data[0]
    exp_dt = datetime.fromisoformat(latest["expires_at"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > exp_dt:
        raise HTTPException(status_code=400, detail="Password reset code has expired.")
    if latest["otp_code"] != req.otp_code.strip():
        raise HTTPException(status_code=400, detail="Invalid 6-digit reset code.")

    db.table("capnest_email_otps").update({"used": True}).eq("id", latest["id"]).execute()
    new_hash = hash_password(req.new_password)
    db.table("capnest_users").update({"password_hash": new_hash, "email_verified": True}).eq("email", email_clean).execute()
    return {"message": "Password updated successfully. You may now sign in."}


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    db = get_db()
    uid = current_user["id"]
    role = current_user["role"]
    stats = {}

    if role == "investor":
        invs = db.table("capnest_investments").select("amount_pkr, status").eq("investor_id", uid).execute().data or []
        stats["active_investments_count"] = len([i for i in invs if i["status"] != "refunded"])
        stats["total_committed_pkr"] = sum(float(i["amount_pkr"]) for i in invs if i["status"] != "refunded")
    elif role == "founder":
        stps = db.table("capnest_startups").select("id, amount_raised, escrow_released, status").eq("founder_id", uid).execute().data or []
        stats["ventures_count"] = len(stps)
        stats["total_raised_pkr"] = sum(float(s["amount_raised"] or 0) for s in stps)
        stats["total_disbursed_pkr"] = sum(float(s["escrow_released"] or 0) for s in stps)

    return {
        "user": sanitize_user(current_user),
        "stats": stats,
    }


@router.put("/profile")
def update_profile(req: UpdateProfileRequest, current_user: dict = Depends(get_current_user)):
    db = get_db()
    updates = {}
    if req.full_name is not None and len(req.full_name.strip()) >= 2:
        updates["full_name"] = req.full_name.strip()
    if req.phone is not None:
        updates["phone"] = req.phone.strip()
    if req.city is not None:
        updates["city"] = req.city.strip()
    if req.organization_name is not None:
        updates["organization_name"] = req.organization_name.strip() or None
    if req.fbr_filer is not None:
        updates["fbr_filer"] = req.fbr_filer
    if req.annual_income_pkr is not None:
        inc = max(0.0, float(req.annual_income_pkr))
        updates["annual_income_pkr"] = inc
        if current_user.get("investor_tier") != "institutional":
            updates["investor_tier"] = "eligible_angel" if inc >= 5000000 else "retail_spv"
    if req.iban is not None and req.iban.strip():
        iban_clean = req.iban.replace(" ", "").upper()
        if not iban_clean.startswith("PK") or len(iban_clean) != 24:
            raise HTTPException(status_code=400, detail="Pakistani IBAN must start with PK and contain exactly 24 characters.")
        updates["iban"] = iban_clean
        updates["bank_name"] = detect_pakistan_bank(iban_clean)

    if not updates:
        return {"message": "No profile changes submitted.", "user": sanitize_user(current_user)}

    res = db.table("capnest_users").update(updates).eq("id", current_user["id"]).execute()
    return {
        "message": "Profile updated successfully.",
        "user": sanitize_user(res.data[0]),
    }


@router.post("/change-password")
def change_password(req: ChangePasswordRequest, current_user: dict = Depends(get_current_user)):
    if not verify_password(req.current_password, current_user.get("password_hash", "")):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    new_hash = hash_password(req.new_password)
    db = get_db()
    db.table("capnest_users").update({"password_hash": new_hash}).eq("id", current_user["id"]).execute()
    return {"message": "Password changed successfully."}
