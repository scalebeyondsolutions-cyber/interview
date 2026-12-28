# Exam App (React.js + Vercel + TiDB MySQL)

A role-based Online Examination & Assessment Platform built with **React + TypeScript (Vite)**, **Vercel Serverless Functions**, and **TiDB Cloud (MySQL-compatible)**.

## Features

- **Role-Based Access Control**: Dynamic sidebar & route protection based on pages assigned to each role (`System Settings -> Roles -> Manage Roles`).
- **System Settings**:
  - **Roles**: Add/Edit roles and manage per-role page permissions.
  - **Users**: Manage staff users and role assignments.
  - **Master Data**: Seeded with `Title`, `Gender`, `Maritial Status`, `Blood Group`, `Designation`, plus value management popup (`Value code`, `Value name`, `Sequence Order`, `Is Active`).
  - **App Settings**: Company Details (including Logo upload reflected in Navbar) & Configuration (`Email ID`, `Email Password`, `Whatsapp Config URL`, `Instagram URL`).
- **Admin Dashboard**: Summary cards (`Total Questions`, `Total Exams`, `Total Candidates`, `Assigned Exams`, `Completed Exams`, `Pending Exams`), recent candidates, and recent exam activities.
- **Questions Module**: Question bank with auto-generated `Q-0001` IDs, MCQ options, marks, negative marks, search, subject/difficulty filters, and pagination.
- **Exams Module**: Create/edit exams, configure duration & marks, select questions from Question Bank (`exam_questions` mapping).
- **Candidates Module**: Candidate management with auto-generated `CND-0001` IDs, Master Data dropdowns, search/filter, and CSV export.
- **Candidate Exam Map**: Assign one exam to multiple candidates or multiple exams to a candidate, with duplicate prevention.
- **Candidate Portal**: Separate Candidate login, `My Exams` (instructions, Start/Continue exam), distraction-free `Online Exam Interface` (one question at a time, question palette, countdown timer, auto-save, auto-submit on expiry, server-side evaluation), and `My Results`.
- **Reports**: `Exam Wise Report` with filters, Pass/Fail/Average/Highest stats, CSV export, and Print Report.

## Local Development

1. Copy `.env.example` to `.env` and fill in your TiDB Cloud (or local MySQL) credentials.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Initialize database tables and seed default data:
   ```bash
   npm run db:init
   ```
4. Start both the local API server (`:3001`) and Vite frontend (`:5173`):
   ```bash
   npm run dev
   ```

Default credentials:
- **Admin**: `admin` / `admin123`
- **Sample Candidate**: `candidate1` / `pass123`

## Deploying to Vercel + TiDB Cloud

1. Create a **TiDB Cloud Serverless** cluster and create a database (e.g., `exam_app`).
2. Import the `exam-app` folder into **Vercel**.
3. Set Environment Variables in Vercel:
   - `DATABASE_URL` (or `DB_HOST`, `DB_PORT=4000`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`)
   - `JWT_SECRET`
4. Deploy! On first launch, either run `npm run db:init` locally against TiDB or click **Initialize TiDB Tables & Seed Data** on the login page (or `POST /api/setup`).
