import { WavySectionDivider } from "@/components/shared/hand-drawn";

const CAPABILITIES = [
  {
    figure: "3",
    accent: "Roles",
    title: "Dedicated User Portals",
    description:
      "Separate server-enforced workspaces for Advocates, Clients, and Platform Administrators.",
  },
  {
    figure: "AI",
    accent: "OCR + LLM",
    title: "AI-Powered Document Analysis",
    description:
      "Digital PDF extraction, scanned OCR, and structured Gemini summaries with mandatory verification.",
  },
  {
    figure: "360°",
    accent: "Cases",
    title: "Centralized Case Management",
    description:
      "Organize matters, client assignments, private encrypted notes, and controlled document sharing.",
  },
  {
    figure: "IST",
    accent: "Tracking",
    title: "Intelligent Hearing Tracking",
    description:
      "Calendar scheduling, chronological case timelines, and configurable deadline reminders.",
  },
];

export function CapabilitiesStrip() {
  return (
    <div className="relative w-full overflow-hidden">
      <div className="-mb-px">
        <WavySectionDivider fill="#393939" />
      </div>

      <section
        aria-label="Core Platform Capabilities"
        className="relative py-16 sm:py-24 bg-ink text-paper overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="decorative-outline absolute right-4 lg:right-12 top-1/2 -translate-y-1/2 text-[96px] sm:text-[180px] lg:text-[230px] font-black tracking-tighter"
        >
          LEGAL360
        </div>

        <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-line-dark">
            {CAPABILITIES.map((cap, idx) => (
              <div
                key={cap.title}
                className={
                  idx === 0
                    ? "space-y-2 lg:pr-7"
                    : idx === CAPABILITIES.length - 1
                      ? "space-y-2 lg:pl-7"
                      : "space-y-2 lg:px-7"
                }
              >
                <div className="font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-none tracking-tight text-paper flex items-baseline flex-wrap gap-1.5">
                  <span>{cap.figure}</span>
                  <span className="text-coral text-xl sm:text-2xl lg:text-3xl font-extrabold">
                    {cap.accent}
                  </span>
                </div>
                <p className="text-base font-bold text-paper pt-1">
                  {cap.title}
                </p>
                <p className="text-xs sm:text-sm text-paper/75 leading-relaxed">
                  {cap.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="-mt-px">
        <WavySectionDivider fill="#393939" flip />
      </div>
    </div>
  );
}
