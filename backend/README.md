# Sutra Health Backend (WhatsApp tracking + health screening API)

Separate Node.js + Express backend for the Next.js site in the parent folder.

## What this backend does

- `POST /api/health-screenings` - saves a patient health screening, generates a Patient ID, calculates BMI, stores the record, and returns the same dynamic 21-point lifestyle report text as the web form (sections A-H, English or Hindi). All 21 `lifestyleAnswers` are required; accepts raw Yes/No answers (`1` = Yes, the default) or legacy healthy-habit points (`1` = healthy). If `lifestyleScore` is present it is used to detect the format, and `lifestyleAnswersFormat: "raw" | "stored"` can be sent explicitly. There is no static report fallback.
- `GET /api/health-screenings` - admin-only list of screening records (supports `search`, `from`, `to`, `source`, `page`, `limit`; add `format=csv` to export CSV).
- `POST /api/whatsapp/click` - records WhatsApp button clicks (page URL + timestamp). **Does not collect phone numbers.**
- `GET /api/admin/whatsapp/*` - protected admin endpoints for dashboard stats/customers/messages.

> Important: a website click cannot reveal a visitor's WhatsApp number. Health reports are shared as text by the patient (WhatsApp click-to-chat / Web Share) — no paid messaging API is used.

## Setup

```bash
cd backend
npm install
cp .env.example .env
# fill .env values
npm run dev
```

Server default: `http://localhost:5000`.

## Supabase setup

Run the SQL migrations in Supabase SQL Editor (or psql):

- `sql/001_whatsapp_schema.sql` (WhatsApp click/message tables used by existing dashboard)
- `sql/002_whatsapp_customer_source.sql` (existing)
- `sql/003_health_screening.sql` (patients, health_records, health_consents, audit_logs)

## Frontend connection

Set in the Next.js app env (e.g. `.env.local`):

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
```

The assessment form (`app/assessment/ScoreQuestionnaire.tsx`) posts to the same-origin Next.js route `POST /api/health-screenings`, which saves directly to Supabase using `SUPABASE_SECRET_KEY`. This avoids browser-side "Failed to fetch" errors when the Express service is unavailable. The form then opens a pre-filled WhatsApp chat with Sutra Health and offers copy-to-clipboard. The Express service still serves the admin listing/CSV export and WhatsApp tracking endpoints.

## Admin dashboard

- WhatsApp dashboard: `/admin/whatsapp` (login: `/admin/whatsapp/login`)
- Health screening records: `/admin/health-screenings`
- The backend authorizes admin API access by checking the signed-in user's email against `ADMIN_EMAILS`.

Add your admin user in Supabase Auth (Email/Password) and include that email in `ADMIN_EMAILS`.

## API quick reference

Public:

- `POST /api/health-screenings` - create screening + return dynamic `report` and `reportText` (same builder as the web report)
- `node scripts/backfill-dynamic-reports.mjs` (from `backend/`) - replaces old static `"HEALTH SCREENING REPORT"` texts in `health_records` with the dynamic report built from the saved 21 answers.

> The report modules in `backend/src/report/` are generated from `lib/` so the web and WhatsApp flows stay in sync. After changing content or logic in `lib/lifestyle-report.ts`, `lib/report-builder.ts`, `lib/report-text.ts`, or `lib/report-content/*`, run `node scripts/sync-backend-report.mjs` from the repository root.
- `POST /api/whatsapp/click` - record WhatsApp button click

Admin (require `Authorization: Bearer <supabase-access-token>` and allowed email):

- `GET /api/health-screenings?search=&from=&to=&source=&page=&limit=&format=csv`
- `GET /api/admin/whatsapp/stats`
- `GET /api/admin/whatsapp/customers?search=&from=&to=&page=&limit=`
- `GET /api/admin/whatsapp/messages?search=&from=&to=&page=&limit=`
- `GET /api/admin/whatsapp/customers/:id/conversation`

## Notes / security

- Never put `SUPABASE_SERVICE_ROLE_KEY` in frontend code.
- Admin API access is restricted by Supabase Auth token + `ADMIN_EMAILS`.
- Patient consent is required before saving a health screening.
- The health report is shared as plain text by the patient; no private public report URL is generated.
