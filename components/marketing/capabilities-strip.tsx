const CAPABILITIES = [
  {
    figure: "3",
    accent: "Roles",
    title: "Dedicated User Portals",
    description:
      "Server-enforced workspaces for Advocates, Clients, and Administrators.",
  },
  {
    figure: "AI",
    accent: "OCR + LLM",
    title: "AI-Powered Document Analysis",
    description:
      "PDF extraction, OCR, and structured summaries requiring advocate approval.",
  },
  {
    figure: "360°",
    accent: "Cases",
    title: "Centralized Case Management",
    description:
      "Matters, client assignments, encrypted notes, and private document sharing.",
  },
  {
    figure: "IST",
    accent: "Tracking",
    title: "Intelligent Hearing Tracking",
    description:
      "Calendar scheduling, verified timelines, and Asia/Kolkata deadline alerts.",
  },
];

export function CapabilitiesStrip() {
  return (
    <section
      aria-label="Core Platform Capabilities"
      className="w-full py-12 sm:py-16 bg-ink text-paper border-b border-line-dark"
    >
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-line-dark">
          {CAPABILITIES.map((cap, idx) => (
            <div
              key={cap.title}
              className={
                idx === 0
                  ? "space-y-1.5 lg:pr-7"
                  : idx === CAPABILITIES.length - 1
                    ? "space-y-1.5 lg:pl-7"
                    : "space-y-1.5 lg:px-7"
              }
            >
              <div className="font-extrabold text-2xl sm:text-3xl leading-none tracking-tight text-paper flex items-baseline gap-1.5">
                <span>{cap.figure}</span>
                <span className="text-coral text-lg sm:text-xl font-bold">
                  {cap.accent}
                </span>
              </div>
              <p className="text-sm font-bold text-paper pt-1">{cap.title}</p>
              <p className="text-xs text-paper/75 leading-relaxed">
                {cap.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
