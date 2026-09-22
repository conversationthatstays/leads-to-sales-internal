# Pipeline OS — Lead-to-Sales Management Platform

An internal SaaS application for managing the full sales lifecycle: **Lead → Contacted → Qualified → Opportunity → Proposal → Negotiation → Won/Lost → Customer → Revenue.**

Built for daily use by sales executives, sales managers and admins — not a public marketing site.

## Overview

Pipeline OS is a role-based CRM/sales-ops tool covering:

- Lead capture, scoring, duplicate detection, and assignment
- A drag-and-drop Kanban pipeline with Won/Lost capture flows
- Follow-up scheduling and a Today / Upcoming / Overdue / Completed workspace
- Opportunities, a multi-line-item quotation builder with print-to-PDF
- Automatic customer creation on Won deals, with a 360° customer profile
- Tasks, in-app + realtime notifications, and an audit trail
- Reports & analytics (funnel conversion, sources, lost reasons, team performance)
- An interactive 3D sales funnel (React Three Fiber) on the dashboard
- Full light/dark theming, command-palette search (⌘K), and a responsive mobile layout

## Architecture & Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 + shadcn/ui (Base UI primitives) |
| Motion | Framer Motion (UI), React Three Fiber / drei (3D funnel) |
| Charts | Recharts |
| Backend | Supabase (Postgres, Auth, Storage, Realtime, Row Level Security) |
| Hosting | Vercel |

**Data flow:** Server Components fetch directly from Supabase (`lib/data/*`) using the SSR client; mutations go through Server Actions (`lib/actions/*`) which write to Postgres, log to `audit_logs`, and `revalidatePath` the affected routes. Realtime (notifications) uses the Supabase JS client from the browser. Row Level Security is the source of truth for authorization — the UI hides what a role shouldn't act on, but the database enforces it independently.

### Folder structure

```
src/
  app/
    (auth)/            login, forgot-password, reset-password
    (dashboard)/        every authenticated module (dashboard, leads, pipeline, ...)
  components/
    ui/                 shadcn/ui primitives
    dashboard/ leads/ pipeline/ followups/ quotations/ customers/ tasks/ reports/ settings/
    layout/              sidebar, topbar, command palette, quick-add, notifications
    shared/              empty states, badges, pagination
  lib/
    actions/             Server Actions (mutations)
    data/                 Server-side data fetchers
    supabase/            browser / server / middleware Supabase clients
    format.ts constants.ts utils.ts
  types/database.ts       hand-written types mirroring the SQL schema
  proxy.ts                 Next.js proxy/middleware (session refresh + route protection)
supabase/
  migrations/0001_init.sql  full schema, RLS policies, triggers, realtime publication
  seed.sql                  demo data (Indian B2B scenario)
```

## User Roles

| Role | Access |
|---|---|
| **Admin** | Everything: users, roles, pipeline stages, lead sources, products, settings, all leads/customers/reports, audit logs |
| **Sales Manager** | Team leads, reassignment, pipeline, opportunities, quotations, dashboards/reports for the team |
| **Sales Executive** | Their assigned leads, activities, follow-ups, opportunities, quotations; can mark deals won/lost |

Enforced in two layers: Postgres RLS policies (`supabase/migrations/0001_init.sql`) using `is_admin()` / `is_manager_or_admin()` helper functions, and UI-level conditionals in Server Components (e.g. `settings/page.tsx` hides admin-only tabs).

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run `supabase/migrations/0001_init.sql` (schema, RLS, triggers, realtime).
3. Copy your Project URL and anon key from **Project Settings → API**.

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # server-only, never exposed to the client
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 4. Create your first users

Sign up through the app's **/login → Create an account** flow (this creates a `profiles` row automatically via a Postgres trigger, defaulted to `sales_executive`). Then, in the Supabase SQL editor, promote your admin account:

```sql
update profiles set role = 'admin' where email = 'you@company.com';
```

Create a couple more accounts (a manager, one or two executives) the same way, and set their roles/manager relationships similarly.

### 5. Load demo data (optional but recommended)

After you have at least one profile, run `supabase/seed.sql` in the SQL editor. It creates lead sources, pipeline stages, products, and a realistic set of Indian B2B demo leads/customers/follow-ups/quotations attached to your real users.

### 6. Run the dev server

```bash
npm run dev
```

Visit `http://localhost:3000` — you'll be redirected to `/login`.

## Database Migrations

All schema changes live in `supabase/migrations/`. Apply them via the Supabase SQL editor, or with the Supabase CLI:

```bash
supabase link --project-ref your-project-ref
supabase db push
```

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import it into Vercel.
3. Add the same environment variables from `.env.local` in **Project Settings → Environment Variables**.
4. Deploy. `npm run build` is verified to pass cleanly (TypeScript + ESLint + Next build) before every commit.
5. In Supabase, add your Vercel deployment URL to **Authentication → URL Configuration → Redirect URLs** (needed for password-reset and email-confirmation links).

## Test Accounts

There are no seeded auth users (Supabase requires real sign-up, not raw SQL inserts). After running the steps above you'll have your own admin/manager/executive accounts. A suggested pattern used throughout the seed data:

- `admin@yourcompany.com` → role `admin`
- `manager@yourcompany.com` → role `sales_manager`
- `exec1@yourcompany.com`, `exec2@yourcompany.com` → role `sales_executive`, `manager_id` pointing at the manager

## Notable Implementation Details

- **3D Sales Funnel** — `components/dashboard/sales-funnel-3d.tsx`, a lightweight React Three Fiber scene (stacked extruded trapezoids, one per stage, sized by lead count/value). Dynamically imported with `ssr: false` and a skeleton fallback so it never blocks page load; clicking a stage deep-links to `/leads?stage=...`.
- **Pipeline Kanban** — native HTML5 drag-and-drop (no extra dependency) with a keyboard-accessible per-card stage `<Select>` as a fallback for touch/keyboard users. Dropping into a Won/Lost column opens a confirmation dialog that captures final value/closing notes or lost reason/competitor before committing.
- **Quotation PDF** — a print-styled quotation view (`/quotations/[id]`) using `window.print()` with print-specific Tailwind classes, avoiding a heavy PDF-generation dependency while still producing a clean, save-as-PDF-ready document.
- **Lead scoring** — a simple, transparent 0–100 heuristic in `lib/actions/leads.ts` (`computeLeadScore`) based on budget, deal value, priority, requirement detail, and whether a closing date is set. Deliberately simple for V1; see "Future AI Features" below for where a model-driven score would plug in.
- **Audit logging** — every stage change, reassignment, win/loss, and settings change writes to `audit_logs` (actor, action, entity, old/new value, timestamp), visible to Admins under Settings → Audit Log.
- **Realtime** — the notification bell subscribes to Postgres changes on `notifications` via Supabase Realtime; new notifications (lead assigned, overdue follow-up, deal won, etc.) appear without a page refresh.

## Future AI Enhancements (architecture hooks, not built in V1)

The schema and action layer were kept intentionally simple so these can be added without a redesign:

- **AI Lead Scoring / Deal Risk Prediction** — replace `computeLeadScore()` with a call to a scoring endpoint; the `lead_score` column and UI already exist.
- **AI Lead Summary / Conversation Summary** — `lead_activities` and `lead_notes` already capture a structured timeline that a summarization call could consume.
- **Follow-up / WhatsApp message generation** — `follow_ups.next_action` and the Quick Actions on the Follow-ups page are natural insertion points.
- **Sales Forecast / Stale Lead Detection** — `lib/data/reports.ts` already aggregates the raw signals (stage, age, probability) a forecasting job would need.
- **Sales Assistant Chatbot** — the command palette (⌘K) is already a natural surface to extend with a chat entry point.

## What's Implemented vs. What's Deferred

**Fully implemented and wired end-to-end:** Authentication (sign up/in, forgot/reset password), role-based access (DB + UI), dashboard with live KPIs and 3D funnel, lead CRUD with duplicate detection and scoring, lead detail (activity timeline, notes, contact info), follow-up scheduling/completion, drag-and-drop pipeline with Won/Lost flows, opportunities, multi-line quotation builder with PDF export, automatic customer creation on Won + 360° customer profile, tasks, reports/analytics with drill-down, team performance, in-app + realtime notifications, audit log, full light/dark theming, global search (⌘K), quick-add, responsive/mobile layout, Supabase RLS.

**Intentionally simple in V1 (noted above, not hidden):** lead scoring is a rule-based heuristic rather than an ML model; quotation "PDF" is print-to-PDF rather than a server-rendered PDF file; pipeline stage reordering, email sending, and WhatsApp/SMS integrations are not built (the Quick Actions exist as `tel:`/`mailto:` links only, since no messaging provider was specified). No button in the UI is a dead end — every visible action is wired to real Supabase reads/writes.

## Scripts

```bash
npm run dev      # start dev server
npm run build    # production build (TypeScript + ESLint + Next build)
npm run start    # run the production build
npm run lint     # ESLint
```
