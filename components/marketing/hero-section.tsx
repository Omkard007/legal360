"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileSearch,
  FolderKanban,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { WobbleUnderline } from "@/components/shared/hand-drawn";
import { cn } from "@/lib/utils/cn";

const METRICS = [
  { icon: FolderKanban, label: "Active matters", value: "18" },
  { icon: CalendarClock, label: "Hearings this week", value: "4" },
  { icon: FileSearch, label: "Documents in review", value: "2" },
  { icon: Scale, label: "Next hearing (IST)", value: "16 Dec" },
];

const WORKFLOW_STEPS = [
  { code: "01", label: "Case indexed & encrypted" },
  { code: "02", label: "Text extracted via OCR" },
  { code: "03", label: "Advocate verification" },
  { code: "04", label: "Timeline & hearing alerts" },
];

export function HeroSection() {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(2);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % WORKFLOW_STEPS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return (
    <section
      aria-label="Hero"
      className="relative bg-paper py-16 sm:py-22 lg:py-26 border-b border-line"
    >
      <div className="mx-auto grid max-w-container grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="lg:col-span-6 space-y-6"
        >
          <p className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-coral-ink">
            Legal Case &amp; Document Intelligence
          </p>

          <h1 className="text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-ink sm:text-5xl lg:text-[56px]">
            Manage Legal Cases.
            <br />
            Understand Documents.
            <br />
            <WobbleUnderline coralText>Stay Ahead.</WobbleUnderline>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
            Legal360 brings case management, intelligent document analysis, and
            hearing tracking together in one structured workspace. AI extractions
            remain marked unverified until reviewed by an advocate.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
            <Link
              href="/sign-up"
              className="group inline-flex items-center justify-center gap-2 rounded-[10px] bg-ink px-7 py-3.5 text-sm font-bold uppercase tracking-[0.06em] text-paper transition-colors hover:bg-ink-deep"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4 text-coral transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/features"
              className="inline-flex items-center justify-center rounded-[10px] border border-ink px-7 py-3.5 text-sm font-bold uppercase tracking-[0.06em] text-ink transition-colors hover:bg-ink/5"
            >
              Explore Features
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: "easeOut" }}
          className="lg:col-span-6"
        >
          <div className="mx-auto w-full max-w-[540px] space-y-4">
            <article
              aria-label="Case workspace summary"
              className="rounded-[14px] border border-line bg-card shadow-card overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-line bg-paper/70 px-4 py-3">
                <span className="font-mono text-xs font-semibold text-ink">
                  L360-2026-C104 · Matter Dossier
                </span>
                <span className="rounded-[6px] border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  Active
                </span>
              </div>

              <ul className="divide-y divide-line/70 px-4 py-2 sm:px-5">
                {METRICS.map((metric) => {
                  const Icon = metric.icon;
                  return (
                    <li
                      key={metric.label}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <span className="flex min-w-0 items-center gap-3 text-sm text-ink">
                        <Icon className="h-4 w-4 shrink-0 text-ink-soft" />
                        <span className="truncate">{metric.label}</span>
                      </span>
                      <span className="font-mono text-sm font-bold text-ink">
                        {metric.value}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </article>

            <aside
              aria-label="Verification workflow"
              className="rounded-[14px] border border-line bg-card p-4 shadow-sm"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-ink-muted">
                  Document Verification Pipeline
                </p>
                <span className="text-[11px] font-mono text-coral-ink font-semibold">
                  Human-in-the-loop
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {WORKFLOW_STEPS.map((item, index) => {
                  const selected = index === active;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setActive(index)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                        selected
                          ? "border-coral/40 bg-coral-tint/60 text-ink font-semibold"
                          : "border-transparent bg-paper/60 text-ink-soft hover:bg-paper"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {selected ? (
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-coral-ink" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {item.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
