"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileSearch,
  Pause,
  Play,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { WobbleUnderline, CoralHighlight } from "@/components/shared/hand-drawn";
import { cn } from "@/lib/utils/cn";

interface PreviewSlide {
  id: string;
  windowTitle: string;
  footerNote: string;
}

const SLIDES: PreviewSlide[] = [
  {
    id: "workspace",
    windowTitle: "Case Workspace — L360-2026-A41B",
    footerNote: "Civil Writ Petition · High Court of Delhi",
  },
  {
    id: "intelligence",
    windowTitle: "AI Extraction — Interim_Order.pdf",
    footerNote: "Structured JSON validated · Awaiting Advocate Review",
  },
  {
    id: "schedule",
    windowTitle: "Hearings & Deadline Reminders (IST)",
    footerNote: "Asia/Kolkata timezone · Automated due-date checks",
  },
];

export function HeroSection() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [paused]);

  const current = SLIDES[activeSlide];

  return (
    <section
      aria-label="Hero"
      className="relative pt-10 sm:pt-16 lg:pt-20 pb-16 sm:pb-24 overflow-hidden bg-paper paper-grain"
    >
      {/* Subtle organic background shapes echoing reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -z-0 -top-16 -left-24 w-[480px] h-[380px] sm:w-[700px] sm:h-[520px] opacity-80"
      >
        <svg viewBox="0 0 800 600" fill="none" className="w-full h-full -rotate-3">
          <path
            d="M 60 480 C 120 180, 420 50, 720 120 C 650 320, 480 520, 200 550 C 110 560, 40 540, 60 480 Z"
            fill="rgba(255, 92, 85, 0.08)"
          />
        </svg>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -z-0 top-1/3 -right-24 w-[460px] h-[340px] sm:w-[680px] sm:h-[440px]"
      >
        <svg viewBox="0 0 800 400" fill="none" className="w-full h-full -rotate-6">
          <path
            d="M 40 320 C 180 120, 440 80, 760 220 C 660 360, 380 380, 40 320 Z"
            fill="rgba(57, 57, 57, 0.05)"
          />
        </svg>
      </div>

      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-7 space-y-6 sm:space-y-8 text-left"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] border border-line bg-card/80 text-xs font-mono font-semibold text-ink-soft">
              <Scale className="w-3.5 h-3.5 text-coral-ink" />
              <span>AI-Powered Legal Case &amp; Document Intelligence</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[66px] font-extrabold tracking-[-0.035em] leading-[1.04] text-ink">
              Manage Legal Cases.
              <br />
              Understand Documents.
              <br />
              <WobbleUnderline coralText>Stay Ahead.</WobbleUnderline>
            </h1>

            <p className="text-base sm:text-xl text-ink-soft leading-relaxed max-w-2xl font-normal">
              Legal360 brings case management, intelligent document analysis and
              hearing tracking together in one organized workspace, helping
              legal professionals focus on what matters.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-1">
              <Link
                href="/sign-up"
                className="group inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-[10px] bg-coral text-white text-lg font-extrabold shadow-coral-cta hover:bg-coral-hover active:scale-[0.98] transition-all duration-150"
              >
                <span>Get Started</span>
                <ArrowRight className="w-5 h-5 transition-transform duration-150 group-hover:translate-x-1" />
              </Link>
              <Link
                href="/features"
                className="inline-flex items-center justify-center px-8 py-4 rounded-[10px] bg-transparent text-ink text-lg font-bold border-2 border-ink hover:bg-ink/5 active:scale-[0.98] transition-all duration-150"
              >
                Explore Features
              </Link>
            </div>
          </motion.div>

          {/* Right Layered Interactive Preview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="relative w-full max-w-[470px] mx-auto py-6 sm:py-10 select-none">
              {/* Background Left Layered Panel */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -left-7 top-3 w-[90%] -rotate-3 pointer-events-none z-0 opacity-60"
              >
                <div className="rounded-[18px] border border-line bg-card shadow-card overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-line bg-paper/90">
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-line" />
                      <span className="w-2.5 h-2.5 rounded-full bg-line" />
                      <span className="w-2.5 h-2.5 rounded-full bg-line" />
                    </div>
                    <span className="text-[11px] font-mono text-ink-muted">
                      Case Timeline
                    </span>
                    <span className="w-8" />
                  </div>
                  <div className="p-4 space-y-2 text-xs text-ink-soft">
                    <div className="flex justify-between">
                      <span>Petition Filed</span>
                      <span className="font-mono">14 Sep 2026</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Notice Issued</span>
                      <span className="font-mono">29 Sep 2026</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Interim Order Verified</span>
                      <span className="font-mono text-coral-ink font-semibold">
                        Approved
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Background Right Layered Panel */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -right-6 bottom-2 w-[88%] rotate-2 pointer-events-none z-0 opacity-65"
              >
                <div className="rounded-[18px] border border-line bg-ink text-paper shadow-card-dark overflow-hidden">
                  <div className="px-4 py-3 border-b border-line-dark flex items-center justify-between">
                    <span className="text-[11px] font-mono text-paper/70">
                      Deadline Reminders
                    </span>
                    <span className="w-2 h-2 rounded-full bg-coral" />
                  </div>
                  <div className="p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-paper/80">
                      <span>Written Statement Due</span>
                      <span className="font-mono text-coral font-bold">
                        In 2 days
                      </span>
                    </div>
                    <div className="flex justify-between text-paper/80">
                      <span>Reply Affidavit Filing</span>
                      <span className="font-mono">19 Dec 2026</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Foreground Interactive Window */}
              <div className="relative z-10 w-full rounded-[18px] border border-line bg-card shadow-window overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-line bg-paper/90">
                  <div className="flex items-center space-x-1.5" aria-hidden="true">
                    <div className="w-2.5 h-2.5 rounded-full bg-line border border-line" />
                    <div className="w-2.5 h-2.5 rounded-full bg-line border border-line" />
                    <div className="w-2.5 h-2.5 rounded-full bg-line border border-line" />
                  </div>
                  <span className="text-xs font-mono font-medium text-ink-muted truncate max-w-[230px] text-center">
                    {current.windowTitle}
                  </span>
                  <div className="min-w-[36px] flex justify-end">
                    <span className="w-2 h-2 rounded-full bg-coral animate-pulse" />
                  </div>
                </div>

                <div className="p-5 sm:p-6 min-h-[250px] flex flex-col justify-between">
                  <AnimatePresence mode="wait">
                    {activeSlide === 0 && (
                      <motion.div
                        key="slide-0"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.22 }}
                        className="divide-y divide-line/70 text-xs sm:text-sm"
                      >
                        <div className="flex items-center justify-between py-2.5">
                          <span className="text-ink-soft">Active cases</span>
                          <span className="font-bold font-mono text-ink">
                            18 Matters
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2.5">
                          <span className="text-ink-soft">Upcoming hearings</span>
                          <span className="font-bold font-mono text-ink">
                            4 This Week
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2.5">
                          <span className="text-ink-soft">Document analysis status</span>
                          <span className="font-bold font-mono text-coral-ink">
                            2 Review Required
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-3 pb-1">
                          <span className="font-semibold text-ink">
                            Next hearing
                          </span>
                          <CoralHighlight className="font-mono font-extrabold text-sm sm:text-base text-ink">
                            16 Dec · 10:30 AM IST
                          </CoralHighlight>
                        </div>
                      </motion.div>
                    )}

                    {activeSlide === 1 && (
                      <motion.div
                        key="slide-1"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.22 }}
                        className="space-y-3 text-xs sm:text-sm"
                      >
                        <div className="flex items-center justify-between pb-2 border-b border-line/70">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                            <FileSearch className="w-4 h-4 text-coral-ink" />
                            Extracted Legal Information
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-900 font-mono text-[11px]">
                            Unverified AI
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-ink-soft">Court</span>
                            <span className="font-semibold text-ink">
                              High Court of Delhi
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-ink-soft">Sections</span>
                            <span className="font-mono font-semibold text-ink">
                              Sec. 9, Arbitration Act
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-ink-soft">Source Ref</span>
                            <span className="font-mono text-coral-ink font-semibold">
                              Page 3, Para 11
                            </span>
                          </div>
                        </div>
                        <div className="pt-2 flex items-center justify-between border-t border-line/70">
                          <span className="text-ink-soft">Advocate verification</span>
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 text-xs">
                            <ShieldCheck className="w-4 h-4" />
                            Required before timeline sync
                          </span>
                        </div>
                      </motion.div>
                    )}

                    {activeSlide === 2 && (
                      <motion.div
                        key="slide-2"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.22 }}
                        className="space-y-2.5 text-xs sm:text-sm"
                      >
                        <div className="flex items-center justify-between pb-2 border-b border-line/70">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                            <CalendarClock className="w-4 h-4 text-coral-ink" />
                            Hearing &amp; Deadline Tracker
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            IST
                          </span>
                        </div>
                        <div className="p-2.5 rounded-[10px] bg-paper border border-line flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-ink">
                              Arguments on Interim Stay
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              Court Room 14 · 1 day reminder active
                            </p>
                          </div>
                          <Clock className="w-4 h-4 text-coral-ink shrink-0" />
                        </div>
                        <div className="p-2.5 rounded-[10px] bg-paper border border-line flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-ink">
                              Verified Order Shared with Client
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              Download &amp; summary access enabled
                            </p>
                          </div>
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Footer Controls */}
                  <div className="mt-4 pt-3 border-t border-line/70 flex items-center justify-between text-[11px] text-ink-muted">
                    <span className="truncate pr-2">{current.footerNote}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {SLIDES.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setActiveSlide(idx)}
                          aria-label={`Show preview ${idx + 1}`}
                          className={cn(
                            "h-2 rounded-full transition-all duration-200 cursor-pointer",
                            idx === activeSlide
                              ? "w-5 bg-coral"
                              : "w-2 bg-line hover:bg-ink-muted"
                          )}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => setPaused((p) => !p)}
                        aria-pressed={paused}
                        aria-label={paused ? "Resume preview cycling" : "Pause preview cycling"}
                        className="ml-1 p-1 rounded hover:bg-paper-deep text-ink-muted hover:text-ink transition-colors cursor-pointer"
                      >
                        {paused ? (
                          <Play className="w-3 h-3" />
                        ) : (
                          <Pause className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
