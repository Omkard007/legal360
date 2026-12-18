# Legal360 — AI-Powered Legal Case Management & Document Intelligence

Legal360 is a unified full-stack Next.js application built for **Advocates**, **Clients**, and **Administrators** to manage legal cases, private legal documents, OCR & AI-assisted document analysis, MySQL FULLTEXT search, verified case timelines, and hearing schedules calibrated to `Asia/Kolkata` (IST).

> **Important Notice**: Legal360 is designed to assist qualified legal professionals. AI-generated summaries, extracted dates, legal sections, and timeline suggestions are always marked **Unverified** until reviewed and approved by an advocate, and do not constitute legal advice.

---

## Core Capabilities

- **Role-Based Portals (`/advocate`, `/client`, `/admin`)**: Single Clerk application backed by MySQL authorization, advocate Bar Council approval, and strict server-side isolation.
- **Case & Client Management**: Normalized MySQL schema via Prisma ORM, AES-256-GCM encrypted private advocate notes, client contact directory, and single-use SHA-256 hashed invitation tokens.
- **Private Document Vault**: File-signature, MIME, extension, and size validation (default 10 MB) with private Supabase Storage and short-lived signed download URLs.
- **Document Processing & AI Intelligence**: Server-side digital PDF extraction (`unpdf`), bounded browser-side OCR (`PDF.js` + `Tesseract.js`), and server-only Google Gemini structured JSON extraction validated with Zod.
- **Intelligent Search**: Parameterized MySQL `FULLTEXT` search scoped at the database level to authorized cases and advocate-approved summaries, plus keyword-based related case discovery.
- **Hearings, Timelines & Reminders**: Month calendar view, chronological verified timelines, configurable reminder offsets (`0`, `1`, `3`, `7` days), in-app notifications, and a `CRON_SECRET`-secured scheduled reminder endpoint.

---

## Technology Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript (strict mode)
- **UI**: Tailwind CSS v4, Radix UI primitives, Lucide React, Motion, Recharts, React Hook Form, Zod, Sonner, `date-fns`
- **Database**: MySQL + Prisma ORM + MySQL `FULLTEXT` indexes
- **Authentication**: Clerk Next.js SDK + Svix webhook verification + Multi-session support
- **AI**: Google Gen AI SDK (`@google/genai`) with Zod structured validation
- **Document Processing**: `unpdf`, `pdfjs-dist`, `tesseract.js`, Supabase Storage

---

## Folder Structure

```text
legal360/
├── app/
│   ├── (marketing)/        # Public pages (/, /features, /how-it-works, /about, /contact, /privacy-policy, /terms-of-service)
│   ├── (auth)/             # Auth & onboarding (/sign-in, /sign-up, /onboarding, /pending-approval, /unauthorized, /account-suspended)
│   ├── (dashboard)/        # Role portals (/advocate/*, /client/*, /admin/*)
│   └── api/                # REST-style Route Handlers (/cases, /clients, /documents, /search, /hearings, /timeline, /reminders, /notifications, /admin/*, /webhooks/clerk, /cron/reminders)
├── components/             # UI primitives, marketing sections, dashboard shell, case/document/analysis/tracking workspaces
├── lib/                    # Auth guards, Prisma singleton, AES-256-GCM encryption, Gemini AI, Supabase storage, OCR, Zod schemas
├── services/               # Reusable server-side business logic
├── prompts/                # Legal document analysis master prompt
├── prisma/                 # MySQL schema & optional development seed script
├── scripts/                # CLI administrator provisioning script
├── tests/                  # Vitest unit/integration tests & Playwright E2E smoke tests
├── proxy.ts                # Next.js 16 proxy integration for Clerk route protection
└── .env.example            # Empty environment variable template
```

---

## Local Installation

```bash
npm install
npx prisma generate
```

Copy `.env.example` to `.env.local` (never commit `.env.local`) and populate the required values.

### Required Environment Variables

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public | Clerk publishable key |
| `CLERK_SECRET_KEY` | Server | Clerk secret key |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Server | Svix signing secret from Clerk Webhooks |
| `DATABASE_URL` | Server | MySQL connection string (`mysql://user:pass@host:3306/legal360`) |
| `GEMINI_API_KEY` | Server | Google Gemini API key |
| `GEMINI_MODEL` | Server | Gemini model identifier (defaults to `gemini-2.5-flash`) |
| `SUPABASE_URL` | Server | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Supabase service role key (never expose to browser) |
| `SUPABASE_STORAGE_BUCKET` | Server | Name of **private** Supabase Storage bucket |
| `APP_ENCRYPTION_KEY` | Server | 64-char hex (32-byte) key for AES-256-GCM field encryption |
| `APP_URL` / `NEXT_PUBLIC_APP_URL` | Server/Public | Base URL (e.g., `http://localhost:3000`) |
| `CRON_SECRET` | Server | Bearer secret protecting `/api/cron/reminders` |
| `MAX_UPLOAD_SIZE_MB` | Server | Optional upload limit in MB (defaults to `10`) |

Generate a 32-byte hex `APP_ENCRYPTION_KEY`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Database Setup (MySQL & Prisma)

1. Create a MySQL 8.0+ database named `legal360`.
2. Run initial migration:
   ```bash
   npx prisma migrate dev --name init
   ```
3. For production deployments:
   ```bash
   npx prisma migrate deploy
   ```

---

## Clerk Configuration

1. Create a Clerk application with Email/Password and Google OAuth enabled.
2. **Multi-session handling**: In Clerk Dashboard, go to **Sessions → Multi-session handling → Enable**. Legal360 automatically detects active account switches, clears stale client caches, resolves the new database role via `/api/me`, and redirects to the appropriate portal.
3. **Webhook setup**: Point a Clerk webhook endpoint to `https://<your-domain>/api/webhooks/clerk` subscribing to `user.created`, `user.updated`, and `user.deleted`. Copy the signing secret into `CLERK_WEBHOOK_SIGNING_SECRET`.

---

## Administrator Provisioning

Administrators cannot register through public sign-up or `/onboarding`. Create an administrator using the CLI script after signing up the user in Clerk:

```bash
npm run admin:provision -- --clerk-id user_xxxxx --email admin@domain.com --name "Platform Admin"
```

---

## Supabase Private Storage Setup

1. Create a **Private** storage bucket in Supabase (e.g., `legal360-documents`). Do **not** make the bucket public.
2. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET` in server environment variables.

---

## Development, Demo Data & Testing

```bash
# Development server
npm run dev

# Optional development-only demo data (uses fictional Indian legal cases)
npm run prisma:seed

# Type checking
npm run typecheck

# Unit & authorization tests
npm test

# Production build
npm run build

# Playwright E2E smoke tests (requires built app)
npm run test:e2e
```

---

## Security & Known Limitations

- **Encryption vs. FULLTEXT Search Trade-off**: Confidential advocate notes and raw extracted document text are encrypted with AES-256-GCM and cannot be queried by MySQL `FULLTEXT` indexes. Only case metadata and explicitly advocate-approved summaries/legal sections are indexed in `CaseSearchIndex`.
- **External AI Confidentiality**: Initiating document analysis transmits extracted text over TLS to the configured Google Gemini API. Ensure your Gemini API terms align with client confidentiality obligations before analyzing real client matters.
- **Rate Limiting**: Built-in rate limiting uses an in-memory sliding window per server instance; for multi-region serverless scaling, back it with Redis.
- **Scheduled Reminders**: `/api/cron/reminders` requires `Authorization: Bearer <CRON_SECRET>` and can be triggered by Vercel Cron or an external scheduler. Email/SMS delivery is not enabled unless an external messaging provider is explicitly integrated.

---

## Vercel Deployment

1. Provision a remotely accessible MySQL 8.0+ database and run `npx prisma migrate deploy`.
2. Configure all required server and public environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables**.
3. Ensure `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, and `CLERK_WEBHOOK_SIGNING_SECRET` are set for your production Clerk instance, and update your Clerk webhook URL to `https://<your-vercel-domain>/api/webhooks/clerk`.
4. (Optional) Configure a Vercel Cron job hitting `/api/cron/reminders` with `Authorization: Bearer <CRON_SECRET>`.
5. Deploy with `vercel --prod` or via GitHub integration (`npm run build` runs `prisma generate && next build`).

