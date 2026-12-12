import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  FileSearch,
  FolderKanban,
  Lock,
  ScanText,
  Search,
  Share2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { WobbleUnderline } from "@/components/shared/hand-drawn";
import { FinalCtaSection } from "@/components/marketing/landing-extras";

export const metadata: Metadata = {
  title: "Features | Legal360",
  description:
    "Explore case management, OCR, Gemini AI document intelligence, MySQL FULLTEXT search, hearing calendars, and role-based access control.",
};

const FEATURE_GROUPS = [
  {
    icon: FolderKanban,
    category: "Case & Client Operations",
    title: "Structured Matter Management",
    description:
      "Track official case numbers, courts, filing dates, case types, priorities, opposing parties, and AES-256-GCM encrypted advocate notes.",
    points: [
      "Unique internal L360 case identifiers and multi-filter registers",
      "8-tab matter workspace covering overview, clients, documents, AI, timeline, hearings, notes, and audit logs",
      "Single-use expiring invitation tokens with verified client identity binding",
    ],
  },
  {
    icon: ScanText,
    category: "Document Processing Pipeline",
    title: "Digital PDF Extraction & Browser OCR",
    description:
      "Validate PDF, PNG, and JPEG uploads by file signature, store them in private Supabase Storage, and extract page-indexed text seamlessly.",
    points: [
      "Automatic unpdf extraction for text-based PDF filings",
      "PDF.js page rendering paired with bounded Tesseract.js OCR for scanned orders",
      "Short-lived signed download URLs generated only after authorization",
    ],
  },
  {
    icon: FileSearch,
    category: "AI Document Intelligence",
    title: "Structured Gemini Analysis & Verification",
    description:
      "Extract parties, allegations, arguments, evidence, established findings, statutory sections, dates, and timeline suggestions with Zod validation.",
    points: [
      "Distinguishes allegations and arguments from court findings",
      "Prompt-injection hardened instructions treating document text as untrusted",
      "Explicit advocate verification required before timeline or search publishing",
    ],
  },
  {
    icon: Search,
    category: "Intelligent Search",
    title: "Authorized MySQL FULLTEXT Search",
    description:
      "Query case titles, court names, legal sections, and advocate-approved summaries with keyword relevance scoring and similar-case discovery.",
    points: [
      "Strictly scoped at the SQL layer to the authenticated advocate's cases",
      "Filter by case type, status, court, document category, and date range",
      "Excludes unverified AI drafts and encrypted raw payloads from plaintext indexes",
    ],
  },
  {
    icon: CalendarClock,
    category: "Hearings, Timelines & Reminders",
    title: "IST Scheduling & Automated Alerts",
    description:
      "Manage hearing calendars in Asia/Kolkata time, build chronological case timelines, and configure due-date reminder offsets.",
    points: [
      "Month calendar view and upcoming hearing queue",
      "Configurable reminders: same day, 1 day, 3 days, or 7 days prior",
      "In-app notification center with unread counts and target deep links",
    ],
  },
  {
    icon: Lock,
    category: "Access Control & Governance",
    title: "Three Portals, Server-Enforced RBAC",
    description:
      "Unified Clerk authentication paired with MySQL-backed roles, advocate Bar Council approval, and administrator audit visibility.",
    points: [
      "Pending advocates cannot access operational case tools until approved",
      "Clients see only assigned cases, shared files, and approved summaries",
      "Administrators govern accounts without access to confidential legal files",
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="flex flex-col">
      <section className="py-16 sm:py-24 bg-paper paper-grain border-b border-line">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 space-y-6 max-w-4xl">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
            Platform Capabilities
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-ink tracking-tight leading-[1.06]">
            Practical tools built for{" "}
            <WobbleUnderline coralText>modern legal work.</WobbleUnderline>
          </h1>
          <p className="text-lg text-ink-soft leading-relaxed max-w-2xl">
            Every feature in Legal360 is engineered around real legal workflows,
            server-side authorization, and human-verified AI intelligence.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-coral text-white font-bold hover:bg-coral-hover transition-colors"
            >
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex items-center px-6 py-3 rounded-[10px] border-2 border-ink text-ink font-bold hover:bg-ink/5 transition-colors"
            >
              See Workflow
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24 bg-paper">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          {FEATURE_GROUPS.map((group) => {
            const Icon = group.icon;
            return (
              <div
                key={group.title}
                className="rounded-[16px] border border-line bg-card p-6 sm:p-8 shadow-card space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-coral-ink">
                    {group.category}
                  </span>
                  <div className="p-2.5 rounded-[10px] border border-line bg-paper text-ink">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <h2 className="text-2xl font-extrabold text-ink tracking-tight">
                  {group.title}
                </h2>
                <p className="text-sm sm:text-base text-ink-soft leading-relaxed">
                  {group.description}
                </p>
                <ul className="space-y-2 pt-3 border-t border-line/70 text-sm text-ink">
                  {group.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-coral-ink shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="py-12 bg-ink text-paper">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-coral" />
            <span className="text-sm font-semibold">
              Multi-session Clerk account switching supported
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Share2 className="w-5 h-5 text-coral" />
            <span className="text-sm font-semibold">
              Granular client document &amp; summary sharing
            </span>
          </div>
          <div className="flex items-center gap-3">
            <BellRing className="w-5 h-5 text-coral" />
            <span className="text-sm font-semibold">
              Asia/Kolkata deadline reminders
            </span>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </div>
  );
}
