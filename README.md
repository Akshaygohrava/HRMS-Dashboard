# Vighnotech HRMS Dashboard (PERN Stack)

A full-stack, responsive **Human Resource Management System (HRMS)** dashboard built for the **Vighnotech** hiring assignment using the **PERN stack (PostgreSQL, Express.js, React, Node.js)** with **TypeScript**, **Prisma ORM**, **Zustand**, **Zod**, and **Tailwind CSS**.

---

## Live Links & Submission Info

> Update the placeholders below once you deploy to Vercel and Render.

| Resource | Link |
| :--- | :--- |
| **Live Frontend (Vercel)** | `https://your-hrms-frontend.vercel.app` |
| **Live Backend API (Render)** | `https://your-hrms-backend.onrender.com` |
| **Backend Health Check** | `https://your-hrms-backend.onrender.com/api/health` |
| **GitHub Repository** | `https://github.com/<your-username>/<your-repo-name>` |

### Demo HR Login Credentials (Seeded)
- **Email:** `hr@vighnotech.com`
- **Password:** `Admin@123`
- *(You can also click **Autofill** on the Login page or create a new HR account at `/register`.)*

---

## Tech Stack & Why PERN (PostgreSQL) Over MERN (MongoDB)

| Layer | Technology |
| :--- | :--- |
| **Database** | PostgreSQL + Prisma ORM v6 |
| **Backend** | Node.js, Express.js, TypeScript, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, CORS |
| **Frontend** | React 19, Vite, TypeScript, Tailwind CSS v4, React Router v7, Zustand, Axios, Recharts, Lucide Icons |
| **Hosting Ready** | Vercel (Frontend SPA) + Render (Backend Web Service + Managed PostgreSQL) |

### Why PostgreSQL Was Selected
1. **Relational Integrity**: Employees own `Attendance` logs (`1:N`) and `LeaveRequest` records (`1:N`). Foreign keys, cascading deletes, and composite unique keys (`(employee_id, date)`) prevent orphaned or duplicate records.
2. **ACID Candidate → Employee Promotion**: Selecting a candidate moves them from `candidates` to `employees` inside a single **PostgreSQL transaction (`prisma.$transaction`)**, ensuring all candidate details and resume paths transfer intact with zero partial writes.
3. **Indexed Multi-Attribute Search & Filtering**: Indexed columns (`status`, `department`, `role`, `position`, `date`, `start_date`/`end_date`) deliver fast search and filtering across every module.
4. **Free Cloud Hosting**: Deploys smoothly on Render PostgreSQL, Neon, or Supabase free tiers.

---

## Features & Judging Criteria Mapping

### Core Assignment Features
1. **Authentication & Authorization**
   - JWT login & registration with **strict 2-hour session validity** (`7200` seconds).
   - Client-side and server-side **Zod form validation** (including live password requirements checklist and confirm-password check).
   - **Auto-logout on session expiration**: Live countdown timer (`HH:MM:SS`) in header/sidebar, tab-focus re-validation, scheduled expiry timeout, and Axios `401 Unauthorized` response interceptor.
2. **Candidate Management**
   - Full CRUD (Create, Read, Update, Delete).
   - **PDF Resume Upload & Download** (`GET /api/candidates/:id/resume` streams `application/pdf`).
   - **Select Candidate → Move to Employees**: Changing status to `Selected` (or clicking the promote action) transfers the candidate into `employees` atomically with all details and resume preserved.
   - Debounced search + Status, Position, and Department filters + CSV export.
3. **Employee Management**
   - Full CRUD with auto-generated employee codes (`VT-1001`, etc.).
   - Inline & modal **Role Assignment** (`Intern`, `Junior`, `Full Time`, `Senior`, `Team Lead`, `Manager`).
   - Debounced search + Department, Role, Position, and Status filters + CSV export.
4. **Attendance Management**
   - Manage daily attendance by updating **assigned tasks** and **attendance status** (`Present`, `Work From Home`, `Half Day`, `Medical Leave`, `Absent`).
   - Date selector (defaults to Today) + live daily summary badges + multi-attribute filters.
5. **Leaves Management & Approved Leaves Calendar**
   - Create leave requests with employee selection, leave type, date range validation, reason, status, and optional supporting document upload.
   - Update leave status (`Pending`, `Approved`, `Rejected`) inline with instant calendar sync.
   - **Downloadable supporting documents** (`GET /api/leaves/:id/document`).
   - **Leave Calendar** displays **ONLY Approved leaves**, highlights dates with approved leave counts, displays approved leaves when clicking any date, and includes a **Today** button that jumps to today and shows today's approved leaves.
6. **Bonus & Design Guidelines**
   - **Executive HR Overview Dashboard (`/dashboard`)** with live KPIs, department headcount chart, today's attendance chart, and approved leaves snapshot.
   - Fully responsive across **Desktop, Tablet, and Mobile** (collapsible drawer sidebar + mobile card views for all tables).
   - 100% dynamic PostgreSQL-backed data (zero hardcoded frontend records).

### Judging Criteria Highlights
- **State Management**: Modular Zustand stores (`authStore` with persistence, `toastStore`, `uiStore`) + debounced filter states.
- **Responsiveness**: Adaptive layouts, sticky side panels, slide-over mobile drawer, and responsive table-to-card transitions.
- **Error Handling**: Global Express error middleware (Zod, Prisma `P2002`/`P2025`, Multer, custom `AppError`), React `ErrorBoundary`, toast feedback, and field-level form validation errors.
- **Routing**: `<ProtectedRoute>`, `<PublicRoute>`, nested `<DashboardLayout>`, SPA Vercel rewrites, and a `404` fallback page.
- **Reusability**: Shared UI library under `frontend/src/components/ui/` (`Button`, `Input`, `Select`, `Textarea`, `FileUpload`, `Modal`, `ConfirmDialog`, `Badge`, `Avatar`, `SearchInput`, `Pagination`, `StatCard`, `EmptyState`, `ToastContainer`, `ErrorBoundary`).

---

## Database Schema Overview

```mermaid
erDiagram
    USERS {
        uuid id PK
        string full_name
        string email UK
        string password_hash
        string role
    }
    CANDIDATES {
        uuid id PK
        string full_name
        string email UK
        string phone
        string position
        string department
        float experience
        enum status
        string resume_path
    }
    EMPLOYEES {
        uuid id PK
        string employee_code UK
        string full_name
        string email UK
        string phone
        string position
        string department
        enum role
        enum status
        date date_of_joining
        string resume_path
    }
    ATTENDANCES {
        uuid id PK
        uuid employee_id FK
        date date
        enum status
        string task
    }
    LEAVE_REQUESTS {
        uuid id PK
        uuid employee_id FK
        enum leave_type
        date start_date
        date end_date
        string reason
        enum status
        string document_path
    }

    EMPLOYEES ||--o{ ATTENDANCES : "has daily records (unique employee_id + date)"
    EMPLOYEES ||--o{ LEAVE_REQUESTS : "submits"
```

---

## Complete Local Setup & Running Guide

### Prerequisites
- **Node.js** `v18+` (recommended `v20+` or `v24`) and `npm`
- **PostgreSQL** `v14+` (Local installation, Docker Desktop, or a free cloud PostgreSQL URL from Neon/Supabase/Render)

---

### Step 1: Database Setup (Choose One Option)

#### Option A — Local PostgreSQL (Already Installed on Windows/macOS/Linux)
1. Open **pgAdmin 4** or `psql` and create a database named `vighnotech_hrms`:
   ```sql
   CREATE DATABASE vighnotech_hrms;
   ```
   Or via Windows PowerShell (`psql`):
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\createdb.exe" -U postgres -h localhost -p 5432 vighnotech_hrms
   ```
2. Your connection string will look like:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/vighnotech_hrms?schema=public"
   ```

#### Option B — Docker Compose (Zero-Config Local PostgreSQL)
Run from the project root directory:
```bash
docker compose up -d
```
This starts PostgreSQL 16 on `localhost:5432` with user `postgres`, password `postgres`, and database `vighnotech_hrms`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/vighnotech_hrms?schema=public"
```

#### Option C — Free Cloud PostgreSQL (Neon / Supabase / Render)
1. Create a free PostgreSQL database on [Neon](https://neon.tech), [Supabase](https://supabase.com), or [Render](https://render.com).
2. Copy the PostgreSQL connection URI (include `?sslmode=require` if required by the provider) and paste it into `backend/.env` as `DATABASE_URL`.

---

### Step 2: Backend Setup & Database Migration / Seeding

1. Navigate to `backend` and create your `.env` file from `.env.example`:
   ```powershell
   # Windows PowerShell
   cd backend
   Copy-Item .env.example .env
   ```
   ```bash
   # macOS / Linux
   cd backend
   cp .env.example .env
   ```

2. Open `backend/.env` and update `DATABASE_URL` and `JWT_SECRET`:
   ```env
   PORT=5000
   NODE_ENV=development
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/vighnotech_hrms?schema=public"
   JWT_SECRET="replace-with-a-strong-random-secret-at-least-32-chars"
   JWT_EXPIRES_IN="2h"
   CLIENT_URL="http://localhost:5173"
   ```

3. Install dependencies, generate Prisma Client, push schema to PostgreSQL, and seed demo data (including generated downloadable PDF resumes & leave documents):
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npm run prisma:seed
   ```

4. Start the backend development server:
   ```bash
   npm run dev
   ```
   - Backend API URL: `http://localhost:5000`
   - Health Check: `http://localhost:5000/api/health`
   - Optional visual DB browser: run `npx prisma studio` inside `backend/` to inspect tables at `http://localhost:5555`.

---

### Step 3: Frontend Setup & Running

1. Open a **second terminal**, navigate to `frontend`, and create `.env`:
   ```powershell
   # Windows PowerShell
   cd frontend
   Copy-Item .env.example .env
   ```
   ```bash
   # macOS / Linux
   cd frontend
   cp .env.example .env
   ```

2. Verify `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

3. Install dependencies and start the Vite dev server:
   ```bash
   npm install
   npm run dev
   ```
   - Frontend URL: `http://localhost:5173`

---

### Root Convenience Scripts
From the repository root (`package.json`):
```bash
npm run install:all      # Install both backend & frontend dependencies
npm run db:setup         # Push Prisma schema and seed PostgreSQL
npm run dev:backend      # Start backend dev server (port 5000)
npm run dev:frontend     # Start frontend dev server (port 5173)
npm run build            # Build both backend (tsc) and frontend (vite build)
```

---

## Environment Variables Reference

### Backend (`backend/.env`)
| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | Express server port |
| `NODE_ENV` | No | `development` | `development` or `production` |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection URI |
| `JWT_SECRET` | **Yes** | — | Secret key (min 16 chars) for signing 2h JWTs |
| `JWT_EXPIRES_IN` | No | `2h` | HR session lifetime (enforced as 2 hours) |
| `CLIENT_URL` | **Yes** | `http://localhost:5173` | Allowed CORS frontend origin(s), comma-separated |

### Frontend (`frontend/.env`)
| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | **Yes** | `/api` | Backend API base URL (e.g. `http://localhost:5000/api` or Render URL + `/api`) |

---

## Free Hosting Deployment Guide (Render + Vercel)

### Part 1: Deploy Backend + PostgreSQL on Render

#### Method 1 — One-Click Blueprint (Recommended)
This repository includes [`render.yaml`](./render.yaml) which provisions both the **free PostgreSQL database** and the **Node.js Web Service** automatically:
1. Push your repository to GitHub.
2. Log in to [Render](https://dashboard.render.com) → click **New +** → **Blueprint**.
3. Connect your GitHub repository. Render reads `render.yaml` automatically.
4. When prompted for `CLIENT_URL`, enter your Vercel URL (or `http://localhost:5173` temporarily, then update it after Part 2).
5. Click **Apply**. Once deployed, copy your backend URL (e.g. `https://vighnotech-hrms-api.onrender.com`) and verify `https://vighnotech-hrms-api.onrender.com/api/health`.

#### Method 2 — Manual Render Setup
1. **Create Database**: New → **PostgreSQL** → Free plan → copy the **Internal Database URL**.
2. **Create Web Service**: New → **Web Service** → connect your GitHub repo:
   - **Root Directory**: `backend`
   - **Build Command**: `npm ci && npx prisma generate && npm run build`
   - **Start Command**: `npx prisma db push && npm run prisma:seed && npm start`
   - **Environment Variables**:
     - `NODE_ENV` = `production`
     - `DATABASE_URL` = *(paste Internal Database URL)*
     - `JWT_SECRET` = *(generate a strong 32+ char string)*
     - `JWT_EXPIRES_IN` = `2h`
     - `CLIENT_URL` = `https://your-app.vercel.app`

> **Note on Render Free Tier:** Free Render web services spin down after 15 minutes of inactivity, so the first request after idle may take ~30 seconds to wake up. Also, Render's free disk is ephemeral—the start command re-seeds demo PDFs on restart so seeded downloads always work.

---

### Part 2: Deploy Frontend on Vercel
1. Log in to [Vercel](https://vercel.com) → **Add New Project** → import your GitHub repository.
2. Configure project settings:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://your-render-backend.onrender.com/api`
4. Click **Deploy**. (`frontend/vercel.json` is already configured for React Router SPA rewrites.)
5. **Final Step**: Copy your deployed Vercel URL (e.g. `https://vighnotech-hrms.vercel.app`), go back to Render → Backend Service → **Environment**, set `CLIENT_URL` to your exact Vercel URL (no trailing slash), and save to trigger a quick redeploy.
6. Paste both live URLs into the **Live Links** table at the top of this README!

---

## Feature Walkthrough for Evaluators

1. **Login & 2-Hour Session Timer**: Sign in with `hr@vighnotech.com` / `Admin@123`. Observe the live `01:59:xx` countdown badge in the top bar and sidebar; if the token expires (or receives `401`), the app automatically logs out and redirects to `/login` with an expiration notice.
2. **Candidates → Select → Employees**: Go to **Candidates**, test search/filters, click **PDF** to download a candidate's resume, then change any candidate's status to **Selected (Move to Employees)** → confirm in the modal → notice they disappear from Candidates and appear in **Employees** with all details and resume intact.
3. **Employees**: Filter by Department, Role, Position, or Status, change an employee's role inline, or add/edit/delete employees.
4. **Attendance**: Select a date (defaults to Today), type a task inline and click Save (or press `Enter`), change attendance status, and filter by status/department/role.
5. **Leaves & Calendar**:
   - Observe that the **Leave Calendar** on the right shows **only Approved leaves** (Pending and Rejected leaves do not appear).
   - Click the **Today** button to jump to today's date and display today's approved leaves.
   - Change any `Pending` leave's status to `Approved` and watch it appear live on the calendar.
   - Click **Doc** to download attached supporting documents.

---

## REST API Reference

| Module | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Service health check |
| **Auth** | `POST /api/auth/register` | Register HR admin & return 2-hour JWT |
| | `POST /api/auth/login` | Login HR admin & return 2-hour JWT |
| | `GET /api/auth/me` | Validate token & fetch current HR user + session expiry |
| | `POST /api/auth/logout` | Sign out |
| **Dashboard** | `GET /api/dashboard/overview` | Dynamic KPIs, department counts, attendance & leave summary |
| **Candidates** | `GET /api/candidates` | Search, filter (`status`, `position`, `department`), paginate |
| | `POST /api/candidates` | Create candidate (`multipart/form-data` with PDF `resume`) |
| | `PATCH /api/candidates/:id` | Update candidate (status `SELECTED` triggers atomic promotion) |
| | `POST /api/candidates/:id/select` | Atomically promote candidate → Employee in a DB transaction |
| | `GET /api/candidates/:id/resume` | Download candidate resume PDF |
| | `DELETE /api/candidates/:id` | Delete candidate and clean up uploaded file |
| **Employees** | `GET /api/employees` | Search & filter by name, department, role, position, status |
| | `POST /api/employees` | Create employee |
| | `PATCH /api/employees/:id` | Update employee details / role |
| | `GET /api/employees/:id/resume` | Download preserved resume PDF for promoted candidates |
| | `DELETE /api/employees/:id` | Delete employee |
| **Attendance** | `GET /api/attendance` | Get daily employee attendance & tasks + filters |
| | `PUT /api/attendance` | Upsert employee attendance status and task for a date |
| **Leaves** | `GET /api/leaves` | Search & filter leave requests (`status`, `leaveType`, `department`) |
| | `GET /api/leaves/calendar` | Fetch **approved-only** leaves by month (`year`, `month`) or `date` |
| | `POST /api/leaves` | Create leave request (`multipart/form-data` with optional `document`) |
| | `PATCH /api/leaves/:id/status` | Update leave status (`PENDING`, `APPROVED`, `REJECTED`) |
| | `GET /api/leaves/:id/document` | Download supporting leave document |
| | `DELETE /api/leaves/:id` | Delete leave request |

---

## Project Folder Structure

```text
Assignment/
├── package.json                  # Root helper scripts
├── docker-compose.yml            # One-command local PostgreSQL 16
├── render.yaml                   # Render blueprint (PostgreSQL + Backend API)
├── README.md
├── backend/
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma         # PostgreSQL schema, enums, relations & indexes
│   │   └── seed.ts               # Idempotent seed + real sample PDF generator
│   └── src/
│       ├── config/               # env.ts, prisma.ts, upload.ts
│       ├── controllers/          # auth, dashboard, candidate, employee, attendance, leave
│       ├── middlewares/          # auth.middleware.ts, error.middleware.ts, validate.middleware.ts
│       ├── routes/               # Modular Express routers (/api/*)
│       ├── services/             # Business logic & Prisma ACID transactions
│       ├── utils/                # AppError, asyncHandler, jwt, pdfGenerator
│       ├── validators/           # Zod schemas
│       ├── app.ts
│       └── server.ts
└── frontend/
    ├── .env.example
    ├── vercel.json               # SPA routing rewrites for Vercel
    └── src/
        ├── components/
        │   ├── ui/               # Reusable design-system primitives
        │   ├── layout/           # DashboardLayout, ProtectedRoute, PublicRoute
        │   ├── candidates/       # CandidateModal, PromoteCandidateModal
        │   ├── employees/        # EmployeeModal
        │   └── leaves/           # CreateLeaveModal, LeaveCalendarPanel
        ├── hooks/                # useDebounce, useSessionTimeout
        ├── lib/                  # Axios client (JWT + 401 auto-logout), utils, constants
        ├── pages/                # Login, Register, Dashboard, Candidates, Employees, Attendance, Leaves, 404
        ├── services/             # Typed API modules
        ├── store/                # Zustand stores (authStore, toastStore, uiStore)
        └── types/                # Shared TypeScript interfaces
```

---

## Troubleshooting

- **`P1001: Can't reach database server`**: Confirm PostgreSQL is running (`pg_isready` or Windows Services → `postgresql-x64-*`) and that the host/port/password in `backend/.env` are correct.
- **`P1000: Authentication failed`**: Double-check the PostgreSQL password in `DATABASE_URL`. Special characters in passwords (like `@`, `#`, `/`) must be URL-encoded (e.g., `@` → `%40`).
- **CORS Error in Browser**: Ensure `CLIENT_URL` in `backend/.env` (or Render env vars) matches your exact frontend URL without a trailing slash (e.g., `http://localhost:5173` or `https://your-app.vercel.app`).
- **Port 5000 Already in Use**: Change `PORT=5001` in `backend/.env` and update `VITE_API_URL=http://localhost:5001/api` in `frontend/.env`.

---

## Preparing Submission (GitHub + ZIP)

1. Initialize and push to GitHub (`.gitignore` already excludes `node_modules`, `.env`, and `dist`):
   ```bash
   git init
   git add .
   git commit -m "feat: complete Vighnotech HRMS PERN dashboard"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```
2. To create a clean submission ZIP (excluding `node_modules` and `dist`):
   ```bash
   git archive --format=zip --output=vighnotech-hrms-assignment.zip HEAD
   ```
