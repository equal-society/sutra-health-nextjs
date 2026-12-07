# Sutra Health Backend (WhatsApp tracking + admin API)

Separate Node.js + Express backend for the Next.js site in the parent folder.

## What this backend does

- `GET /webhook` — Meta WhatsApp webhook verification (returns `hub.challenge`).
- `POST /webhook` — receives WhatsApp Cloud API events, verifies `X-Hub-Signature-256`, extracts sender phone + message, stores into Supabase (deduped).
- `POST /api/whatsapp/click` — records WhatsApp button clicks (page URL + timestamp). **Does not collect phone numbers.**
- `GET /api/admin/whatsapp/*` — protected admin endpoints for dashboard stats/customers/messages.

> Important: a website click cannot reveal a visitor's WhatsApp number. The number is captured only when the user sends a message and Meta sends a webhook.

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

Run the SQL migration in Supabase SQL Editor (or psql):

- `sql/001_whatsapp_schema.sql`

Tables created:
- `whatsapp_customers` (unique `phone_number`)
- `whatsapp_messages` (unique `whatsapp_message_id`, FK -> customer)
- `whatsapp_clicks` (button click tracking)

## Meta WhatsApp Cloud API setup (summary)

1. Create a Meta app + WhatsApp product; get a WhatsApp Business phone number.
2. Get: **Permanent/System User access token**, **Phone Number ID**, **App Secret**.
3. Set env vars: `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID`, `META_APP_SECRET`, `META_VERIFY_TOKEN`.
4. Deploy backend over HTTPS and configure webhook:
   - Callback URL: `https://YOUR-BACKEND/webhook`
   - Verify token: same as `META_VERIFY_TOKEN`
   - Subscribe to `messages` (and other fields you need).
5. Send a WhatsApp message to the business number to generate a webhook event.

## Frontend connection

Set in the Next.js app env (e.g. `.env.local`):

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
```

The WhatsApp floating button (`components/shared/WhatsAppFloat.tsx`) calls `POST /api/whatsapp/click` and then opens WhatsApp.

## Admin dashboard

- Page: `/admin/whatsapp` (Next.js)
- Login: `/admin/whatsapp/login` (Supabase Auth email/password)
- The backend authorizes admin API access by checking the signed-in user's email against `ADMIN_EMAILS`.

Add your admin user in Supabase Auth (Email/Password) and include that email in `ADMIN_EMAILS`.

## Local webhook testing

You need a public HTTPS URL for Meta to reach your local machine. Use a tunnel (ngrok/cloudflared):

```bash
# terminal 1
cd backend
npm run dev

# terminal 2 (example)
ngrok http 5000
```

Then set Meta webhook callback URL to `https://<ngrok-id>.ngrok.io/webhook`.

### Manual verification test (GET)

```bash
curl "http://localhost:5000/webhook?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=12345"
# expected: 12345
```

### Manual POST test (signature required)

The POST endpoint rejects requests without a valid `X-Hub-Signature-256`. For local dev only, you can temporarily comment out signature enforcement, or generate a signature:

```bash
node scripts/sign-webhook-payload.mjs '{"object":"whatsapp_business_account","entry":[]}'
```

(See `scripts/sign-webhook-payload.mjs`.)

## API (admin) quick reference

All admin endpoints require: `Authorization: Bearer <supabase-access-token>`

- `GET /api/admin/whatsapp/stats`
- `GET /api/admin/whatsapp/customers?search=&from=&to=&page=&limit=`
- `GET /api/admin/whatsapp/messages?search=&from=&to=&page=&limit=`
- `GET /api/admin/whatsapp/customers/:id/conversation`

## Notes / security

- Never put `SUPABASE_SERVICE_ROLE_KEY`, `META_ACCESS_TOKEN`, or `META_APP_SECRET` in frontend code.
- Webhook signature is verified using `META_APP_SECRET`.
- Message dedupe uses unique `whatsapp_message_id`; customer dedupe uses unique `phone_number`.
- Webhook handler returns 200 after receipt to avoid Meta retry storms.
