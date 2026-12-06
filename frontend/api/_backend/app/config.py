import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

APP_NAME = os.getenv("APP_NAME", "CapNest")
APP_ENV = os.getenv("APP_ENV", "production")
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://rzwmfwzhfoqjdycfmxyf.supabase.co")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "capnest-pk-sovereign-syndicate-hs256-secret-2026-prod")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "10080"))
DEMO_OTP_PREVIEW = os.getenv("DEMO_OTP_PREVIEW", "true").lower() == "true"

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", "CapNest Verification <no-reply@capnest.pk>")

# Ground-Truth Ultra-Low CapNest Fee Schedule
FEE_SCHEDULE = {
    "startup_onboarding_standard_pkr": 15000,
    "startup_onboarding_incubator_pkr": 7500,  # 50% subsidized for verified NIC / University BIC alumni
    "tranche_orchestration_fee_percent": 1.5,  # Deducted ONLY upon milestone-verified bank tranche disbursement
    "syndicate_profit_carry_percent": 2.5,     # Charged ONLY on net realized investor profit at exit/buyback
    "secondary_transfer_fee_percent": 1.0,     # Flat SPV beneficial unit transfer fee on NestExchange
    "investor_deposit_fee_percent": 0.0,       # Zero fee to fund Raast / 1bill Partner-Bank Escrow sub-ledger
    "annual_management_fee_percent": 0.0,      # Zero annual drag on retail or angel backers
}

# Pakistani 4-Letter IBAN Bank Identifier Registry (SBP / 1LINK Standard)
PAKISTAN_BANK_CODES = {
    "MEZN": "Meezan Bank Limited (Islamic)",
    "FAYS": "Faysal Bank Limited (Islamic)",
    "BKIP": "BankIslami Pakistan Limited",
    "DUBI": "Dubai Islamic Bank Pakistan",
    "ALBAR": "Al Baraka Bank Pakistan",
    "HABB": "Habib Bank Limited (HBL)",
    "UNIL": "United Bank Limited (UBL)",
    "ALFH": "Bank Alfalah Limited",
    "MUCB": "MCB Bank Limited",
    "BAHL": "Bank AL Habib Limited",
    "ASCMP": "Askari Bank Limited",
    "ASCM": "Askari Bank Limited",
    "ABPA": "Allied Bank Limited (ABL)",
    "NBPB": "National Bank of Pakistan (NBP)",
    "NBPA": "National Bank of Pakistan (NBP)",
    "JSBL": "JS Bank Limited",
    "NAYA": "NayaPay (SBP Licensed EMI)",
    "SADA": "SadaPay (SBP Licensed EMI)",
    "JCMA": "Mobilink Microfinance Bank (JazzCash)",
    "TMFB": "Easypaisa / Telenor Microfinance Bank",
    "SCBL": "Standard Chartered Bank Pakistan",
}

# Verified Pakistan Incubation & Innovation Ecosystem Registry (2026)
PAKISTAN_INCUBATORS = [
    {
        "id": "nic-islamabad",
        "name": "NIC Islamabad",
        "operator": "Ignite / MoITT",
        "city": "Islamabad",
        "focus": "AI, FinTech, HealthTech, DeepTech & GovTech",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "nstp-nust",
        "name": "NSTP (NUST Islamabad)",
        "operator": "National Science & Technology Park",
        "city": "Islamabad",
        "focus": "DeepTech, MedTech, Defense, AgriTech & Smart Systems",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "au-bic-islamabad",
        "name": "Air University BIC",
        "operator": "Air University ORIC / HEC BIC",
        "city": "Islamabad",
        "focus": "Aerospace, CyberSecurity, CleanTech, Robotics & SaaS",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "nic-lahore",
        "name": "NIC Lahore",
        "operator": "Ignite / LUMS Consortium",
        "city": "Lahore",
        "focus": "B2B SaaS, EdTech, E-Commerce & Enterprise AI",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "nic-karachi",
        "name": "NIC Karachi",
        "operator": "Ignite / LMKT Consortium",
        "city": "Karachi",
        "focus": "FinTech, Logistics, Retail OS & Maritime Supply Chain",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "nic-peshawar",
        "name": "NIC Peshawar",
        "operator": "Ignite / MoITT",
        "city": "Peshawar",
        "focus": "Clean Energy, Cold-Chain AgriTech & Cross-Border Trade",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "nic-sialkot",
        "name": "NIC Sialkot",
        "operator": "Ignite / Mobilink Bank Consortium",
        "city": "Sialkot",
        "focus": "Surgical MedTech, Sports Tech & Export Manufacturing",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "nic-faisalabad",
        "name": "NIC Faisalabad",
        "operator": "Ignite / AgriTech Hub",
        "city": "Faisalabad",
        "focus": "Precision Agriculture, Textile Tech & Bio-Inputs",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "plan9-pitb",
        "name": "Plan9 (PITB)",
        "operator": "Punjab Information Technology Board",
        "city": "Lahore",
        "focus": "CivicTech, Consumer Digital & Cloud SaaS",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "lums-lce",
        "name": "LUMS Center for Entrepreneurship",
        "operator": "LUMS",
        "city": "Lahore",
        "focus": "Climate, Health, FinTech & Scalable Ventures",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
    {
        "id": "katalyst-labs",
        "name": "Katalyst Labs",
        "operator": "Private Accelerator (Women & Founder-Led)",
        "city": "Karachi",
        "focus": "High-Growth Ventures & Women-Led Startups",
        "onboarding_fee_pkr": 7500,
        "psf_fast_track": True,
    },
]

def detect_pakistan_bank(iban: str) -> str:
    cleaned = (iban or "").replace(" ", "").upper()
    if len(cleaned) >= 8 and cleaned.startswith("PK"):
        bank_code = cleaned[4:8]
        return PAKISTAN_BANK_CODES.get(bank_code, f"1LINK Member Bank ({bank_code})")
    return "Pakistani Commercial / Islamic Bank"
