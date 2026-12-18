# Legal360 Development Progress Checklist

## Phase 1 — Foundation
- [x] Initialize Next.js App Router project with TypeScript strict mode & Tailwind CSS v4
- [x] Install required packages (Clerk, Prisma, Gemini, Supabase, Lucide, Motion, Recharts, RHF, Zod, Sonner, date-fns, unpdf, tesseract.js, pdfjs-dist, svix, Radix UI)
- [x] Configure design system tokens (`#F4F2EA`, `#EAE7DD`, `#393939`, `#FF5C55`, `#E94B44`, `#CC302B`, `#FFFFFF`, `#DCD8CF`, `#77756F`)
- [x] Create `.env.example` and update `.gitignore`
- [x] Design & write `prisma/schema.prisma` for MySQL + Prisma Client + AES-256-GCM encryption

## Phase 2 — Public Website
- [x] Build shared marketing layout (sticky header, mobile drawer, professional footer)
- [x] Build minimal legal/institutional Landing Page (`/`)
- [x] Build public pages: `/features`, `/how-it-works`, `/about`, `/contact`, `/privacy-policy`, `/terms-of-service`

## Phase 3 — Authentication & RBAC
- [x] Integrate Clerk provider & Next.js 16 `proxy.ts` route protection
- [x] Build auth pages (`/sign-in/[[...sign-in]]`, `/sign-up/[[...sign-up]]`, `/onboarding`, `/pending-approval`, `/unauthorized`, `/account-suspended`)
- [x] Implement `/api/webhooks/clerk` with Svix verification & idempotency
- [x] Implement `/api/me` and `/api/onboarding` with role/approval enforcement & multi-session account switching
- [x] Implement server-side authorization helpers (`requireAuth`, `requireRole`, `requireActiveAccount`, `requireApprovedAdvocate`, `requireCaseAccess`, `requireCaseOwnership`, `requireDocumentAccess`, `requireDocumentSharePermission`)
- [x] Build CLI admin provisioning script (`scripts/provision-admin.ts`)

## Phase 4 — Shared Dashboard Shell & Role Dashboards
- [x] Build collapsible sidebar, top navbar, breadcrumbs, global search, notifications dropdown, account switcher, mobile drawer
- [x] Build reusable UI & dashboard primitives (tables, stats cards, status badges, dialogs, skeletons, empty/error states)
- [x] Build `/advocate/dashboard` with live MySQL stats & Recharts visualizations
- [x] Build `/client/dashboard` with assigned cases, hearings, shared documents & updates
- [x] Build `/admin/dashboard` with user stats, registration trends, role distribution & activity

## Phase 5 — Case & Client Management
- [x] Implement case service & API routes (`/api/cases`, `/api/cases/[caseId]`, `/api/cases/[caseId]/clients`)
- [x] Implement client service, invitation tokens & API routes (`/api/clients`, `/api/clients/[clientId]`, `/api/invitations`)
- [x] Build Advocate Case pages (`/advocate/cases`, `/new`, `/[caseId]`, `/[caseId]/edit`) with 8-tab workspace
- [x] Build Advocate Client pages (`/advocate/clients`, `/[clientId]`) & Client Cases views (`/client/cases`, `/[caseId]`)

## Phase 6 — Document Management & Private Storage
- [x] Implement Supabase private storage wrapper & file signature/MIME/size validator
- [x] Implement document API routes (`/api/documents`, `/api/documents/[documentId]`, `/download`, `/share`)
- [x] Build Advocate Document pages (`/advocate/documents`, `/[documentId]`) & Client Documents pages (`/client/documents`, `/client/documents/[documentId]`)

## Phase 7 — AI Document Intelligence & OCR
- [x] Implement `unpdf` digital PDF extractor + PDF.js & Tesseract.js browser OCR worker pipeline
- [x] Implement server-only Gemini AI legal document analyzer (`@google/genai`) with Zod validation & master prompt
- [x] Implement `/api/documents/[documentId]/analyze` and `/api/documents/[documentId]/verify` with rate limiting & AES-256-GCM encryption
- [x] Build split-view AI Analysis workspace (`/advocate/analysis`, `/advocate/analysis/[documentId]`) with advocate review, approval & timeline event creation

## Phase 8 — Intelligent Search, Timelines, Hearings & Notifications
- [x] Implement MySQL FULLTEXT search + similar case identification (`/api/search`, `/advocate/search`)
- [x] Implement Case Timeline CRUD & AI event approval (`/api/timeline`, `/advocate/timeline`)
- [x] Implement Hearings calendar & CRUD (`/api/hearings`, `/advocate/hearings`, `/client/hearings`)
- [x] Implement Reminders, due-date checks & Notifications (`/api/reminders`, `/api/notifications`, `/api/cron/reminders`, `/advocate/reminders`, `/advocate/notifications`, `/client/notifications`)
- [x] Implement Admin Portal pages (`/admin/users`, `/[userId]`, `/advocates`, `/approvals`, `/activity`, `/settings`) & role Settings pages

## Phase 9 — Testing & Optimization
- [x] Write unit & integration tests (authorization, RBAC, file validation, AI schema validation, encryption, search)
- [x] Write Playwright E2E smoke tests for public pages & route protection
- [x] Run TypeScript check (`tsc --noEmit`) and unit/security test suite (`vitest run` — 51/51 passing across 9 test files)

## Phase 10 — Documentation & Final Polish
- [x] Create optional development-only seed script (`prisma/seed.ts`)
- [x] Write comprehensive `README.md`
- [x] Remove ESLint configuration as requested
