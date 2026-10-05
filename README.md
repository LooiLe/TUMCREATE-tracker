# TUMCREATE Progress Tracker

> **A focused internal coordination workspace for TUMCREATE research projects (QUASAR Thrust 1).**  
> Designed to provide clear team visibility across actions, milestone-driven outcomes, calendar events, member availability, and blockers without the administrative overhead of enterprise project management tools.

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features & Modules](#-key-features--modules)
  - [1. Actions Hub & Quarterly Timeline Archive](#1-actions-hub--quarterly-timeline-archive)
  - [2. KPIs & Milestone Checkpoints (3-Tier Hierarchy)](#2-kpis--milestone-checkpoints-3-tier-hierarchy)
  - [3. Project Calendar & Recurrence Engine](#3-project-calendar--recurrence-engine)
  - [4. Members Directory & Alumni Archive](#4-members-directory--alumni-archive)
  - [5. Questions & Blocker Resolution Hub](#5-questions--blocker-resolution-hub)
  - [6. Workspace Administration & Live System Audit Trail](#6-workspace-administration--live-system-audit-trail)
- [Security & Authentication](#-security--authentication)
  - [Institutional Domain Whitelist](#institutional-domain-whitelist)
  - [Email OTP Verification & Password Recovery](#email-otp-verification--password-recovery)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables Setup](#environment-variables-setup)
  - [Database Initialization & Seeding](#database-initialization--seeding)
  - [Running the Application](#running-the-application)
- [Available Scripts](#-available-scripts)
- [User Roles & Permissions](#-user-roles--permissions)
- [Database Architecture](#-database-architecture)

---

## 🎯 Overview

TUMCREATE Progress Tracker is built around five practical team questions:

1. **What is each person doing, and what needs attention next?**
2. **How are we progressing toward the project’s final outcomes?**
3. **What meetings, workshops, and milestones are coming up?**
4. **Who is involved, and what is their current availability status?**
5. **Where are team members blocked, and who can help resolve the issue?**

---

## 🚀 Key Features & Modules

### 1. Actions Hub & Quarterly Timeline Archive (`/`)
- **Default Landing Experience**: Immediate visibility into active tasks grouped by assignee or working area.
- **Dual Action Taxonomy**:
  - **Research Actions**: Strictly bound to one of the project's Working Areas (e.g., Thrust tracks).
  - **Non-Research Actions**: Operational tasks categorised under **General**, **Activity**, or **Collaboration**.
- **Action Completion Workflow**:
  - Custom completion modal capturing optional progress notes and deliverable/output links.
  - Full reopen capability with audit tracking.
- **Quarterly Timeline & History Archive (`/#archive`)**:
  - Aggregates completed actions, completed milestones, resolved questions, and past calendar events.
  - Automatically grouped by calendar quarter (e.g., `2026-Q3`, `2026-Q2`).
  - Filter by type, search query, or quarter selector with deep links to records.

### 2. KPIs & Milestone Checkpoints (3-Tier Hierarchy) (`/kpis`)
- **3-Tier Outcome Architecture**: `Working Area` ➔ `KPI` ➔ `Milestone Checkpoints`.
- **Milestone-Driven Progress Engine**:
  $$\text{KPI Progress \%} = \left( \frac{\text{Completed Checkpoints}}{\text{Total Checkpoints}} \right) \times 100$$
- Working area cards dynamically reflect rolled-up progress from child KPIs.
- Automated progress bars ensure transparent, auditable tracking without subjective manual overrides.

### 3. Project Calendar & Recurrence Engine (`/calendar`)
- **Multiple Views**: Interactive Month view, Agenda view, and compact upcoming lists.
- **Google Calendar-Style Recurrence Engine**:
  - Recurrence frequencies: `daily`, `weekdays` (Mon–Fri), `weekly`, `monthly`, and `custom`.
  - Recurrence end rules: `never`, `until_date`, or `count`.
  - Exception handling (`exception_dates`) for editing/deleting single instances of a series.
- **Participant Rosters**: Tag active project members directly on events.
- **Configurable Categories**: User-managed event categories with customizable color swatches.

### 4. Members Directory & Alumni Archive (`/members`)
- **Two-Tier Directory**:
  - **Active Project Members**: Role badges, institutional titles, and real-time availability status pills (`Active`, `Vacation`, `Sick`, `Away`, `On Leave`) with expected return dates.
  - **Multiple Working Area Assignment**: Display all working tracks assigned to each team member.
  - **Alumni / Former Members Archive**: Preserves institutional memory, historical contributions summary, resignation dates, and attribution without cluttering active team views.

### 5. Questions & Blocker Resolution Hub (`/questions`)
- Asynchronous Q&A board for resolving blockers and sharing technical guidance.
- Priority tagging (`Urgent`, `High`, `Medium`, `Low`) and status workflows (`Open`, `In Discussion`, `Answered`, `Resolved`).
- Author/PI accepted answer markers to surface definitive solutions.

### 6. Workspace Administration & Live System Audit Trail (`/admin`)
- **Restricted Access**: Reserved for Principal Investigators (PI) and designated Administrators.
- **Working Area Management**: Create, edit, reorder, and toggle working areas/tracks dynamically.
- **Member Role & Permission Control**: Update member roles and toggle administrator privileges.
- **Live Queryable Audit Trail**: System activity logger (`audit_log` table) recording timestamps, actors, actions, target entities, and diff details.

---

## 🔒 Security & Authentication

### Institutional Domain Whitelist
To protect research integrity, user registration is restricted to authorized academic and research partner domains.

> [!IMPORTANT]
> **To add or modify authorized email domains:**  
> Edit the `ALLOWED_INSTITUTIONAL_DOMAINS` array in [`src/lib/auth-config.ts`](file:///c:/Users/looil/Desktop/Intern/TUMCREATE/tracker%20software/TUMCREATE%20tracker/src/lib/auth-config.ts):
> ```typescript
> export const ALLOWED_INSTITUTIONAL_DOMAINS: string[] = [
>   'tum-create.edu.sg', // Primary TUMCREATE Research Staff & Fellow Domain
>   'computing.smu.edu.sg',
>   'tum.de',
>   'tum-asia.edu.sg',
>   'ntu.edu.sg',
>   'nus.edu.sg',
>   'create.edu.sg'
> ];
> ```

### Email OTP Verification & Password Recovery
- **Dual Authentication**: Standard email/password login combined with 6-digit OTP codes.
- **Database-Backed Codes**: 10-minute expiry window, 60-second rate-limiting cooldown, and single-use invalidation.
- **SMTP Transport**: Integrates with Gmail SMTP or institutional mail servers via Nodemailer, with an automatic console fallback in local development mode.

---

## 💻 Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | [Next.js 16 (App Router)](https://nextjs.org/) |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) |
| **UI & Styling** | [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/), [Lucide React Icons](https://lucide.dev/) |
| **Database** | [PostgreSQL (Supabase)](https://supabase.com/) |
| **ORM** | [Prisma ORM v6](https://www.prisma.io/) |
| **Authentication** | Bcrypt.js, 6-digit OTP verification, Domain Whitelist |
| **Email Service** | [Nodemailer](https://nodemailer.com/) |
| **Deployment** | [Vercel](https://vercel.com/) |

---

## 📁 Project Structure

```text
TUMCREATE tracker/
├── prisma/
│   └── schema.prisma           # Prisma data models and relations
├── public/                     # Static assets, logos, and icons
├── scripts/                    # Database push, seed, and migration utilities
│   ├── push-db.js              # Push schema migrations
│   ├── seed.js                 # QUASAR Thrust 1 seed fixture data
│   └── ...
├── src/
│   ├── app/                    # Next.js App Router routes & API endpoints
│   │   ├── (auth)/login/       # Login, sign-up & OTP verification pages
│   │   ├── admin/              # Workspace Administration & live audit log
│   │   ├── calendar/           # Interactive project calendar & recurrence
│   │   ├── kpis/               # 3-tier outcome hierarchy (Areas, KPIs, Checkpoints)
│   │   ├── members/            # Member directory & alumni archive
│   │   ├── questions/          # Blocker Q&A hub
│   │   ├── api/                # REST API endpoints (actions, audit-logs, auth, db-check, etc.)
│   │   ├── layout.tsx          # Global layout & notification provider
│   │   └── page.tsx            # Main Actions Hub & Quarterly Timeline Archive
│   ├── components/             # Reusable UI components & modals
│   │   ├── ActionCompletionModal.tsx
│   │   ├── DatabaseStatusBadge.tsx
│   │   ├── DeleteConfirmModal.tsx
│   │   └── ...
│   ├── lib/                    # Core configuration, Prisma client, and helpers
│   │   ├── auth-config.ts      # Institutional email domain whitelist
│   │   ├── prisma.ts           # Prisma database client singleton
│   │   └── ...
│   └── types/                  # Shared TypeScript interfaces & types
├── .env                        # Environment variables (Database & SMTP)
├── package.json
└── tsconfig.json
```

---

## 🛠️ Getting Started

### Prerequisites
- **Node.js**: v20.x or later
- **npm**: v10.x or later
- **PostgreSQL Database**: Supabase instance (or local PostgreSQL)

### Installation

1. Clone the repository and navigate into the application directory:
   ```bash
   cd "TUMCREATE tracker"
   ```

2. Install project dependencies:
   ```bash
   npm install
   ```

### Environment Variables Setup

Create a `.env` file in the `TUMCREATE tracker` root directory with the following variables:

```env
# Database Connection (Supabase PostgreSQL)
DATABASE_URL="postgresql://<USER>:<PASSWORD>@<HOST>:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://<USER>:<PASSWORD>@<HOST>:5432/postgres"

# SMTP Email Configuration (for OTP verification)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_USER="tumcreate.progress@gmail.com"
SMTP_PASS="your-app-password"
EMAIL_FROM="TUMCREATE Progress <tumcreate.progress@gmail.com>"
```

### Database Initialization & Seeding

1. Generate Prisma client:
   ```bash
   npm run db:generate
   ```

2. Push schema changes to your database:
   ```bash
   npm run db:push
   ```

3. Seed initial QUASAR Thrust 1 dataset (Working Areas, Members, KPIs, Checkpoints):
   ```bash
   npm run db:seed
   ```

### Running the Application

Start the local development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📜 Available Scripts

| Script | Command | Description |
|---|---|---|
| `dev` | `npm run dev` | Starts Next.js development server at `localhost:3000` |
| `build` | `npm run build` | Compiles optimized production build |
| `start` | `npm run start` | Runs the production server |
| `lint` | `npm run lint` | Runs ESLint checks |
| `db:push` | `npm run db:push` | Pushes Prisma schema changes to Supabase |
| `db:seed` | `npm run db:seed` | Seeds database with project members and sample data |
| `db:generate` | `npm run db:generate` | Generates Prisma client types |

---

## 👥 User Roles & Permissions

| Role | Permissions & Scope |
|---|---|
| **Principal Investigator (PI)** | Full project access; create/edit working areas, KPIs, and milestone checkpoints; manage calendar events; access Workspace Administration (`/admin`) and live audit logs. |
| **Research Fellow** | Create and manage own research/non-research actions, KPIs, checkpoints, and questions; update own availability status. |
| **Research Engineer** | Create and manage actions, KPIs, checkpoints, calendar events, and question replies; update own availability status. |
| **Research Assistant** | Create and complete assigned actions; contribute to checkpoints and questions; update own availability status. |
| **Administrator** | Access to `/admin` console for working area taxonomy, member role management, and audit log inspection. |

---

## 🗄️ Database Architecture

The persistence layer uses PostgreSQL managed through Prisma ORM:

- `User`: Team members, roles (`pi`, `research_fellow`, `research_engineer`, `research_associate`, `research_assistant`, `intern`), availability, and alumni/resignation metadata.
- `WorkingArea`: 5 research tracks with customizable ordering and active status.
- `ActionItem`: Dual-categorized tasks with completion metadata (progress comments, outputs, and actor).
- `ActionCompletionHistory`: Immutable audit history of action completions and reopens.
- `KPI`: Outcome goals linked to working areas.
- `Milestone`: Milestone checkpoints under KPIs with target dates and completion statuses.
- `CalendarEvent`: Events with Google Calendar-style recurrence rules and participant arrays.
- `CalendarCategory`: Configurable event categories with custom color hexes.
- `Question` & `QuestionAnswer`: Blockers, thread responses, and accepted answers.
- `AuditLog`: System-wide audit records tracking create, update, and delete actions.
- `OtpCode`: Time-sensitive verification codes for institutional email verification.

---

## 📄 License & Attribution

Internal software developed for **TUMCREATE** under the **QUASAR** research programme.  
All rights reserved.
