"use client";

import { motion } from "motion/react";
import { CalendarCheck2, FileUp, FolderPlus, ShieldCheck } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Create a Case",
    description:
      "Record matter metadata, court and jurisdiction details, filing dates, priority, and encrypted private strategy notes.",
    icon: FolderPlus,
  },
  {
    number: "02",
    title: "Upload Documents",
    description:
      "Upload PDF, PNG, or JPEG filings. Files are signature-verified and saved directly in private Supabase Storage.",
    icon: FileUp,
  },
  {
    number: "03",
    title: "Analyze and Verify",
    description:
      "Extract digital text or run OCR, generate structured Gemini JSON intelligence, review page references, and formally approve.",
    icon: ShieldCheck,
  },
  {
    number: "04",
    title: "Manage and Track",
    description:
      "Publish approved timeline milestones, schedule hearings in IST, trigger reminders, and share authorized files with clients.",
    icon: CalendarCheck2,
  },
];

export function HowItWorksSection() {
  return (
    <section
      aria-label="How Legal360 Works"
      className="w-full py-16 sm:py-24 bg-paper-deep paper-grain border-y border-line"
    >
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
            Workflow
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight">
            From raw filings to verified case clarity.
          </h2>
          <p className="text-base sm:text-lg text-ink-soft">
            A structured four-step pipeline designed around advocate review and
            client confidentiality.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                className="relative rounded-[16px] border border-line bg-card p-6 shadow-card flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl font-extrabold text-coral-ink">
                      {step.number}
                    </span>
                    <div className="p-2.5 rounded-[10px] border border-line bg-paper text-ink">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-ink">{step.title}</h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    {step.description}
                  </p>
                </div>
                <div className="pt-2 border-t border-line/60 flex items-center justify-between text-[11px] font-mono text-ink-muted">
                  <span>Step {step.number}</span>
                  <span>{index < 3 ? "Next →" : "Continuous"}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
