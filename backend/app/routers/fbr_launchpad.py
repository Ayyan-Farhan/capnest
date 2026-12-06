from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.security import compute_audit_hash

router = APIRouter(prefix="/fbr", tags=["Startup Zero-to-Legal SECP, FBR & Statutory Audit Launchpad"])

ZERO_TO_LEGAL_STAGES = [
    {
        "stage": 1,
        "code": "SECP_PVT_LTD",
        "title": "SECP eZfile (Private) Limited Incorporation",
        "authority": "Securities & Exchange Commission of Pakistan (SECP)",
        "portal_url": "https://leap.secp.gov.pk",
        "est_timeline": "2–4 Working Days",
        "est_govt_fee_pkr": 4200,
        "why_mandatory": (
            "Sole proprietorships, AOPs, and Single-Member Companies (SMCs) cannot legally issue multi-investor "
            "equity shares or Nominee SPV seats under Section 2(49) of the Companies Act 2017."
        ),
        "required_inputs": [
            "3 proposed company names for Name Availability Search",
            "CNIC copies + mobile/email of minimum 2 Directors / Subscribers",
            "Memorandum of Association (MOA — principal business line) & Articles of Association (AOA)",
            "Authorized Share Capital (e.g. PKR 1,000,000 divided into 100,000 ordinary shares of PKR 10 each)",
        ],
        "output_documents": [
            "Certificate of Incorporation (7-digit SECP CUIN)",
            "Certified MOA, AOA & Form-II / Form-29 (Particulars of Directors & CEO)",
        ],
    },
    {
        "stage": 2,
        "code": "CORPORATE_ISLAMIC_IBAN",
        "title": "Corporate Islamic Bank & Escrow Collection IBAN",
        "authority": "Scheduled Pakistani Islamic / Commercial Bank (Meezan, BankIslami, Faysal, HBL)",
        "portal_url": "https://www.meezanbank.com",
        "est_timeline": "3–5 Working Days",
        "est_govt_fee_pkr": 0,
        "why_mandatory": (
            "Anti-Benami & SBP AML rules prohibit disbursing investor funds into a founder's personal bank account. "
            "All CapNest milestone tranches wire strictly to the company's 24-character PK Corporate IBAN."
        ),
        "required_inputs": [
            "SECP Certificate of Incorporation (CUIN) + MOA/AOA",
            "Board Resolution authorizing account opening & dual-signatory mandate",
            "Biometric NADRA Verisys of all Directors",
        ],
        "output_documents": [
            "Official Bank Account Maintenance Certificate (24-char PK IBAN)",
        ],
    },
    {
        "stage": 3,
        "code": "FBR_IRIS_NTN_ATL",
        "title": "FBR IRIS 2.0 Corporate NTN (Form 181) & Active Taxpayer List (ATL)",
        "authority": "Federal Board of Revenue (FBR Pakistan)",
        "portal_url": "https://iris.fbr.gov.pk",
        "est_timeline": "1–3 Working Days (Online)",
        "est_govt_fee_pkr": 0,
        "why_mandatory": (
            "Required to receive corporate tranches without punitive 30% Non-Filer tax deductions, issue compliant "
            "tax invoices, and qualify for Ignite's 30% Pakistan Startup Fund (PSF) equity-free grant."
        ),
        "required_inputs": [
            "Log into Principal Officer's FBR IRIS 2.0 account -> File Form 181 (Company Registration)",
            "Attach SECP Incorporation Certificate, MOA, AOA & all Directors' CNICs",
            "Attach Registered Office Rent Agreement / Ownership Proof + recent Electricity/Gas Utility Bill",
            "Attach Board Resolution naming the Principal Officer + Corporate Bank Maintenance Certificate",
            "File Corporate Return Form 114 (+ Rs. 10,000 Sec. 182A PSID challan only if filing after deadline) for instant ATL status",
        ],
        "output_documents": [
            "FBR 7-Digit Corporate NTN Certificate (Form 181 Order of Registration)",
            "FBR Active Taxpayer List (ATL) Verification Certificate (SMS 'ATL <7-digit NTN>' to 9966)",
        ],
    },
    {
        "stage": 4,
        "code": "PSEB_AND_PROVINCIAL_TAX",
        "title": "PSEB Startup Certification & Provincial Revenue Registration",
        "authority": "PSEB (MoITT) & ICT / PRA / SRB / KPRA / BRA",
        "portal_url": "https://portal.pseb.org.pk",
        "est_timeline": "3–5 Working Days",
        "est_govt_fee_pkr": 2500,
        "why_mandatory": (
            "Unlocks Pakistan's 0.25% IT/ITeS export withholding regime, Section 2(62A) 'Startup' recognition under "
            "Income Tax Ordinance 2001, and provincial service-invoice compliance."
        ),
        "required_inputs": [
            "SECP CUIN + FBR Corporate NTN + Corporate Bank Maintenance Certificate",
            "1-page Startup Product & IP Innovation Summary",
        ],
        "output_documents": [
            "PSEB Startup Registration Certificate",
            "Provincial Sales Tax Registration (STRN — PRA Punjab / SRB Sindh / KPRA KP / ICT Islamabad)",
        ],
    },
    {
        "stage": 5,
        "code": "ICAP_STATUTORY_AUDIT",
        "title": "ICAP Chartered Accountant Appointment (Form-29) & Audit Readiness",
        "authority": "ICAP Licensed Audit Firm & SECP (Sec. 223 & 246 Companies Act 2017)",
        "portal_url": "https://icap.org.pk",
        "est_timeline": "Within 90 Days of Incorporation",
        "est_govt_fee_pkr": 1500,
        "why_mandatory": (
            "Every (Private) Limited company must appoint its First Statutory Auditor within 90 days of incorporation. "
            "Startups < 12 months old submit Opening Balance Sheet + CA Consent Letter; startups > 12 months submit Audited Financial Statements."
        ),
        "required_inputs": [
            "Signed Consent Letter from an ICAP-practicing Chartered Accountant",
            "Board Resolution appointing First Auditor + SECP Form-29 filing",
            "Clean monthly ledger separating CapNest Escrow Tranches, Vendor GST Invoices & Revenue Collections",
        ],
        "output_documents": [
            "ICAP Auditor Consent & SECP Form-29 Acknowledgment",
            "Audited Financial Statements (or CA-Certified Opening Balance Sheet for newly incorporated startups)",
        ],
    },
]


class DirectorItem(BaseModel):
    full_name: str
    cnic: str
    shareholding_percent: float


class GenerateFBRDossierRequest(BaseModel):
    proposed_company_name: str = Field(..., min_length=3)
    city: str = "Islamabad"
    registered_address: str = "Office 14, National Incubation Center, Sector H-9/1, Islamabad"
    sector: str = "AgriTech / Software & IoT"
    authorized_capital_pkr: int = 1000000
    paid_up_capital_pkr: int = 100000
    principal_officer_name: str = Field(..., min_length=3)
    principal_officer_cnic: str = Field(..., min_length=13)
    incubator_name: Optional[str] = "NIC Islamabad"
    directors: Optional[List[DirectorItem]] = None


@router.get("/roadmap")
def get_fbr_and_secp_zero_to_legal_roadmap():
    return {
        "stages": ZERO_TO_LEGAL_STAGES,
        "total_estimated_days": "7–14 Working Days End-to-End",
        "total_estimated_govt_fees_pkr": sum(s["est_govt_fee_pkr"] for s in ZERO_TO_LEGAL_STAGES),
        "sms_shortcuts": [
            {"label": "Verify Individual ATL Status", "command": "SMS 'ATL <13-digit CNIC>' to 9966"},
            {"label": "Verify Company ATL Status", "command": "SMS 'ATL <7-digit Corporate NTN>' to 9966"},
            {"label": "Verify AJK Taxpayer Status", "command": "SMS 'AJKATL <CNIC/NTN>' to 9966"},
        ],
    }


@router.post("/generate-dossier")
def generate_founder_statutory_pack(req: GenerateFBRDossierRequest):
    company_legal = (
        req.proposed_company_name.strip()
        if "(private) limited" in req.proposed_company_name.lower() or "(pvt.) ltd" in req.proposed_company_name.lower()
        else f"{req.proposed_company_name.strip()} (Private) Limited"
    )
    now_str = datetime.now(timezone.utc).strftime("%d %B %Y")
    rto_map = {
        "Islamabad": "Regional Tax Office (RTO) Islamabad — FBR House, Constitution Ave",
        "Rawalpindi": "Regional Tax Office (RTO) Rawalpindi — Civil Lines",
        "Lahore": "Regional Tax Office (RTO) Lahore — Nabha Road",
        "Karachi": "Medium Taxpayers Office / RTO Karachi",
        "Peshawar": "Regional Tax Office (RTO) Peshawar — Jamrud Road",
        "Sialkot": "Regional Tax Office (RTO) Sialkot — Paris Road",
        "Faisalabad": "Regional Tax Office (RTO) Faisalabad",
        "Quetta": "Regional Tax Office (RTO) Quetta",
    }
    rto_office = rto_map.get(req.city, f"Regional Tax Office (RTO) {req.city}")

    directors = req.directors or [
        DirectorItem(full_name=req.principal_officer_name, cnic=req.principal_officer_cnic, shareholding_percent=70.0),
        DirectorItem(full_name="Co-Founder / Subscriber Director", cnic="61101-0000000-1", shareholding_percent=30.0),
    ]

    pack_hash = compute_audit_hash(f"fbr-pack:{company_legal}:{req.principal_officer_cnic}:{now_str}")

    return {
        "company_legal_name": company_legal,
        "generated_date": now_str,
        "rto_jurisdiction": rto_office,
        "dossier_hash": pack_hash,
        "documents": [
            {
                "doc_code": "DOC-01-FBR-181-BR",
                "title": "Board Resolution Appointing Principal Officer (Mandatory for FBR IRIS Form 181)",
                "body": (
                    f"CERTIFIED TRUE COPY OF BOARD RESOLUTION — {company_legal.upper()}\n"
                    f"Date: {now_str} · Registered Office: {req.registered_address}\n\n"
                    f"RESOLVED THAT pursuant to Section 181 of the Income Tax Ordinance, 2001 and the rules framed by "
                    f"the Federal Board of Revenue (FBR), {req.principal_officer_name} (holding NADRA CNIC No. {req.principal_officer_cnic}) "
                    f"be and is hereby appointed as the Principal Officer of {company_legal} to apply for Corporate NTN e-Enrollment "
                    f"on FBR IRIS 2.0 ({rto_office}), sign tax returns (Form 114), manage Sales Tax / PSEB filings, and represent the Company.\n\n"
                    f"FURTHER RESOLVED THAT all Directors hereby authorize opening a segregated Corporate Islamic Account for "
                    f"CapNest Dual-Key Milestone Escrow settlements."
                ),
            },
            {
                "doc_code": "DOC-02-SECP-SUBSCRIBERS",
                "title": "SECP eZfile Pre-Incorporation Share Capital & Subscribers Schedule",
                "body": (
                    f"ENTITY STRUCTURE: {company_legal} (Companies Act 2017 — Limited by Shares)\n"
                    f"Principal Line of Business: {req.sector} · Incubator Cohort: {req.incubator_name or 'Independent'}\n"
                    f"Authorized Share Capital: PKR {req.authorized_capital_pkr:,} ({req.authorized_capital_pkr // 10:,} Ordinary Shares of PKR 10/- each)\n"
                    f"Initial Paid-Up Capital: PKR {req.paid_up_capital_pkr:,}\n"
                    f"Reserved CapNest Single-Line Nominee SPV Seat: 1 Consolidated Shareholder Seat (Compliant with Sec. 2(49) <= 50 Member Cap)\n\n"
                    + "INITIAL SUBSCRIBERS / DIRECTORS:\n"
                    + "\n".join(
                        f"  • {d.full_name} (CNIC: {d.cnic}) — {d.shareholding_percent:.1f}% Equity"
                        for d in directors
                    )
                ),
            },
            {
                "doc_code": "DOC-03-ICAP-AUDITOR-246",
                "title": "First Statutory Auditor Appointment & FBR Audit Trail Protocol (Sec. 223 & 246)",
                "body": (
                    f"STATUTORY AUDIT & TAX COMPLIANCE PROTOCOL — {company_legal}\n"
                    f"1. Within 90 days of SECP CUIN issuance, the Board shall appoint an ICAP-licensed Chartered Accountant "
                    f"under Section 246(1) of the Companies Act 2017 and file Form-29 on SECP LEAP/eZfile.\n"
                    f"2. If incorporated < 12 months at the time of CapNest onboarding, attach: (a) CA-Certified Opening Balance Sheet, "
                    f"(b) Corporate Bank Account Maintenance Certificate, and (c) FBR Form 181 Corporate NTN + ATL confirmation.\n"
                    f"3. Every CapNest Escrow Milestone Proof must retain vendor 13-digit CNIC / 7-digit NTN GST tax invoices "
                    f"for annual ICAP audit & FBR Section 174 record retention."
                ),
            },
        ],
    }
