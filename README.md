# PrepPulse — Interview Dashboard (React + TiDB Cloud + Vercel)

A full-stack interview tracking dashboard built with **React (Vite)**, **Vercel Serverless Functions (`/api`)**, and **MySQL / TiDB Cloud Serverless** (`mysql2`). It includes cookie-based JWT authentication (signup, login, logout, persistent sessions) and a full interview dashboard with search, filtering, KPI stats, and create/edit/delete workflows.

## Architecture

- **Frontend:** React 18, Vite, React Router 7, Lucide Icons (`src/`)
- **API:** Vercel Node.js Serverless Functions (`api/`)
  - `POST /api/auth/register` — Create a new user account
  - `POST /api/auth/login` — Authenticate and set an `HttpOnly` JWT cookie
  - `POST /api/auth/logout` — Clear session cookie
  - `GET /api/auth/me` — Fetch the signed-in user profile
  - `GET /api/interviews` — List interviews (`?status=`, `?search=`) + summary counts
  - `POST /api/interviews` — Create an interview
  - `GET /api/interviews/:id` — Read a single interview
  - `PATCH /api/interviews/:id` — Update an interview
  - `DELETE /api/interviews/:id` — Delete an interview
  - `GET /api/health` — Verify TiDB/MySQL connectivity
- **Database:** TiDB Cloud (MySQL 8 compatible) using `mysql2/promise` with TLS 1.2+ enabled by default (`db/schema.sql`)

## 1. Local Environment Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (already scaffolded from `.env.example`):
   - Paste your TiDB Cloud connection string into `DATABASE_URL` **or** fill in `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.
   - Ensure `DB_SSL=true` for TiDB Cloud (set `DB_SSL=false` only for a local non-TLS MySQL server).
   - Keep `JWT_SECRET` private and unique.
3. Initialize the database tables (and optionally seed sample data):
   ```bash
   npm run db:init
   # or with demo account (demo@preppulse.dev / Demo@1234) + sample interviews:
   npm run db:seed
   ```
4. Start both the local API server (`:3001`) and Vite dev server (`:5173`):
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

> **Tip:** To test against Vercel's exact serverless runtime locally, install Vercel CLI and run `vercel dev`.

## 2. Create a TiDB Cloud Serverless Database

1. Go to [TiDB Cloud](https://tidbcloud.com/) and create a free **Serverless** cluster.
2. Create a database named `interview_db` (or use `test` and set `DB_NAME` / `DATABASE_URL` accordingly).
3. Click **Connect** → select **Node.js** → copy the connection string or host/port/user/password.
4. Put those values into `.env` locally and run `npm run db:seed`.

## 3. Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in [Vercel](https://vercel.com/new). Vercel automatically detects `vercel.json` (Vite build + `/api` serverless functions).
3. In **Project Settings → Environment Variables**, add:
   - `DATABASE_URL` (or `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`)
   - `DB_SSL` = `true`
   - `JWT_SECRET` = a strong random hex string (64+ chars)
   - `AUTH_COOKIE_NAME` = `interview_session`
   - `JWT_EXPIRES_IN` = `7d`
4. Deploy. Verify database connectivity by visiting `https://<your-app>.vercel.app/api/health`.

## Notes

- Passwords are hashed with `bcryptjs` (pure JS, no native build issues in serverless).
- All session tokens live in `HttpOnly`, `SameSite=Lax`, and `Secure` (in production) cookies.
