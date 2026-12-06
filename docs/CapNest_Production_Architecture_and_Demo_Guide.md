# CapNest v3.0 — Production Architecture, Legal Grounding & Live Evaluation Guide

**Live Production Deployment (Vercel):** `https://hackathon-qmtg.vercel.app`  
**Cloud Database & Storage:** Supabase PostgreSQL + Storage (`rzwmfwzhfoqjdycfmxyf`)  
**API Engine:** FastAPI v3.0 (`/api/health` · `/api/startups` · `/api/kyc/*` · `/api/deals/*` · `/api/agent/*` · `/api/fbr/*`)

---

## 1. Executive Summary & Design Philosophy

**CapNest** transforms early-stage startup backing in Pakistan into a legally grounded, Shariah-screened, non-custodial venture syndication, **Shark M&A buyout**, and **Dual-Key Milestone Escrow** ecosystem:

1. **Restored & Elevated NayaCapital Visual DNA**:
   - **Typography**: `Playfair Display` (editorial display serif), `DM Sans` (precision UI), and `JetBrains Mono` (`tabular-nums` financial metrics).
   - **High-Contrast Palette**: Sunlit Gold-Mint Hero Mesh (`#FEFCE8 -> #F0FDF4`), Brand Emerald (`#16A34A` / `#22C55E`), Deep Forest Surfaces (`#052E16` / `#031D0F`), and Sovereign Gold (`#FACC15` / `#CA8A04`) — engineered with custom 60fps HTML5 3D `SovereignGyroscope` canvas physics and tactile micro-interactions.
2. **Adoptable Citizen Micro-Tickets (`Rs 500`–`Rs 1,000`) + Asymmetric UX**:
   - **Frictionless for Investors**: 1-tap `Rs 500`, `Rs 1,000`, `Rs 2,500`, `Rs 5,000`, `Rs 25,000` micro-commitments with `0%` deposit fee, `0%` annual management fee, and `2.5%` profit carry strictly on net realized gain.
   - **Strict & Overflow-Free for Startups**: 4-step gated onboarding wizard enforcing 7-digit SECP CUIN, 7-digit FBR Corporate NTN (Form 181), 24-char Corporate Islamic IBAN, PSEB Startup Cert, ICAP Statutory Auditor (Form-29), and milestone tranches summing strictly to `100%`.

---

## 2. End-to-End KYC, FBR & Statutory Architecture

### A. Smart CNIC Upload + WebAssembly OCR + Live Camera Selfie (`/kyc`)
- **CNIC Front & Back Upload + Live OCR**: Runs client-side `tesseract.js` WebAssembly OCR with laser scan beam + `POST /api/kyc/ocr-analyze` to extract 13-digit NADRA CNIC, holder name, DOB/expiry, NADRA District/Province code, and FBR Individual NTN (`13-digit CNIC = Individual NTN`). Includes a 1-click **"Generate Sample Smart CNIC (Test Live OCR)"** canvas generator for instant testing.
- **Live Biometric Selfie ("Live Picture")**: Real WebRTC `getUserMedia` camera viewfinder with oval face guide, luminance/liveness frame scoring, and mobile camera capture support.
- **Official Government Registry Verification**: Direct cross-verification links to `iris.fbr.gov.pk`, `e.fbr.gov.pk`, SMS `ATL <CNIC>` to `9966`, `leap.secp.gov.pk`, and `id.nadra.gov.pk`.

### B. Startup "From Stage Zero to Audited Company" Studio (`/fbr-launchpad`)
- Interactive 5-Stage Pakistani Legal & Tax Pathway:
  1. **SECP eZfile `(Private) Limited` Incorporation** (`leap.secp.gov.pk` -> 7-Digit CUIN, Form-II, MOA, AOA).
  2. **Corporate Bank / Islamic Escrow Account** (`24-char PK IBAN` + Bank Maintenance Certificate).
  3. **FBR IRIS 2.0 Form 181 Corporate NTN & Active Taxpayer List (ATL)** (Board Resolution appointing Principal Officer + Form 114 / Sec. 182A ATL rules).
  4. **PSEB Startup Registration & NIC Cohort Seal** (Unlocks `0.25%` export tax regime + **Ignite PSF 30% equity-free matching grant**).
  5. **ICAP Chartered Accountant Appointment (Form-29, Sec. 246)** & Annual Statutory Audit.
- Includes an **Instant Printable Statutory Pack Builder** that generates customized Pakistani Board Resolutions and SECP/ICAP schedules on demand.

---

## 3. Direct Investor <-> Founder Communication & "Shark" Buyout Desk (`/deals`)

- **NIC Graduate Acquisition Pipeline**: Corporate VCs, industrial groups, and overseas Pakistani "Sharks" can execute a cryptographic **SHA-256 Mutual Digital NDA**, message founders directly, and submit structured **100% Full Buyout**, **Majority (51%+)**, or **Lead Anchor** term sheets.
- **Automatic SPV Micro-Investor Tag-Along Waterfall**: Every Shark acquisition offer automatically computes the pro-rata Tag-Along payout per `Rs 1,000` micro-investor ticket, settled simultaneously through Meezan Bank Islamic Corporate M&A Escrow so citizen micro-investors are never diluted or bypassed.

---

## 4. CapNest Sentinel AI + Strict Human-in-the-Loop Escrow Command

- **Scalable to 1,000,000+ Startups**: `CapNest Sentinel AI v3.0` (`app/routers/ai_agent.py`) evaluates every startup across **6 Ground-Truth Pakistani Axes** (*SECP/FBR/PSEB/ICAP Statutory Completeness*, *Revenue & Valuation Realism*, *Burn Multiple & Runway*, *AAOIFI Shariah Ratios*, *NIC & Ignite PSF Leverage*, and *Milestone KPI Specificity*) and pre-audits milestone disbursement proofs (*Soft-Cap Lock*, *HTTPS GST Tax Invoice Proof*, *Capital-Weighted Backer Vote Consensus*, and *Corporate IBAN Check*).
- **Strict Human Final Command**: By hard architectural rule (`human_override_status = AWAITING_HUMAN_COMMAND`), Sentinel AI **cannot** approve KYC, activate listings, or release bank wires. Only a verified Human Compliance & Escrow Officer (`admin@capnest.pk`) holds the final command button, recording `human_final_decision_by` and `human_decision_notes` immutably.

---

## 5. Demo Accounts (Password for All: `CapNest@2026`)

| Role | Email | Profile & Ready-to-Test Scenarios |
|---|---|---|
| **Citizen / Shark Investor** | `investor@capnest.pk` | *Bilal Tariq* — KYC Approved, `Rs 485,000` Escrow Balance, active Shark Buyout Deal Room (`ZaraiSense`) |
| **Retail Micro-Backer** | `sara.malik@capnest.pk` | *Sara Malik* — KYC Approved, test `Rs 500`–`Rs 1,000` 1-tap SPV investing & NestExchange secondary units |
| **Pending KYC User** | `hamza.khalid@capnest.pk` | *Hamza Khalid* — Appears in Admin KYC OCR & Live Selfie review queue |
| **Startup Founder** | `founder@capnest.pk` | *Dr. Zoya Sikandar* — `ZaraiSense` (NIC Islamabad Graduate) + `KhyberSolar`, respond to Shark buyout offers |
| **NIC / BIC Director** | `incubator@capnest.pk` | *Tariq Mahmood* — Issue official NIC/BIC cohort endorsements & Ignite PSF 30% grant eligibility seals |
| **Human Escrow Admin** | `admin@capnest.pk` | *Amina Qureshi* — Run Sentinel AI Batch Triage, inspect KYC OCR/Selfies, & execute Human Final Escrow Release |
