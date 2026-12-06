# CapNest

CapNest is a platform prototype for startup founders and investors in Pakistan. Founders can publish startup information and milestones; investors can browse opportunities, estimate equity, and track investments.

## What’s included

- Separate investor, founder, and admin experiences
- Supabase Auth and PostgreSQL through a FastAPI backend
- Startup listings, milestone records, investment history, and wallet balances
- An investment calculator based on the startup’s funding goal and offered equity
- Role checks on protected backend routes

## Prototype limitations

- Wallet deposits are simulated; no payment provider or real money transfers are connected.
- Milestone proof is stored as a URL. Supabase Storage uploads are not connected.
- Submitting milestone proof currently approves it and releases funds immediately in the app’s internal wallet. This is prototype behavior, not a verified escrow process.
- Funding updates are polled through the API; Supabase Realtime subscriptions are not connected.

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Python, FastAPI
- **Data and authentication:** Supabase Auth and PostgreSQL

## Project layout

```text
capnest/
├── backend/                    # FastAPI application
│   ├── routers/                # Auth, startups, investments, wallet, milestones
│   ├── config.py               # Supabase server client
│   └── requirements.txt
├── frontend/                   # React application
│   ├── src/pages/              # App pages
│   ├── src/components/         # Shared UI components
│   ├── src/contexts/            # Authentication context
│   └── src/hooks/              # API and data hooks
└── supabase/migrations/        # Database schema
```

## Requirements

- Python 3.12+
- Node.js and npm
- A Supabase project

## Set up Supabase

1. In Supabase, open **SQL Editor** and run [`supabase/migrations/202612060001_initial_schema.sql`](supabase/migrations/202612060001_initial_schema.sql) once on the new project. It creates the app tables and enables row-level security (RLS).
2. In **Authentication → Sign In / Providers → Email**, turn off **Confirm email**. The current signup flow logs users in immediately and does not include an email-confirmation step.
3. The app uses FastAPI for database access. Its server key bypasses RLS, so the backend’s authorization checks are important. No direct browser database policies are included.

## Run locally

### Backend

From the repository root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Set the values in `backend/.env`:

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_KEY=your-server-only-secret-key
```

Keep the secret key in the backend only. Do not commit `backend/.env` or put this key in frontend settings.

Start the API:

```bash
uvicorn main:app --reload --port 8000
```

The API runs at `http://localhost:8000`; interactive API docs are at `http://localhost:8000/docs`.

### Frontend

In a second terminal, from the repository root:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The frontend runs at `http://localhost:5173`. Its `.env.example` points it to the local API. No Supabase key is needed in the browser.

## Main API routes

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/auth/register` | Create an investor or founder account |
| `POST` | `/auth/login` | Sign in and receive an access token |
| `GET` | `/auth/me` | Read the signed-in user profile |
| `POST` | `/auth/kyc` | Submit investor identity information |
| `GET` | `/startups` | List active startups |
| `GET` | `/startups/{id}` | Read startup details |
| `POST` | `/startups` | Create a startup listing |
| `POST` | `/invest/{startup_id}` | Record an investment |
| `GET` | `/portfolio` | Read the investor portfolio |
| `POST` | `/wallet/deposit` | Add a simulated wallet deposit |
| `GET` | `/wallet/transactions` | Read wallet transactions |
| `POST` | `/milestones/{id}/submit` | Submit milestone proof URL |

See `/docs` for the complete route list and request formats.
