from contextlib import asynccontextmanager
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import APP_ENV, APP_NAME, FEE_SCHEDULE, PAKISTAN_INCUBATORS, SUPABASE_URL
from app.database import get_db
from app.routers import ai_agent, auth, deals, escrow_investments, fbr_launchpad, governance, kyc, startups
from app.seed import ensure_seed_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        ensure_seed_data()
    except Exception as exc:
        print(f"[CapNest Startup Seed Notice]: {exc}")
    yield


app = FastAPI(
    title="CapNest Production API v3.0 — Pakistan Venture Syndication, Sentinel AI & Milestone Escrow",
    description=(
        "Non-Custodial Partner-Bank Raast Escrow (from PKR 500+), Single-Line Nominee SPVs, "
        "Shark M&A Direct Deal Rooms, NADRA CNIC OCR + Live Biometrics, FBR Zero-to-Legal Launchpad, "
        "and Sentinel AI Human-in-the-Loop Governance."
    ),
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router = APIRouter(prefix="/api")


@api_router.get("/health")
def api_health():
    db_ok = False
    try:
        res = get_db().table("capnest_users").select("id").limit(1).execute()
        db_ok = res.data is not None
    except Exception:
        db_ok = False

    return {
        "status": "healthy" if db_ok else "degraded",
        "platform": APP_NAME,
        "version": "3.0.0",
        "environment": APP_ENV,
        "supabase_project_url": SUPABASE_URL,
        "database_connected": db_ok,
        "min_citizen_ticket_pkr": 500,
        "regulatory_architecture": {
            "custody_model": "Non-Custodial Partner-Bank Tri-Party Escrow (Zero SBP Deposit Taking)",
            "placement_model": "Single-Line Nominee SPV + Capped Direct Private Placement (SECP Sec. 2(49) <= 50 Cap Safe)",
            "shariah_models": ["Shirkat-ul-Aqd (Nominee SPV Equity)", "Diminishing Musharakah (Revenue-Share Buyback)"],
            "ai_governance_model": "CapNest Sentinel AI Triage & Escrow Pre-Audit (Strict Human-in-the-Loop Final Command)",
            "ma_buyout_model": "Mutual-NDA Shark Deal Room with Automatic SPV Micro-Investor Tag-Along Waterfall",
            "grant_synergy": "Ignite Pakistan Startup Fund (PSF) 30% Non-Dilutive Co-Grant Readiness",
        },
        "fee_schedule": FEE_SCHEDULE,
    }


@api_router.get("/ecosystem/incubators")
def get_pakistan_incubators():
    return {
        "incubators": PAKISTAN_INCUBATORS,
        "psf_grant_rules": {
            "program": "Pakistan Startup Fund (PSF) — Ignite / MoITT",
            "equity_free_grant_share_percent": 30,
            "private_syndicate_requirement_percent": 70,
            "eligibility": [
                "SECP Incorporated (Private) Limited company (< 10 years old)",
                "Active FBR Corporate Tax Filer (Form 181 NTN & ATL verified)",
                "Signed 70% Private Co-Investment Term Sheet / Escrowed Commitment (provided by CapNest Syndicate)",
            ],
        },
        "fee_schedule": FEE_SCHEDULE,
    }


api_router.include_router(auth.router)
api_router.include_router(kyc.router)
api_router.include_router(startups.router)
api_router.include_router(escrow_investments.router)
api_router.include_router(governance.router)
api_router.include_router(ai_agent.router)
api_router.include_router(deals.router)
api_router.include_router(fbr_launchpad.router)

app.include_router(api_router)


@app.get("/")
def root():
    return {
        "platform": "CapNest Technologies (Pvt.) Ltd.",
        "version": "3.0.0",
        "api_docs": "/docs",
        "health": "/api/health",
    }
