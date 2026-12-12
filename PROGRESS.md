# Legal360 Development Progress Checklist

## Phase 1 — Foundation
- [x] Initialize Next.js App Router project with TypeScript strict mode & Tailwind CSS v4
- [ ] Install required packages (Clerk, Prisma, Gemini, Supabase, Lucide, Motion, Recharts, RHF, Zod, Sonner, date-fns, unpdf, tesseract.js, pdfjs-dist, svix, shadcn/ui primitives)
- [ ] Configure design system tokens (`#F4F2EA`, `#EAE7DD`, `#393939`, `#FF5C55`, `#E94B44`, `#CC302B`, `#FFFFFF`, `#DCD8CF`, `#77756F`)
- [ ] Create `.env.example` and verify `.gitignore`
- [ ] Design & write `prisma/schema.prisma` for MySQL + Prisma Client singleton + encryption helpers

## Phase 2 — Public Website
- [ ] Build shared marketing layout (sticky header, mobile drawer, professional footer)
- [ ] Build Landing Page (`/`) inspired by Leadgenix reference (layered interactive preview, charcoal capabilities strip, 5 alternating showcase sections, 4-step workflow, role overview, AI intelligence demo, security overview, FAQ, final CTA)
- [ ] Build public pages: `/features`, `/how-it-works`, `/about`, `/contact`, `/privacy-policy`, `/terms-of-service`

## Phase 3 — Authentication & RBAC
- [ ] Integrate Clerk provider & proxy/middleware route protection
- [ ] Build auth pages (`/sign-in/[[...sign-in]]`, `/sign-up/[[...sign-up]]`, `/onboarding`, `/pending-approval`, `/unauthorized`, `/account-suspended`)
- [ ] Implement `/api/webhooks/clerk` with Svix verification & idempotency
- [ ] Implement `/api/me` and `/api/onboarding` with role/approval enforcement & multi-session account switching
- [ ] Implement server-side authorization helpers (`requireAuth`, `requireRole`, `requireActiveAccount`, `requireApprovedAdvocate`, `requireCaseAccess`, `requireCaseOwnership`, `requireDocumentAccess`, `requireDocumentSharePermission`)
- [ ] Build CLI admin provisioning script (`scripts/provision-admin.ts`)

## Phase 4 — Shared Dashboard Shell & Role Dashboards
- [ ] Build collapsible sidebar, top navbar, breadcrumbs, global search, notifications dropdown, account switcher, mobile drawer
- [ ] Build reusable UI & dashboard primitives (tables, stats cards, status badges, dialogs, skeletons, empty/error states)
- [ ] Build `/advocate/dashboard` with live MySQL stats & Recharts visualizations
- [ ] Build `/client/dashboard` with assigned cases, hearings, shared documents & updates
- [ ] Build `/admin/dashboard` with user stats, registration trends, role distribution & activity

## Phase 5 — Case & Client Management
- [ ] Implement case service & API routes (`/api/cases`, `/api/cases/[caseId]`, `/api/cases/[caseId]/clients`)
- [ ] Implement client service, invitation tokens & API routes (`/api/clients`, `/api/clients/[clientId]`, `/api/invitations`)
- [ ] Build Advocate Case pages (`/advocate/cases`, `/new`, `/[caseId]`, `/[caseId]/edit`) with full 8-tab workspace
- [ ] Build Advocate Client pages (`/advocate/clients`, `/[clientId]`) & Client Cases views (`/client/cases`, `/[caseId]`)

## Phase 6 — Document Management & Private Storage
- [ ] Implement Supabase private storage wrapper & file signature/MIME/size validator
- [ ] Implement document API routes (`/api/documents`, `/api/documents/[documentId]`, `/download`, `/share`)
- [ ] Build Advocate Document pages (`/advocate/documents`, `/[documentId]`) with drag-and-drop upload, preview & sharing controls
- [ ] Build Client Documents page (`/client/documents`)

## Phase 7 — AI Document Intelligence & OCR
- [ ] Implement `unpdf` digital PDF extractor + PDF.js & Tesseract.js browser OCR worker pipeline
- [ ] Implement server-only Gemini AI legal document analyzer (`@google/genai`) with Zod validation & master prompt
- [ ] Implement `/api/documents/[documentId]/analyze` and `/api/documents/[documentId]/verify` with rate limiting & AES-256-GCM encryption
- [ ] Build split-view AI Analysis workspace (`/advocate/analysis`, `/advocate/analysis/[documentId]`) with advocate review, approval & timeline event creation

## Phase 8 — Intelligent Search, Timelines, Hearings & Notifications
- [ ] Implement MySQL FULLTEXT search + similar case identification (`/api/search`, `/advocate/search`)
- [ ] Implement Case Timeline CRUD & AI event approval (`/api/timeline`, `/advocate/timeline`)
- [ ] Implement Hearings calendar & CRUD (`/api/hearings`, `/advocate/hearings`, `/client/hearings`)
- [ ] Implement Reminders, due-date checks & Notifications (`/api/reminders`, `/api/notifications`, `/api/cron/reminders`, `/advocate/reminders`, `/advocate/notifications`, `/client/notifications`)
- [ ] Implement Admin Portal pages (`/admin/users`, `/[userId]`, `/advocates`, `/approvals`, `/activity`, `/settings`) & role Settings pages

## Phase 9 — Testing & Verification
- [ ] Write unit & integration tests (authorization, RBAC, file validation, AI schema validation, encryption, search, webhooks, timeline/hearing/reminder logic)
- [ ] Write Playwright E2E smoke tests for public pages & route protection
- [ ] Run TypeScript check, ESLint, unit tests & Next.js production build

## Phase 10 — Documentation & Final Polish
- [ ] Create optional development-only seed script (`prisma/seed.ts`)
- [ ] Write comprehensive `README.md` with setup, Clerk multi-session, MySQL, Supabase, Gemini, admin provisioning & security docs
- [ ] Final verification & clean audit
