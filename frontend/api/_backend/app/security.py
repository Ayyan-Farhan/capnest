import hashlib
import hmac
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.config import (
    JWT_ALGORITHM,
    JWT_EXPIRE_MINUTES,
    JWT_SECRET_KEY,
    SMTP_FROM,
    SMTP_HOST,
    SMTP_PASSWORD,
    SMTP_PORT,
    SMTP_USER,
)
from app.database import get_db

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    iterations = 260000
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), iterations)
    return f"pbkdf2_sha256${iterations}${salt}${dk.hex()}"


def verify_password(plain_password: str, stored_hash: str) -> bool:
    try:
        scheme, iter_str, salt, hex_digest = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac(
            "sha256",
            plain_password.encode("utf-8"),
            salt.encode("utf-8"),
            int(iter_str),
        )
        return hmac.compare_digest(dk.hex(), hex_digest)
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=JWT_EXPIRE_MINUTES)
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def generate_otp_code() -> str:
    return str(secrets.randbelow(900000) + 100000)


def compute_audit_hash(payload_str: str) -> str:
    digest = hashlib.sha256(payload_str.encode("utf-8")).hexdigest()
    return f"sha256:{digest[:28]}"


def send_otp_email(recipient_email: str, full_name: str, otp_code: str, purpose: str = "verify_email") -> dict:
    """
    Attempts live TLS SMTP email delivery (e.g., Gmail App Password) when configured.
    Returns delivery metadata so the frontend knows whether real SMTP dispatched or sandbox relay was used.
    """
    subject = (
        f"{otp_code} is your CapNest verification code"
        if purpose == "verify_email"
        else f"{otp_code} — CapNest password recovery code"
    )

    if SMTP_USER and SMTP_PASSWORD:
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = SMTP_FROM or SMTP_USER
            msg["To"] = recipient_email
            msg.set_content(
                f"Assalam-o-Alaikum {full_name},\n\n"
                f"Your CapNest security verification code is: {otp_code}\n"
                f"This code expires in 15 minutes.\n\n"
                f"CapNest Technologies (Pvt.) Ltd. — Non-Custodial Venture Syndication Infrastructure"
            )
            with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=8) as server:
                server.starttls()
                server.login(SMTP_USER, SMTP_PASSWORD)
                server.send_message(msg)
            return {"sent_via_smtp": True, "channel": "gmail_smtp"}
        except Exception as exc:
            return {"sent_via_smtp": False, "channel": "sandbox_relay", "smtp_note": str(exc)}

    return {"sent_via_smtp": False, "channel": "sandbox_relay"}


def sanitize_user(user_row: dict) -> dict:
    if not user_row:
        return {}
    safe = {k: v for k, v in user_row.items() if k != "password_hash"}
    safe["escrow_balance"] = float(safe.get("escrow_balance") or 0)
    safe["annual_income_pkr"] = float(safe.get("annual_income_pkr") or 0)
    return safe


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in to CapNest.",
        )

    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid session token.")
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session has expired or is invalid. Please sign in again.",
        )

    db = get_db()
    res = db.table("capnest_users").select("*").eq("id", user_id).execute()
    if not res.data:
        raise HTTPException(status_code=401, detail="Account no longer exists.")

    return res.data[0]


def require_roles(*allowed_roles: str):
    def role_checker(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user.get("role") not in allowed_roles:
            roles_label = ", ".join(allowed_roles)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access restricted. Required role: {roles_label}.",
            )
        return current_user

    return role_checker
