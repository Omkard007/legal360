import type { Metadata } from "next";
import { HowItWorksSection } from "@/components/marketing/how-it-works-section";
import {
  DocumentIntelligenceDemoSection,
  FinalCtaSection,
} from "@/components/marketing/landing-extras";
import { WobbleUnderline } from "@/components/shared/hand-drawn";

export const metadata: Metadata = {
  title: "How It Works | Legal360",
  description:
    "Step-by-step walkthrough of case creation, private document upload, OCR, Gemini AI extraction, advocate verification, and client sharing.",
};

export default function HowItWorksPage() {
  return (
    <div className="flex flex-col">
      <section className="py-16 sm:py-24 bg-paper paper-grain">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl space-y-5">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
            How Legal360 Works
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-ink tracking-tight leading-[1.06]">
            A disciplined workflow from{" "}
            <WobbleUnderline coralText>upload to verification.</WobbleUnderline>
          </h1>
          <p className="text-lg text-ink-soft leading-relaxed">
            Legal360 combines automated extraction and structured AI analysis
            with mandatory advocate review before any finding reaches your case
            timeline, search index, or client portal.
          </p>
        </div>
      </section>

      <HowItWorksSection />
      <DocumentIntelligenceDemoSection />
      <FinalCtaSection />
    </div>
  );
}
