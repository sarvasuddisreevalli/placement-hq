# Sreevalli's Placement HQ

A private, single-owner placement preparation, roadmap execution, daily planning, and analytics web application built with React, TypeScript, Vite, Tailwind CSS, Recharts, and Supabase.

## Features

- **4-Phase Placement Roadmap (317 topics across 34 tracks)**:
  - **Phase 1: Core Tracks** (DSA & CP, Programming Languages, Full Stack, AI & ML, DevOps & Cloud, Core CS, System Design, Aptitude, Communication & Interviews)
  - **Phase 2: Advanced Skills** (14 advanced engineering tracks)
  - **Phase 3: Specialization** (5 independent specialization tracks with Primary & Secondary focus selection)
  - **Phase 4: Industry-Level Projects & Placements** (6 execution & interview tracks)
- **Command Center Dashboard**: Overall/phase/track completion metrics, weekly & daily productivity charts, interactive Today's Tasks, overdue/upcoming deadlines, quick topic completion, and personalized focus notes.
- **Task Management**: Every roadmap topic is an independent task with status (`Not Started`, `In Progress`, `Completed`), priority, difficulty, start date, deadline, estimated/actual hours, and notes — plus full support for custom tasks. Completed history is preserved when reopening tasks.
- **Daily Planner**: Schedule daily blocks, assign roadmap topics, track estimated vs. actual minutes, compute daily completion scores, view weekly summaries, and log manual study sessions. Unfinished tasks stay on their planned date.
- **XP & Achievement Badges**: Automatic XP (`10`/`20`/`30` by difficulty, `+100` track bonus, `+500` phase bonus) stored in an immutable `xp_transactions` ledger to prevent duplicate awards, plus 8 milestone badges and level progression.
- **Analytics & Settings**: Interactive Recharts dashboards, dark/light theme sync, password updates, JSON/CSV exports, and progress reset with confirmation.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI primitives, Lucide React, Recharts, Sonner
- **Backend & Auth**: Supabase (PostgreSQL + Row Level Security + Email/Password Auth)
- **Deployment**: Vercel (`vercel.json` SPA routing included)

## 1. Local Development Setup

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local` with your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_OWNER_EMAIL=your-email@example.com
```

Start the dev server:

```bash
npm run dev
```

## 2. Supabase Database & Auth Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and execute the migration & seed scripts **in order**:
   1. `supabase/migrations/001_schema.sql` — Tables, constraints, indexes, and profile trigger
   2. `supabase/migrations/002_rls.sql` — Row Level Security policies (`auth.uid()` owner-only access)
   3. `supabase/migrations/003_achievements.sql` — Seeds the 8 achievement badges
   4. `supabase/seed/004_roadmap.sql` — Seeds all 4 phases, 34 tracks, 317 topics, and 5 Phase 3 specializations
   *(Optional: run `node scripts/generate-seed.mjs` if you ever regenerate `004_roadmap.sql`.)*
3. **Configure Private Single-Owner Auth**:
   - In Supabase Dashboard → **Authentication → Providers → Email**, make sure **Enable Email Signup** is turned **OFF** (or disable new user signups in **Authentication → Sign In / Up**).
   - Create your single owner account manually under **Authentication → Users → Add user** using the same email as `VITE_OWNER_EMAIL`.
   - Under **Authentication → URL Configuration**, add your local (`http://localhost:5173`) and production Vercel URLs to **Site URL** / **Redirect URLs**.

## 3. Vercel Deployment

1. Push this repository to GitHub (never commit `.env` or `.env.local`).
2. Import the repository in [Vercel](https://vercel.com).
3. Configure **Environment Variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_OWNER_EMAIL`
4. Deploy. `vercel.json` configures SPA fallback rewrites to `/index.html` so all routes (`/roadmap`, `/planner`, `/tasks`, `/analytics`, `/achievements`, `/settings`, `/login`) work on refresh.

## Verification Commands

```bash
npm run build   # TypeScript type-check + Vite production build
npm run lint    # Oxlint static checks
```
