"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  FileSearch,
  Lock,
  Scale,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { WobbleUnderline } from "@/components/shared/hand-drawn";

const ROLES = [
  {
    role: "Advocate",
    icon: Scale,
    badge: "Requires Admin Approval",
    summary:
      "Full operational workspace for managing cases, clients, encrypted private notes, document uploads, AI review, timelines, and hearings.",
    points: [
      "Create and manage normalized MySQL case records",
      "Run unpdf extraction, browser OCR, and Gemini analysis",
      "Verify AI output before timeline or search publishing",
    ],
  },
  {
    role: "Client",
    icon: Users,
    badge: "Explicit Case Assignment",
    summary:
      "Focused portal showing only assigned matters, upcoming hearings, explicitly shared documents, and advocate-approved summaries.",
    points: [
      "View case status and verified timeline milestones",
      "Download authorized files via short-lived signed URLs",
      "Zero access to private notes or unverified AI drafts",
    ],
  },
  {
    role: "Administrator",
    icon: Shield,
    badge: "Provisioned via CLI Script",
    summary:
      "Platform governance console for reviewing Bar Council credentials, approving advocates, managing account status, and inspecting audit logs.",
    points: [
      "Approve or reject pending advocate registrations",
      "Suspend or reactivate accounts with audit trails",
      "Restricted from viewing confidential case documents",
    ],
  },
];

const FAQS = [
  {
    q: "Does Legal360 replace professional legal advice?",
    a: "No. Legal360 is an assistive workspace for legal professionals. AI-generated summaries, extracted dates, and timeline suggestions are always marked as unverified until reviewed and approved by an advocate.",
  },
  {
    q: "How are uploaded legal documents stored and accessed?",
    a: "Documents are validated by file signature, MIME type, and size, then stored in a private Supabase Storage bucket. Downloads use short-lived signed URLs generated only after server-side ownership or sharing checks pass.",
  },
  {
    q: "Can administrators read confidential case notes or private filings?",
    a: "No. Server-side authorization guards prevent administrators from accessing private case workspaces, encrypted advocate notes, raw legal documents, or AI analyses.",
  },
  {
    q: "How does multi-session account switching work?",
    a: "Legal360 supports Clerk multi-session handling. When you switch active accounts, the server resolves the new identity against MySQL, enforces its database role and approval status, and clears stale client state before redirecting.",
  },
  {
    q: "What happens if an uploaded PDF is a scanned image?",
    a: "Legal360 first checks for extractable text using unpdf. If the PDF is scanned or image-based, the workspace renders pages with PDF.js and runs bounded browser-side Tesseract.js OCR with live progress before sending extracted text for AI analysis.",
  },
];

export function RoleOverviewSection() {
  return (
    <section className="w-full py-16 sm:py-24 bg-paper">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
            Role-Based Architecture
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
            One unified Clerk application. Three distinct responsibilities.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ROLES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.role}
                className="rounded-[16px] border border-line bg-card p-6 shadow-card flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="p-2.5 rounded-[10px] border border-line bg-paper text-ink">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-1 rounded-[6px] border border-line bg-paper text-[11px] font-mono font-semibold text-ink-soft">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-ink">{item.role}</h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <ul className="space-y-2 pt-3 border-t border-line/70 text-xs sm:text-sm text-ink">
                  {item.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-coral mt-2 shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function DocumentIntelligenceDemoSection() {
  const [verified, setVerified] = useState(false);

  return (
    <section className="w-full py-16 sm:py-24 bg-paper-deep paper-grain border-y border-line">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
              Interactive Demonstration
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
              Human-in-the-loop document intelligence.
            </h2>
            <p className="text-sm sm:text-base text-ink-soft">
              Toggle the verification state below to inspect how Legal360
              separates unverified Gemini extraction from advocate-approved
              case records.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setVerified((v) => !v)}
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer shrink-0",
              verified
                ? "bg-emerald-700 text-white border-emerald-700"
                : "bg-card text-ink border-ink hover:bg-ink/5"
            )}
          >
            <ShieldCheck className="w-4 h-4" />
            {verified ? "Status: Advocate Approved" : "Simulate Advocate Approval"}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-[16px] border border-line bg-card p-5 sm:p-6 shadow-card space-y-3">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-xs font-mono font-semibold text-ink-muted">
                SOURCE EXCERPT (SYNTHETIC SAMPLE)
              </span>
              <span className="text-xs font-mono text-coral-ink">Page 2</span>
            </div>
            <p className="font-mono text-xs sm:text-sm text-ink leading-relaxed bg-paper p-4 rounded-[10px] border border-line">
              &ldquo;[Page 2] IN THE HIGH COURT OF JUDICATURE AT BOMBAY. Notice of
              Motion No. 418 of 2026 in Commercial Suit No. 112 of 2026. Heard
              learned Counsel for the Plaintiff and Defendant. Pending final
              disposal, the Defendant shall furnish bank guarantee within 14
              days. Matter adjourned to 19 January 2027.&rdquo;
            </p>
          </div>

          <div className="lg:col-span-6 rounded-[16px] border border-line bg-card p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-ink">
                <FileSearch className="w-4 h-4 text-coral-ink" />
                STRUCTURED EXTRACTION
              </span>
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded text-xs font-semibold border",
                  verified
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                    : "bg-amber-50 border-amber-300 text-amber-900"
                )}
              >
                {verified ? "Advocate Verified" : "Unverified AI Output"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-[10px] bg-paper border border-line">
                <p className="text-[11px] font-mono text-ink-muted">COURT</p>
                <p className="font-semibold text-ink mt-0.5">
                  High Court of Bombay
                </p>
              </div>
              <div className="p-3 rounded-[10px] bg-paper border border-line">
                <p className="text-[11px] font-mono text-ink-muted">
                  NEXT HEARING
                </p>
                <p className="font-semibold text-ink mt-0.5">
                  19 Jan 2027 (Page 2)
                </p>
              </div>
              <div className="sm:col-span-2 p-3 rounded-[10px] bg-paper border border-line">
                <p className="text-[11px] font-mono text-ink-muted">
                  OBLIGATION EXTRACTED
                </p>
                <p className="font-semibold text-ink mt-0.5">
                  Defendant to furnish bank guarantee within 14 days (Page 2)
                </p>
              </div>
            </div>

            <p className="text-xs text-ink-soft">
              {verified
                ? "Verified summary is eligible for client sharing and FULLTEXT search indexing; selected events can be added to the official timeline."
                : "While unverified, this extraction remains private to the owning advocate and is excluded from client views and official timelines."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SecurityOverviewSection() {
  const items = [
    {
      icon: Lock,
      title: "AES-256-GCM Field Encryption",
      description:
        "Private advocate notes and raw extracted document text are encrypted with unique 12-byte random IVs and authentication tags before MySQL persistence.",
    },
    {
      icon: ShieldCheck,
      title: "Server-Side Authorization Guards",
      description:
        "Every Route Handler and Server Component verifies ownership, case assignment, account status, and advocate approval directly against MySQL.",
    },
    {
      icon: UserCheck,
      title: "Private Storage & Signed URLs",
      description:
        "Legal files live in a private Supabase Storage bucket and are accessed strictly via short-lived signed URLs after authorization.",
    },
  ];

  return (
    <section className="w-full py-16 sm:py-24 bg-ink text-paper">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral">
            Security &amp; Confidentiality
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-paper">
            Built with strict server-side boundaries.
          </h2>
          <p className="text-sm sm:text-base text-paper/75">
            Authorization never relies on hidden UI controls. Confidential
            fields stay encrypted and scoped per authorized user.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[16px] border border-line-dark bg-ink-deep p-6 space-y-3"
              >
                <div className="p-2.5 rounded-[10px] border border-line-dark bg-ink text-coral w-fit">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-paper">{item.title}</h3>
                <p className="text-sm text-paper/75 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="w-full py-16 sm:py-24 bg-paper">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl space-y-10">
        <div className="space-y-2 text-center">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
            Questions
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.q}
                className="rounded-[14px] border border-line bg-card overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-ink hover:bg-paper/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base">{faq.q}</span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200",
                      isOpen && "rotate-180 text-coral-ink"
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-ink-soft leading-relaxed border-t border-line/60 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FinalCtaSection() {
  return (
    <section className="w-full py-16 sm:py-24 bg-paper-deep paper-grain border-t border-line">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h2 className="text-3xl sm:text-5xl font-extrabold text-ink tracking-tight max-w-3xl mx-auto leading-[1.08]">
          Bring every case, document, and hearing into{" "}
          <WobbleUnderline coralText>one workspace.</WobbleUnderline>
        </h2>
        <p className="text-base sm:text-lg text-ink-soft max-w-2xl mx-auto">
          Register as an Advocate or Client, configure your workspace, and keep
          every legal milestone verifiable and organized.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <Link
            href="/sign-up"
            className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-[10px] bg-coral text-white text-lg font-extrabold shadow-coral-cta hover:bg-coral-hover transition-all"
          >
            <span>Get Started</span>
            <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center px-8 py-4 rounded-[10px] border-2 border-ink text-ink text-lg font-bold hover:bg-ink/5 transition-all"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  );
}
