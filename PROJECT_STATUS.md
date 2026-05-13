# SATalentPro — Project Status & Continuation Guide

> **For any IDE or AI agent continuing this project:** Read this document fully before writing a single line of code. It contains every architectural decision, what has been built, what is pending, and the exact patterns to follow. Do not repeat completed work.

---

## What This Is

SATalentPro is a South African recruitment agency SaaS platform — a direct competitor to Bullhorn, Vincere, and Recruit CRM, built specifically for the South African market with local compliance (POPIA, B-BBEE, Employment Equity), local pricing (ZAR), and AI-powered candidate management via Anthropic's Claude API.

**Business model:** Monthly SaaS subscriptions (R899/R2,499/R5,999) billed via Peach Payments (SA-native payment gateway).

**Target users:** South African recruitment agencies with 1–15 recruiters, currently using legacy tools (Placement Partner, Exelare) or expensive global tools (Bullhorn at ~R1,620/user/month).

---

## Tech Stack (locked — do not change)

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | **Next.js 16.2.6** (App Router) | Uses `proxy.ts` NOT `middleware.ts` — breaking change from Next.js 15 |
| Language | TypeScript (strict) | |
| Styling | Tailwind CSS + shadcn/ui | Components in `src/components/ui/` |
| Database | **Supabase** (PostgreSQL + Auth + RLS) | Project: `cldpqhfnzwtrxgbqhnhv`, region: eu-west-2 (London) |
| AI | **Anthropic Claude API** (`claude-sonnet-4-6`) | `src/lib/claude.ts` |
| Payments | **Peach Payments** (Checkout JS) | SA-native, ZAR, not yet live — credentials needed |
| Auth | Supabase Auth (email/password) | Multi-tenant via `agency_id` on every table |
| Charts | **recharts** | Installed in package.json |
| Routing | Next.js App Router | All pages under `src/app/(dashboard)/` |

---

## Repository Structure

```
app/
├── src/
│   ├── app/
│   │   ├── (dashboard)/          ← All authenticated pages (layout applies)
│   │   │   ├── dashboard/        ← KPI dashboard (real data)
│   │   │   ├── candidates/       ← Candidate CRM (real data)
│   │   │   ├── jobs/             ← Job management (real data)
│   │   │   ├── pipeline/         ← Kanban pipeline (real data)
│   │   │   ├── clients/          ← Client CRM (real data)
│   │   │   ├── placements/       ← Revenue tracking (real data)
│   │   │   ├── analytics/        ← Charts & KPIs (real data)
│   │   │   ├── compliance/       ← EE & POPIA compliance (real data)
│   │   │   ├── settings/         ← Agency + user settings (real data)
│   │   │   └── billing/          ← Plan selection + Peach Payments
│   │   ├── actions/              ← Server Actions ('use server')
│   │   │   ├── candidates.ts     ✅ createCandidate, updateCandidateStatus
│   │   │   ├── jobs.ts           ✅ createJob, updateJobStatus
│   │   │   ├── pipeline.ts       ✅ advanceStage, rejectApplication, placeCandidate
│   │   │   ├── clients.ts        ✅ createClient, updateClient, updateClientStatus
│   │   │   ├── placements.ts     ✅ markInvoicePaid, updateProbationResult
│   │   │   └── settings.ts       ✅ updateAgency, updateUser
│   │   ├── api/
│   │   │   ├── analyze-jd/       ✅ Claude AI job description analysis
│   │   │   ├── billing/
│   │   │   │   ├── checkout/     ✅ Peach Payments checkout session
│   │   │   │   └── webhook/      ✅ Peach webhook handler (HMAC-SHA256 verified)
│   │   │   ├── compliance/
│   │   │   │   └── export/       ✅ EE report CSV export
│   │   │   └── onboard/          ✅ Post-signup agency+user creation (service role)
│   │   ├── auth/
│   │   │   ├── sign-in/          ✅ Email/password login
│   │   │   └── sign-up/          ✅ Registration with agency creation
│   │   ├── billing/
│   │   │   ├── success/          ✅ Post-payment confirmation page
│   │   │   └── cancel/           ✅ Abandoned checkout page
│   │   └── page.tsx              ✅ Public landing page (marketing)
│   ├── components/
│   │   ├── ui/                   ← shadcn/ui primitives (do not modify)
│   │   ├── layout/               ← sidebar.tsx, header (auth-aware)
│   │   ├── candidates/           ← candidates-table.tsx (client component)
│   │   ├── jobs/                 ← jobs-view.tsx (client component)
│   │   ├── pipeline/             ← pipeline-board.tsx, candidate-card.tsx, etc.
│   │   ├── clients/              ← clients-table.tsx (client component)
│   │   ├── placements/           ← placements-table.tsx (client component)
│   │   ├── analytics/            ← analytics-view.tsx (recharts, client component)
│   │   ├── compliance/           ← ee-report.tsx (client component)
│   │   ├── settings/             ← settings-view.tsx (client component)
│   │   └── billing/              ← plan-cards.tsx (client component)
│   ├── lib/
│   │   ├── auth-helpers.ts       ← getAgencyUser() — React.cache, use everywhere
│   │   ├── supabase-server.ts    ← createServerSupabaseClient() for RSC/actions
│   │   ├── supabase.ts           ← createClient() for browser components
│   │   ├── claude.ts             ← Anthropic SDK: scoreCandidateAgainstRole,
│   │   │                            generateCandidateSummary, analyzeJobDescription,
│   │   │                            generateInterviewQuestions
│   │   └── peach-payments.ts     ← Peach Payments API client + HMAC verification
│   ├── types/
│   │   └── index.ts              ← All TypeScript interfaces (Candidate, Job, Client,
│   │                                Application, Placement, Agency, User, etc.)
│   └── proxy.ts                  ← Next.js 16 middleware (named 'proxy', not 'middleware')
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql ← Full schema — 9 tables + RLS + enums
├── .env.local                    ← All API keys (see section below)
└── AGENTS.md / CLAUDE.md         ← Points to this file and AGENTS.md
```

---

## Supabase Schema (9 tables, all with RLS)

All tables have `agency_id UUID` for multi-tenancy. RLS policies enforce agency isolation.

| Table | Key Columns | Notes |
|-------|-------------|-------|
| `agencies` | id, name, slug, plan, plan_expires_at, email, province, bbee_level, information_officer_* | plan: 'solo'\|'agency'\|'scale' |
| `users` | id (= auth.uid), agency_id, email, full_name, role | role: 'admin'\|'recruiter'\|'viewer' |
| `clients` | id, agency_id, company_name, industry, province, ee_target_percentage, bbee_level, placement_fee_percentage, status | status: 'active'\|'inactive'\|'prospect' |
| `candidates` | id, agency_id, first_name, last_name, email, phone, province, skills[], industries[], ee_designated_group, popia_consent_given, popia_consent_date, popia_expiry_date, status, source, ai_score | POPIA: consent_date + expiry_date (2yr) required |
| `jobs` | id, agency_id, client_id, title, job_type, seniority_level, province, salary_min/max_ctc, ee_priority, status, filled_date, ai_analysis (JSONB), posted_pnet/careerjunction/linkedin/indeed | status: 'draft'\|'active'\|'on_hold'\|'filled'\|'cancelled' |
| `applications` | id, agency_id, candidate_id, job_id, stage, ai_score, source, rejection_reason, updated_at | stage enum: see PipelineStage type |
| `pipeline_history` | id, application_id, from_stage, to_stage, changed_by, notes, created_at | No updated_at — insert-only audit log |
| `placements` | id, agency_id, application_id, candidate_id, job_id, client_id, placed_by, placement_date, start_date, salary_ctc, placement_fee_percentage, placement_fee_amount, invoice_paid, guarantee_end_date (3mo), probation_end_date, ee_contribution | fee_amount computed at placement time |
| `activities` | id, agency_id, user_id, entity_type, entity_id, action, metadata (JSONB), created_at | No updated_at. entity_id is NOT NULL |

**Critical schema notes:**
- `activities` table: columns are `entity_type`, `entity_id`, `action`, `metadata` — NOT `type`, `description`, `details`
- `pipeline_history` table: NO `changed_at` column — uses `created_at` only
- `users` table: NO `updated_at` column

---

## Architecture Patterns (follow these exactly)

### 1. Server Component → Client Component pattern (all list pages)
```
page.tsx (async Server Component)
  → fetches data from Supabase
  → passes initialX prop to:
      component.tsx ('use client')
        → useState for filters/UI
        → Server Actions for mutations
```

### 2. Auth — always use getAgencyUser()
```typescript
import { getAgencyUser } from '@/lib/auth-helpers'

// In Server Components:
const user = await getAgencyUser()
if (!user) return null

// In Server Actions:
const user = await getAgencyUser()
if (!user) throw new Error('Unauthorized')
```
`getAgencyUser()` uses `React.cache()` — one DB call per render tree. Returns `{ id, agency_id, role, full_name, email }`.

### 3. Multi-tenant data isolation — belt-and-suspenders
```typescript
// Always filter by agency_id even though RLS enforces it
.eq('agency_id', user.agency_id)
```

### 4. Server Actions pattern
```typescript
'use server'
import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'

export async function doSomething(formData: FormData) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.from('table').insert({ ... })
  if (error) throw new Error(error.message)
  revalidatePath('/path')
}
```

### 5. Calling Server Actions from client components
```typescript
const [isPending, startTransition] = useTransition()

function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault()
  const fd = new FormData(e.currentTarget)
  startTransition(async () => {
    await serverAction(fd)
    // update local UI state
  })
}
```

### 6. Supabase join typing — always cast through unknown
Supabase JS infers joins as arrays even for singular relationships. Cast:
```typescript
const job = (app.job as unknown) as { id: string; title: string } | null
```

### 7. Proxy (middleware) — Next.js 16 convention
`src/proxy.ts` exports `proxy` function (NOT `middleware`). The `config.matcher` works identically.

---

## Environment Variables (.env.local)

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://cldpqhfnzwtrxgbqhnhv.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>

# Anthropic
ANTHROPIC_API_KEY=<key>

# Peach Payments (NOT YET CONFIGURED — add credentials from peachpayments.com)
PEACH_PAYMENTS_ENTITY_ID=          ← Get from Peach dashboard
PEACH_PAYMENTS_ACCESS_TOKEN=       ← Get from Peach dashboard
PEACH_PAYMENTS_WEBHOOK_SECRET=     ← Set in Peach webhook config
PEACH_PAYMENTS_TEST_MODE=true      ← Change to false for production

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000  ← Change to production domain

# Not yet implemented (future):
AFRICASTALKING_API_KEY=            ← SMS/WhatsApp
AFRICASTALKING_USERNAME=
RESEND_API_KEY=                    ← Transactional email
RESEND_FROM_EMAIL=noreply@sattalentpro.co.za
CLOUDFLARE_ACCOUNT_ID=             ← Video interviews
CLOUDFLARE_STREAM_API_TOKEN=
```

---

## Claude AI Integration (src/lib/claude.ts)

Four functions already implemented:

| Function | Purpose | Used by |
|----------|---------|---------|
| `analyzeJobDescription(jd)` | Extracts title, level, mustHaves, salaryBenchmark, eeConsiderations | `/api/analyze-jd` → Jobs page dialog |
| `scoreCandidateAgainstRole(candidate, job)` | Returns 0–100 AI match score + reasoning | Not yet wired to a UI trigger |
| `generateCandidateSummary(candidate)` | Creates client-ready paragraph summary | Not yet wired to a UI trigger |
| `generateInterviewQuestions(job, candidate)` | Returns structured interview questions | Not yet wired to a UI trigger |

---

## Completed Features (do not rebuild)

### Phase 1 — Real Data ✅
- [x] `src/lib/auth-helpers.ts` — `getAgencyUser()` with React.cache
- [x] Dashboard — 6 parallel Supabase queries, real KPIs, activity feed, pipeline stage counts
- [x] Candidates page — server fetch, client filter UI, Add Candidate dialog, POPIA consent required
- [x] Jobs page — server fetch (jobs + clients), client filter, New Job dialog with Claude AI JD analysis, real client `<Select>`, `createJob` action
- [x] Pipeline board — replaced SEED constant with real `applications` query, optimistic drag-and-drop, `advanceStage` + `rejectApplication` server actions
- [x] `placeCandidate` — atomic mutation across 6 operations: updates application stage, logs pipeline_history, creates placement row (with computed fee_amount), marks candidate as placed, marks job as filled, logs activity

### Phase 2 — Missing Pages ✅
- [x] Clients page — table with open job counts + placement counts, Add Client dialog, Sheet detail view (EE target, B-BBEE, contact), status toggle
- [x] Placements page — revenue MTD/unpaid cards, table with invoice paid workflow, probation pass/fail, guarantee countdown
- [x] Settings page — two-tab layout (Agency Profile + My Account), Plan card with expiry warning, POPIA information officer fields

### Phase 3 — Billing ✅
- [x] `src/lib/peach-payments.ts` — Checkout JS session creation + HMAC-SHA256 webhook verification
- [x] `api/billing/checkout` — POST route creates Peach session, returns redirectUrl
- [x] `api/billing/webhook` — verifies signature, updates `agencies.plan_expires_at` on successful payment
- [x] Billing page — plan cards (Solo R899/Agency R2,499/Scale R5,999), monthly/annual toggle (20% off), current plan highlighted
- [x] `billing/success` and `billing/cancel` pages
- [x] `proxy.ts` — trial expiry paywall: reads `plan_expires_at` cookie (set from DB on first dashboard hit), redirects expired agencies to `/billing`; `/` exempt (public landing page)

### Phase 4 — Launch Polish ✅
- [x] Analytics page — recharts: revenue by month (bar), placements by month (line), pipeline funnel (horizontal bar), source ROI (pie), EE rate trend (line); 4 KPI cards
- [x] EE & Compliance page — EE summary cards, breakdown by designated group, POPIA issues panel (no consent + expired consent), date-range picker
- [x] `api/compliance/export` — CSV download with full placement EE data
- [x] Landing page — public marketing page at `/` (hero, features, pricing); authenticated users auto-redirect to `/dashboard`

---

## What Is NOT Done Yet (next steps in priority order)

### 🔴 Critical — Required Before First Paying Customer

#### 1. Peach Payments — Live Credentials
**Files:** `.env.local`, `src/lib/peach-payments.ts`

The billing flow is fully built but untested with real credentials. Steps:
1. Sign up at https://peachpayments.com and get test credentials
2. Add `PEACH_PAYMENTS_ENTITY_ID` and `PEACH_PAYMENTS_ACCESS_TOKEN` to `.env.local`
3. Configure webhook URL in Peach dashboard: `https://yourdomain.com/api/billing/webhook`
4. Add `PEACH_PAYMENTS_WEBHOOK_SECRET` to `.env.local`
5. Test with a Solo plan checkout — verify `agencies.plan_expires_at` updates in Supabase
6. The `merchantTransactionId` format is `{agency_id}-{timestamp}`. The webhook handler extracts `agency_id` by splitting on `-` and taking the first 5 parts (UUID has 5 hyphen-separated groups). **Test this extraction logic before going live.**

#### 2. Annual Billing Duration
**File:** `src/app/api/billing/webhook/route.ts`

Currently the webhook always adds 30 days regardless of monthly vs annual. Fix:
- Store `billing` (monthly/annual) in `merchantTransactionId` or Peach custom parameters
- Add 365 days for annual, 30 days for monthly
- Consider using Peach's recurring billing (tokenisation) for auto-renewal

#### 3. plan_expires_at Cookie Refresh After Payment
**Files:** `src/proxy.ts`, `src/app/billing/success/page.tsx`

After a successful payment, the old `plan_expires_at` cookie is still cached. The next dashboard hit will re-query the DB (cookie absent → DB check → set new cookie), so it self-corrects within one navigation. But to be safe, clear the cookie on `/billing/success`:
```typescript
// In billing/success/page.tsx — add a server action or API route to clear the cookie
// so the next proxy hit re-reads from DB with the new expiry
```

#### 4. Email Transactional Flows (Resend)
**Not implemented.** Add:
- Candidate POPIA consent confirmation email
- Interview invitation email
- Client shortlist notification email
- Placement confirmation email

Set up Resend at https://resend.com, add `RESEND_API_KEY` to `.env.local`.

---

### 🟡 High Value — Ship in First Month

#### 5. Score Candidate Against Role (UI trigger)
**File:** `src/components/pipeline/candidate-detail-sheet.tsx`

`scoreCandidateAgainstRole()` is in `src/lib/claude.ts` but never called from the UI. Add an "AI Score" button in the candidate detail sheet that:
1. Calls a new Server Action `scoreCandidate(applicationId)` 
2. Fetches the candidate + job, calls `scoreCandidateAgainstRole(candidate, job)`
3. Updates `applications.ai_score` in Supabase
4. Shows the score on the pipeline card

#### 6. Generate Candidate Summary (Client Shortlist)
**File:** `src/components/pipeline/candidate-detail-sheet.tsx`

`generateCandidateSummary()` exists but isn't used. Add a "Generate Summary" button that creates a client-ready paragraph and stores it in `applications.ai_summary`. Show it in the detail sheet for copy-paste to clients.

#### 7. "Add to Pipeline" from Candidates page
Currently you can add a candidate and create a job, but there's no way to link them (create an `applications` row). Add an "Add to Job" button on the candidates table row that opens a dialog to select a job and sets the initial stage to `cv_review`.

**New Server Action needed:** `createApplication(candidateId, jobId)` → insert into `applications` table.

#### 8. Candidate Profile / Detail View
Currently clicking a candidate row does nothing. Either:
- Add a `CandidateDetailSheet` (similar to pipeline's) — **recommended for MVP**
- Or create `/candidates/[id]` page — more powerful but more work

The sheet should show full profile, edit button, stage history, and AI score trigger.

#### 9. Job Detail / Candidate List per Job
Clicking a job card does nothing. Add a Sheet that shows:
- Job details + requirements
- All applications for this job (from `applications` table)
- "Add Candidate" to this job button
- Status toggle (active → on_hold → filled)

#### 10. Pipeline "Place Candidate" UI
`placeCandidate()` Server Action is fully built in `src/app/actions/pipeline.ts` but there's no UI to trigger it. In `CandidateDetailSheet`, when stage = 'offer', add a "Place Candidate" button that opens a dialog asking for:
- Start date (date picker)
- Agreed salary CTC (number input)

Then calls `placeCandidate(applicationId, { startDate, salaryCtc })`.

#### 11. Sidebar Notification for Plan Expiry
Add a warning banner in the sidebar/header when `plan_expires_at` is within 14 days. The Settings page already has this, but users might not visit settings. The dashboard should show it prominently.

---

### 🟢 Phase 2 Roadmap (Post-Launch)

#### 12. Pnet & CareerJunction API Integration
Post jobs directly to SA job boards. Pnet has a Partner API. This is the #1 differentiator over local competitors.

#### 13. Async Video Interviews
Using Cloudflare Stream. Allow candidate to record answers to preset questions. AI transcription + scoring via Claude.
- `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_STREAM_API_TOKEN` are in `.env.local` but unused
- Create `src/app/api/interviews/` routes

#### 14. Client Portal (White-label)
Separate subdomain (e.g., `clientname.sattalentpro.co.za`) where clients can:
- Review candidate shortlists
- Approve/reject candidates with comments
- See their EE reporting

#### 15. WhatsApp/SMS Notifications (Africa's Talking)
`AFRICASTALKING_API_KEY` is in `.env.local` but unused. Trigger WhatsApp messages to candidates when stage advances.

#### 16. CV Upload & Parsing
Allow PDF/Word upload to candidate profile. Extract structured data via Claude (name, skills, experience, education). Store in Supabase Storage.

#### 17. Interview Question Generator UI
`generateInterviewQuestions()` exists in `src/lib/claude.ts`. Wire it to a button on job detail view.

#### 18. Analytics — Client Profitability
Add top-5 clients by revenue table to the analytics page. Query: `SELECT client_id, SUM(placement_fee_amount) FROM placements GROUP BY client_id ORDER BY 2 DESC LIMIT 5` with client name join.

---

## Known Issues & Notes

1. **Billing `/billing` route placement:** The billing pages are under two separate locations — `src/app/(dashboard)/billing/` (inside the dashboard layout, accessible when logged in) and `src/app/billing/success|cancel/` (outside the dashboard layout, accessible after payment redirect). This is intentional — success/cancel pages must be accessible before re-auth cookie is refreshed.

2. **Proxy paywall query:** The proxy queries `agencies` without filtering by `agency_id` because we're using the user's Supabase session — the RLS automatically filters to the user's agency. The `.single()` call will return their agency.

3. **`not in` filter syntax:** Supabase uses `not('col', 'in', '(val1,val2,val3)')` — without quotes around string values in the parentheses. This works for text enums.

4. **recharts Tooltip formatter:** The `value` parameter type is `ValueType | undefined`. Always use `Number(v)` instead of assuming `v: number`.

5. **Supabase joins return array type:** TypeScript infers foreign key joins as arrays even for singular (many-to-one) relationships. Always cast: `(result.relation as unknown) as ExpectedType | null`.

6. **`users` table has no `updated_at`** — do not try to update it in mutations.

7. **`pipeline_history` has no `changed_at`** — it only has `created_at` (auto-set by PostgreSQL default).

8. **`activities` table columns:** `entity_type`, `entity_id` (NOT NULL, UUID), `action`, `metadata` (JSONB). Do NOT use `type`, `description`, or `details`.

---

## Running the Project

```bash
cd app
npm install
npm run dev     # http://localhost:3000
npm run build   # Production build check
npx tsc --noEmit  # TypeScript check (should be zero errors)
```

**Test user credentials** (pre-seeded in Supabase):
- Email: `admin@sattalentpro.co.za`
- Password: (set during previous session — check with owner)

---

## Git & Deployment

- **Repo:** https://github.com/jacquesgroen88/recruitmentsa.git
- **Deploy target:** Vercel (recommended — zero-config Next.js)
  - Add all `.env.local` variables to Vercel environment variables
  - Change `NEXT_PUBLIC_APP_URL` to the production domain
  - Change `PEACH_PAYMENTS_TEST_MODE` to `false`
  - Set `PEACH_PAYMENTS_WEBHOOK_SECRET` to the value from the Peach dashboard

---

## Agents Available (.claude/agents/)

12 agents are available in `.claude/agents/` for specialized tasks:

| Agent | Best for |
|-------|---------|
| `sa-recruitment-specialist.md` | SA market-specific recruitment logic, POPIA/EE decisions |
| `engineering-backend-architect.md` | System design, database schema, API architecture |
| `engineering-frontend-developer.md` | React/Next.js component decisions |
| `engineering-security-engineer.md` | POPIA compliance, RLS policies, webhook security |
| `engineering-data-engineer.md` | Analytics queries, data pipeline |
| `product-manager.md` | Feature prioritisation, PRD writing |
| `sales-pipeline-analyst.md` | Revenue metrics, pipeline health |
| `sales-outbound-strategist.md` | GTM strategy, candidate sourcing outreach |
| `hr-onboarding.md` | Onboarding flows |
| `compliance-auditor.md` | POPIA audit, EE compliance review |
| `finance-bookkeeper-controller.md` | Invoice/placement fee logic |
| `recruitment-specialist-base.md` | General recruitment workflow |
