# Sutra Health Backend (WhatsApp tracking + health screening API)

Separate Node.js + Express backend for the Next.js site in the parent folder.

## What this backend does

- `POST /api/health-screenings` - saves a patient health screening, generates a unique Patient ID (`HLT-xxxxxx`) for every submission (each assessment gets its own patient row and ID, even for repeat submissions), calculates BMI, stores the record, and returns the same dynamic 21-point lifestyle report text as the web form (Title: `PERSONALIZED HEALTH & LIFESTYLE ASSESSMENT REPORT`; sections A-C: Patient Information, Vitals, Lifestyle Assessment Summary; followed by Follow-up Yoga Sequence, Appointment & Contact Details, and Important Note & Disclaimer; English or Hindi). Vitals includes recorded BP with category, weight/height, BMI with category, heart rate, blood sugar and optional medical history. Patient Information shows `Overall Score: 10 out of 21 (48%) — POOR (🔴)`. Section C groups the 21 questions into three 7-point colored-circle groups: `🔴 Avoid items` (`Score: 3/7 (Poor)`, `Advice: Avoid`, then the item titles), `🟢 Score: 4/7 (Average)` = Consume more of, and `🟡 Score: 3/7 (Poor)` = Follow these healthy practices, listing only the titles for unhealthy answers. Circle colors are shown as colored circle symbols only; the words "red/green/yellow sphere" are not written. Circle group bands: Poor 0-3, Average 4-5, Good 6-7. Follow-up Yoga Sequence shows the therapeutic yoga link; Appointment & Contact Details shows only the appointment link, contact number and website. No extra sections, advice sentences, acknowledgements, links or footers are added. Overall score bands: POOR 0-10, AVERAGE 11-15, GOOD 16-21. All 21 `lifestyleAnswers` are required; accepts raw Yes/No answers (`1` = Yes, the default) or legacy healthy-habit points (`1` = healthy). If `lifestyleScore` is present it is used to detect the format, and `lifestyleAnswersFormat: "raw" | "stored"` can be sent explicitly. There is no static report fallback.
- `GET /api/health-screenings` - admin-only list of screening records (supports `search`, `from`, `to`, `source`, `page`, `limit`; add `format=csv` to export CSV).
- `POST /api/whatsapp/click` - records WhatsApp button clicks (page URL + timestamp). **Does not collect phone numbers.**
- `POST /api/whatsapp/send-report` - admin-only; rebuilds the dynamic report from the patient's latest saved assessment responses and sends it via the Meta WhatsApp Cloud API to the patient's registered mobile number (`assessmentId`, `patientCode`, or `mobileNumber`). Returns `WHATSAPP_NOT_CONFIGURED` (HTTP 503) when Meta credentials are absent.
- `GET /api/admin/whatsapp/*` - protected admin endpoints for dashboard stats/customers/messages.

> WhatsApp report delivery uses the Meta WhatsApp Cloud API (`META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID`, optional `META_GRAPH_API_VERSION`). The report is generated dynamically from the latest saved `lifestyle_answers` and split into multiple text messages if it exceeds the WhatsApp 4096-character text limit. Recipient numbers are normalized to `91XXXXXXXXXX` for 10-digit Indian mobiles. If credentials are not configured the endpoint fails gracefully instead of using a static report. Business-initiated free-form messages require an open WhatsApp customer-service window; otherwise Meta may require an approved template.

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

The assessment form (`app/assessment/ScoreQuestionnaire.tsx`) posts to the same-origin Next.js route `POST /api/health-screenings`, which saves directly to Supabase using `SUPABASE_SECRET_KEY`. This avoids browser-side "Failed to fetch" errors when the Express service is unavailable. The result screen offers click-to-chat sharing on WhatsApp, copy-to-clipboard, PDF download and print. The same-origin `POST /api/health-screenings/whatsapp` route remains available for the admin health screenings page to send the dynamically rebuilt report to the patient's registered WhatsApp number (configure `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID` and optional `META_GRAPH_API_VERSION` in the Next.js `.env.local`). The Express service serves the admin listing/CSV export, WhatsApp tracking, and admin WhatsApp report sending endpoints.

## Admin dashboard

- WhatsApp dashboard: `/admin/whatsapp` (login: `/admin/whatsapp/login`)
- Health screening records: `/admin/health-screenings`
- The backend authorizes admin API access by checking the signed-in user's email against `ADMIN_EMAILS`.

Add your admin user in Supabase Auth (Email/Password) and include that email in `ADMIN_EMAILS`.

## API quick reference

Public:

- `POST /api/health-screenings` - create screening + return dynamic `report` and `reportText` (same builder as the web report)
- `node scripts/backfill-dynamic-reports.mjs` (from `backend/`) - rebuilds stored `report_text` in `health_records` from saved answers and health measurements, including reports created before the colored-circle A-C format was added.
- `node scripts/split-shared-patient-records.mjs` (from `backend/`) - one-time repair for older website submissions that shared one Patient ID across repeat assessments; splits those records into separate patient rows with unique Patient IDs and rebuilds their report text. Supports `--dry-run`.
- `POST /api/whatsapp/click` - record WhatsApp button click

> The report modules in `backend/src/report/` are generated from `lib/` so the web and WhatsApp flows stay in sync. After changing content or logic in `lib/lifestyle-report.ts`, `lib/report-builder.ts`, `lib/report-text.ts`, or `lib/report-content/*`, run `node scripts/sync-backend-report.mjs` from the repository root. Run `npm run verify-report` from the repository root to execute the validation (the exact sample report format, three response profiles — mostly healthy, mixed, mostly unhealthy; checks Patient Information, Vitals, the red/green/yellow 7-point sphere groups with score bands, item titles only for unhealthy answers, no extra sections/advice/acknowledgements/links/footers, no question/answer leaks, stored-answer rebuild parity and WhatsApp chunking).

Admin (require `Authorization: Bearer <supabase-access-token>` and allowed email):

- `POST /api/whatsapp/send-report` - send the dynamic report to the patient's WhatsApp number
- `GET /api/health-screenings?search=&from=&to=&source=&page=&limit=&format=csv`
- `GET /api/admin/whatsapp/stats`
- `GET /api/admin/whatsapp/customers?search=&from=&to=&page=&limit=`
- `GET /api/admin/whatsapp/messages?search=&from=&to=&page=&limit=`
- `GET /api/admin/whatsapp/customers/:id/conversation`

## Notes / security

- Never put `SUPABASE_SERVICE_ROLE_KEY` in frontend code.
- Admin API access is restricted by Supabase Auth token + `ADMIN_EMAILS`.
- Patient consent is required before saving a health screening.
- The health report is delivered as plain text to the patient's registered WhatsApp number or shared by the patient; no private public report URL is generated. Meta credentials stay server-side only.
