# Capstone

Capstone is a web application concept for connecting early-stage startups in Pakistan with founders, investors, and startup-support organizations. The current interface is branded **CapNest** in several places in the code. It brings startup discovery, founder tools, investment tracking, identity checks, and deal discussions into one role-based platform.

This repository contains a React and TypeScript frontend and a FastAPI backend. The project includes flows for escrow-style investment tracking and Pakistani startup compliance guidance. External services and real-world financial, identity, or regulatory workflows require separate configuration and review; the code alone does not perform or guarantee those services.

## Core functionality

### Startup discovery and founder tools

- Browse startup profiles, view their fundraising details, and explore individual startup pages.
- Create and manage startup information through founder dashboards and a guided startup submission flow.
- Present milestones and supporting information to help investors understand a startup's progress.

### Accounts and role-based access

- Register, sign in, verify an email address, manage a profile, and change a password.
- Use role-specific routes and dashboards for founders, investors, incubator representatives, and administrators.
- Protect pages that require an account or a particular role.

### Investor portfolio and escrow-style tracking

- View a wallet or escrow summary, investment positions, transaction records, and investment certificates.
- Record investment commitments and track milestone submissions and community votes.
- Browse secondary-market listings and related purchase flows.

These features model platform workflows. A configured database and any required partner integrations are needed for persistent or external transactions; a UI flow should not be taken as confirmation that money has moved.

### Founder and investor deal rooms

- Open startup deal rooms, exchange messages, and record deal decisions.
- Support discussions around proposed startup investments or acquisition terms.

### Identity and startup-readiness guidance

- Submit identity-verification information and check its review status.
- Use the startup launchpad for a guided overview of company, tax, banking, and support-program readiness steps in Pakistan.
- Generate a dossier from the launchpad workflow.

The launchpad is informational software, not legal, tax, banking, or investment advice. Users should confirm requirements with the relevant authorities and qualified professionals.

### Incubator and administration tools

- Let incubator representatives review startups and record endorsements.
- Provide administrators with overview, identity-review, startup-review, and milestone-management screens.
- Include AI-assisted startup triage and milestone-audit routes. Human review remains part of the intended review flow.

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, Tailwind CSS |
| API | Python, FastAPI, Pydantic |
| Data and authentication support | Supabase, signed JWTs |
| Frontend HTTP client | Axios |
| Optional email delivery | SMTP configuration |

## Repository layout

```text
.
├── backend/
│   ├── app/                 # Current FastAPI application and API routers
│   ├── routers/             # Earlier API implementation
│   └── requirements.txt
├── docs/                    # Architecture and deployment notes
└── frontend/
    ├── api/                 # Serverless API entry point and bundled backend copy
    ├── src/
    │   ├── components/      # Shared layout and UI components
    │   ├── contexts/        # Authentication state
    │   ├── pages/           # Application screens
    │   └── lib/             # API client and helpers
    ├── package.json
    └── .env.example
```

## Run locally

### Requirements

- Node.js and npm
- Python 3.10 or newer
- A Supabase project for database-backed API features

### 1. Configure the backend

Create `backend/.env` and set the values for your own Supabase project and a private JWT signing key:

```dotenv
APP_NAME=Capstone
APP_ENV=development
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
JWT_SECRET_KEY=replace-with-a-long-random-secret
DEMO_OTP_PREVIEW=true
```

Keep service-role keys and JWT secrets private. Do not put them in frontend variables, commit them to source control, or share them in screenshots. `DEMO_OTP_PREVIEW=true` enables the development OTP preview behavior. To send email instead, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in `backend/.env`.

Install backend dependencies and start the API from the `backend` directory:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate       # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API health endpoint is `http://localhost:8000/api/health`. Interactive API documentation is available at `http://localhost:8000/docs`.

### 2. Configure and start the frontend

In another terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`). The Vite development server proxies `/api` requests to `http://127.0.0.1:8000`.

The frontend `.env.example` contains public `VITE_` settings. Values compiled into the frontend are visible to users, so never put service-role keys or other secrets in `VITE_` variables.

### Build the frontend

```bash
cd frontend
npm run build
```

The production build is written to `frontend/dist`. The repository also includes Vercel routing configuration for serving the frontend and forwarding `/api` requests to its Python entry point.

## API overview

The active FastAPI application is `backend/app/main.py`. Its routes are mounted under `/api`, including:

| Area | Example routes | Purpose |
| --- | --- | --- |
| Health and ecosystem | `/api/health`, `/api/ecosystem/incubators` | Check API/database status and list ecosystem information |
| Authentication and profiles | `/api/auth/register`, `/api/auth/login`, `/api/auth/me` | Account access and profile operations |
| Identity checks | `/api/kyc/status`, `/api/kyc/submit`, `/api/kyc/ocr-analyze` | Submit and review identity-verification information |
| Startups | `/api/startups`, `/api/startups/{id}` | List, view, create, and manage startup profiles |
| Investments and escrow | `/api/investments`, `/api/escrow/summary` | Track investment positions and escrow-style records |
| Governance | `/api/milestones/{id}/submit`, `/api/milestones/{id}/vote` | Submit milestone evidence and record votes |
| Deal rooms | `/api/deals/rooms` | View and manage startup deal discussions |
| AI assistance | `/api/agent/startup/{id}`, `/api/agent/batch-triage` | Produce decision-support analyses for review |
| Launchpad | `/api/fbr/roadmap`, `/api/fbr/generate-dossier` | Provide startup-readiness guidance and generate a dossier |

FastAPI's `/docs` page lists the full request and response schemas when the server is running.

## Configuration notes

- The API reads its environment from `backend/.env` when run from this repository. The serverless API entry point under `frontend/api` has its own deployment environment and needs its server-side settings configured in the hosting platform.
- The frontend uses a relative `/api` base URL. For local development, use the Vite proxy; for deployment, configure the host to route `/api` to the Python API.
- The bundled `frontend/api/_backend` directory mirrors the current backend application for serverless deployment. If backend code changes, keep the deployed copy in sync.
- Database-backed features require the expected Supabase project, tables, and access configuration. The health endpoint reports whether it can connect; it does not provision a database schema.
- Review security, privacy, identity-data handling, and applicable legal requirements before using the project with real users or financial activity.

## Project notes

Architecture and demonstration notes are available in [`docs/CapNest_Production_Architecture_and_Demo_Guide.md`](docs/CapNest_Production_Architecture_and_Demo_Guide.md). The UI and API currently use CapNest naming in places; this README uses **Capstone** as the project name.
