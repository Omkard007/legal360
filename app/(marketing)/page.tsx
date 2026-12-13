import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  FileSearch,
  FolderKanban,
  Lock,
  Search,
  Users,
} from "lucide-react";
import { HeroSection } from "@/components/marketing/hero-section";
import { CapabilitiesStrip } from "@/components/marketing/capabilities-strip";
import { HowItWorksSection } from "@/components/marketing/how-it-works-section";
import {
  FaqSection,
  FinalCtaSection,
  RoleOverviewSection,
} from "@/components/marketing/landing-extras";

export const metadata: Metadata = {
  title: "Legal360 — AI-Powered Legal Case Management & Document Intelligence",
  description:
    "Centralized legal case management, AI-assisted document intelligence, OCR, hearing tracking, and role-based portals for advocates, clients, and administrators.",
};

const CORE_PILLARS = [
  {
    icon: FolderKanban,
    title: "Every case, organized.",
    description:
      "Structured matter dossiers with official case numbers, court metadata, priorities, client assignments, and AES-256-GCM encrypted private notes.",
  },
  {
    icon: FileSearch,
    title: "Understand lengthy documents.",
    description:
      "Digital PDF extraction and browser OCR paired with structured Gemini analysis. Unverified AI output never enters official records without approval.",
  },
  {
    icon: CalendarClock,
    title: "Never lose track of a hearing.",
    description:
      "Hearing schedules calibrated to Asia/Kolkata (IST) with configurable same-day, 1-day, 3-day, and 7-day deadline reminders.",
  },
  {
    icon: Search,
    title: "Find relevant cases faster.",
    description:
      "MySQL FULLTEXT keyword search across authorized case metadata, legal sections, and advocate-approved summaries.",
  },
  {
    icon: Users,
    title: "Keep clients informed.",
    description:
      "Single-use invitation tokens and explicit sharing controls for documents, approved summaries, and client-visible timeline events.",
  },
  {
    icon: Lock,
    title: "Strict server-side boundaries.",
    description:
      "Private Supabase Storage with short-lived signed URLs, Bar Council advocate verification, and administrator isolation from confidential files.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col w-full">
      <HeroSection />
      <CapabilitiesStrip />

      {/* Minimal Architectural Capabilities Grid */}
      <section className="w-full py-16 sm:py-22 bg-paper">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
                Core Modules
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
                Structured legal operations without visual clutter.
              </h2>
            </div>
            <Link
              href="/features"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-ink hover:text-coral-ink transition-colors shrink-0"
            >
              <span>View all capabilities</span>
              <ArrowRight className="w-4 h-4 text-coral-ink" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CORE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-[14px] border border-line bg-card p-6 space-y-3 shadow-sm"
                >
                  <div className="p-2 rounded-[8px] border border-line bg-paper w-fit text-ink">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-lg font-bold text-ink">{pillar.title}</h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <HowItWorksSection />
      <RoleOverviewSection />
      <FaqSection />
      <FinalCtaSection />
    </div>
  );
}
