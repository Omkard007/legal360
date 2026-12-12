"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  BellRing,
  Calendar,
  CheckCircle2,
  FileText,
  FolderKanban,
  Lock,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { WobbleCircle, WobbleUnderline } from "@/components/shared/hand-drawn";

function WindowShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[18px] bg-card border border-line overflow-hidden shadow-window">
      <div className="flex items-center justify-between px-4 py-3 border-b border-line bg-paper/90 select-none">
        <div className="flex items-center space-x-1.5" aria-hidden="true">
          <div className="w-2.5 h-2.5 rounded-full bg-line" />
          <div className="w-2.5 h-2.5 rounded-full bg-line" />
          <div className="w-2.5 h-2.5 rounded-full bg-line" />
        </div>
        <span className="text-xs font-mono font-medium text-ink-muted truncate max-w-[230px]">
          {title}
        </span>
        <div className="w-8" />
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </div>
  );
}

export function FeatureShowcase() {
  return (
    <div className="w-full overflow-x-clip">
      {/* 1. Every case, organized. */}
      <section className="w-full py-16 sm:py-24 bg-paper">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
                Every case, <WobbleCircle>organized.</WobbleCircle>
              </h2>
              <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
                Replace scattered folders and spreadsheets with structured case
                dossiers. Track official case numbers, courts, filing dates,
                priorities, assigned clients, and AES-256-GCM encrypted advocate
                notes in one place.
              </p>
              <div className="pt-1">
                <Link
                  href="/features"
                  className="group inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-ink text-paper text-sm font-bold hover:bg-ink-deep transition-all"
                >
                  <span>Explore case management</span>
                  <ArrowRight className="w-4 h-4 text-coral transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <WindowShell title="Advocate Case Register">
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between pb-2.5 border-b border-line">
                    <span className="inline-flex items-center gap-2 font-bold text-ink">
                      <FolderKanban className="w-4 h-4 text-coral-ink" />
                      Active Litigation Matters
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      Filtered: Active
                    </span>
                  </div>
                  {[
                    {
                      code: "L360-2026-C104",
                      title: "Mehta Infra Pvt. Ltd. v. Horizon Builders",
                      court: "Bombay High Court · Commercial",
                      status: "Active",
                    },
                    {
                      code: "L360-2026-P218",
                      title: "Raghavan Estate Partition Suit",
                      court: "District Court, Pune · Property",
                      status: "Pending",
                    },
                    {
                      code: "L360-2026-N089",
                      title: "Verma Consumer Redressal Appeal",
                      court: "NCDRC New Delhi · Consumer",
                      status: "Active",
                    },
                  ].map((item) => (
                    <div
                      key={item.code}
                      className="p-3 rounded-[10px] border border-line bg-paper/60 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] text-coral-ink font-semibold">
                          {item.code}
                        </p>
                        <p className="font-semibold text-ink truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-ink-muted truncate">
                          {item.court}
                        </p>
                      </div>
                      <span className="shrink-0 px-2.5 py-1 rounded-[6px] border border-line bg-card text-xs font-semibold text-ink">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </WindowShell>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Understand lengthy legal documents. */}
      <section className="w-full py-16 sm:py-24 bg-paper-deep paper-grain border-y border-line">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 lg:order-2 space-y-6"
            >
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
                Understand lengthy{" "}
                <WobbleUnderline>legal documents.</WobbleUnderline>
              </h2>
              <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
                Extract text from digital PDFs and scanned filings with built-in
                OCR, then review structured summaries, parties, statutory
                sections, and page-referenced findings. Every AI output stays
                explicitly marked as unverified until an advocate approves it.
              </p>
              <div className="pt-1">
                <Link
                  href="/how-it-works"
                  className="group inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-ink text-paper text-sm font-bold hover:bg-ink-deep transition-all"
                >
                  <span>See document workflow</span>
                  <ArrowRight className="w-4 h-4 text-coral transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 lg:order-1 relative"
            >
              <WindowShell title="Split-View Intelligence · Court_Order_12.pdf">
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <FileText className="w-4 h-4 text-coral-ink" />
                      Structured Extraction
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Advocate Verified
                    </span>
                  </div>
                  <div className="p-3 rounded-[10px] bg-paper border border-line space-y-1.5">
                    <p className="text-[11px] font-mono uppercase text-ink-muted">
                      Established Findings (Page 4)
                    </p>
                    <p className="text-ink leading-relaxed">
                      Respondent directed to maintain status quo over disputed
                      schedule property until the next hearing date.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-[10px] border border-line bg-card">
                      <p className="text-ink-muted font-mono text-[10px]">
                        LEGAL SECTIONS
                      </p>
                      <p className="font-semibold text-ink mt-0.5">
                        Order XXXIX Rule 1 &amp; 2 CPC
                      </p>
                    </div>
                    <div className="p-2.5 rounded-[10px] border border-line bg-card">
                      <p className="text-ink-muted font-mono text-[10px]">
                        TIMELINE SUGGESTION
                      </p>
                      <p className="font-semibold text-coral-ink mt-0.5">
                        Interim Injunction Granted
                      </p>
                    </div>
                  </div>
                </div>
              </WindowShell>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. Never lose track of a hearing. */}
      <section className="w-full py-16 sm:py-24 bg-paper">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
                Never lose track of a{" "}
                <WobbleUnderline coralText>hearing.</WobbleUnderline>
              </h2>
              <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
                Manage hearing dates across courts in Asia/Kolkata (IST) time
                with automated reminder offsets — same day, 1 day, 3 days, or 7
                days before due dates — paired with verified case timelines.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <WindowShell title="Hearing Calendar & Reminders (IST)">
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between pb-2 border-b border-line">
                    <span className="inline-flex items-center gap-2 font-bold text-ink">
                      <Calendar className="w-4 h-4 text-coral-ink" />
                      December 2026 Schedule
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-muted">
                      <BellRing className="w-3.5 h-3.5 text-coral-ink" />
                      3 Active Reminders
                    </span>
                  </div>
                  <div className="p-3 rounded-[10px] border border-coral/35 bg-coral-tint/40 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-ink">
                        Final Arguments — Writ Petition 4412
                      </p>
                      <p className="text-xs text-ink-soft">
                        18 Dec 2026 · 10:30 AM IST · High Court Room 7
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-coral-ink shrink-0">
                      -1 Day Alert
                    </span>
                  </div>
                  <div className="p-3 rounded-[10px] border border-line bg-paper/70 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">
                        Evidence Affidavit Submission
                      </p>
                      <p className="text-xs text-ink-soft">
                        22 Dec 2026 · 02:00 PM IST · Civil Judge Senior Div.
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-ink-muted shrink-0">
                      -3 Days Alert
                    </span>
                  </div>
                </div>
              </WindowShell>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. Find relevant cases faster. */}
      <section className="w-full py-16 sm:py-24 bg-paper-deep paper-grain border-y border-line">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 lg:order-2 space-y-6"
            >
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
                Find relevant cases <WobbleCircle>faster.</WobbleCircle>
              </h2>
              <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
                Search across your authorized cases, legal sections, court
                names, and advocate-approved summaries using MySQL FULLTEXT
                keyword relevance — scoped strictly at the database level to
                records you own.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 lg:order-1"
            >
              <WindowShell title="Authorized FULLTEXT Case Search">
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-[10px] border border-line bg-paper">
                    <Search className="w-4 h-4 text-coral-ink shrink-0" />
                    <span className="font-mono text-ink">
                      specific performance Section 16 injunction
                    </span>
                  </div>
                  <div className="p-3 rounded-[10px] border border-line bg-card space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ink">
                        Agreement_Dispute_Order.pdf
                      </span>
                      <span className="font-mono text-[11px] text-coral-ink font-semibold">
                        Match: Property
                      </span>
                    </div>
                    <p className="text-xs text-ink-soft leading-relaxed">
                      &ldquo;...relief of <strong className="text-ink">specific performance</strong> under
                      Section 16(c) of the Specific Relief Act alongside temporary{" "}
                      <strong className="text-ink">injunction</strong>...&rdquo;
                    </p>
                    <p className="text-[11px] font-mono text-ink-muted">
                      Case: L360-2026-P218 · Advocate-Approved Index
                    </p>
                  </div>
                </div>
              </WindowShell>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 5. Keep clients informed. */}
      <section className="w-full py-16 sm:py-24 bg-paper">
        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
                Keep clients <WobbleUnderline>informed.</WobbleUnderline>
              </h2>
              <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
                Invite clients via single-use expiring tokens, assign them to
                specific cases, and selectively share documents, approved
                summaries, and verified timeline milestones — while keeping
                private notes and unverified drafts strictly hidden.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <WindowShell title="Client Access & Sharing Controls">
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between p-3 rounded-[10px] border border-line bg-paper/70">
                    <div className="flex items-center gap-2.5">
                      <UserCheck className="w-4 h-4 text-emerald-700" />
                      <div>
                        <p className="font-semibold text-ink">
                          Verified Client Assignment
                        </p>
                        <p className="text-xs text-ink-muted">
                          Single-use invitation redeemed
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-[10px] border border-line bg-card">
                    <div>
                      <p className="font-semibold text-ink">
                        Certified_Interim_Order.pdf
                      </p>
                      <p className="text-xs text-ink-muted">
                        Signed URL download + Approved summary shared
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-semibold">
                      Shared
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-[10px] border border-line bg-paper/40">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-ink-muted" />
                      <span className="text-ink-soft">
                        Private Advocate Strategy Notes
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-ink-muted">
                      Encrypted · Hidden
                    </span>
                  </div>
                </div>
              </WindowShell>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
