import type { Metadata } from "next";
import { Scale, ShieldCheck, Lock } from "lucide-react";
import { WobbleCircle } from "@/components/shared/hand-drawn";
import { FinalCtaSection } from "@/components/marketing/landing-extras";

export const metadata: Metadata = {
  title: "About | Legal360",
  description:
    "About Legal360 — built to bring structured case management, document intelligence, and hearing discipline to legal practices.",
};

export default function AboutPage() {
  return (
    <div className="flex flex-col">
      <section className="py-16 sm:py-24 bg-paper paper-grain border-b border-line">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl space-y-6">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
            About Legal360
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-ink tracking-tight leading-[1.06]">
            Clarity and structure for <WobbleCircle>legal</WobbleCircle> teams.
          </h1>
          <p className="text-lg text-ink-soft leading-relaxed">
            Legal practices frequently wrestle with scattered case folders,
            lengthy scanned court orders, missed hearing dates, and fragmented
            client updates. Legal360 brings these operational pillars into a
            unified, security-first platform.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-24 bg-paper">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="rounded-[16px] border border-line bg-card p-6 shadow-card space-y-3">
            <Scale className="w-6 h-6 text-coral-ink" />
            <h2 className="text-xl font-bold text-ink">
              Assistive, Never Prescriptive
            </h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Legal360 structures filings, extracts dates, and highlights
              statutory sections to save review time, while clearly separating
              unverified AI output from advocate-approved case records.
            </p>
          </div>
          <div className="rounded-[16px] border border-line bg-card p-6 shadow-card space-y-3">
            <ShieldCheck className="w-6 h-6 text-coral-ink" />
            <h2 className="text-xl font-bold text-ink">
              Verified Professional Access
            </h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              New advocate accounts undergo administrator verification of Bar
              Council credentials before case tools become accessible. Clients
              only view matters explicitly assigned to them.
            </p>
          </div>
          <div className="rounded-[16px] border border-line bg-card p-6 shadow-card space-y-3">
            <Lock className="w-6 h-6 text-coral-ink" />
            <h2 className="text-xl font-bold text-ink">
              Confidentiality by Design
            </h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Private notes and extracted texts are encrypted with AES-256-GCM,
              files are stored in private storage buckets, and administrators are
              blocked from inspecting confidential case files.
            </p>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </div>
  );
}
