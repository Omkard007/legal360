import type { Metadata } from "next";
import { HeroSection } from "@/components/marketing/hero-section";
import { CapabilitiesStrip } from "@/components/marketing/capabilities-strip";
import { FeatureShowcase } from "@/components/marketing/feature-showcase";
import { HowItWorksSection } from "@/components/marketing/how-it-works-section";
import {
  DocumentIntelligenceDemoSection,
  FaqSection,
  FinalCtaSection,
  RoleOverviewSection,
  SecurityOverviewSection,
} from "@/components/marketing/landing-extras";

export const metadata: Metadata = {
  title: "Legal360 — AI-Powered Legal Case Management & Document Intelligence",
  description:
    "Centralized legal case management, AI-assisted document intelligence, OCR, hearing tracking, and role-based portals for advocates, clients, and administrators.",
};

export default function LandingPage() {
  return (
    <div className="flex flex-col w-full">
      <HeroSection />
      <CapabilitiesStrip />
      <FeatureShowcase />
      <HowItWorksSection />
      <RoleOverviewSection />
      <DocumentIntelligenceDemoSection />
      <SecurityOverviewSection />
      <FaqSection />
      <FinalCtaSection />
    </div>
  );
}
