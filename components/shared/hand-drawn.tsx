"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils/cn";

export function WobbleUnderline({
  children,
  className,
  coralText = false,
}: {
  children: React.ReactNode;
  className?: string;
  coralText?: boolean;
}) {
  const filterId = useId().replace(/:/g, "");
  return (
    <span
      className={cn(
        "relative inline-block",
        coralText ? "text-coral-ink" : "text-ink",
        className
      )}
    >
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute select-none z-0 -bottom-2 sm:-bottom-3 left-0 right-0 w-full h-3 sm:h-4 -rotate-1"
      >
        <svg
          className="w-full h-full overflow-visible"
          viewBox="0 0 220 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <defs>
            <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.02"
                numOctaves="2"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="2"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
          <motion.path
            d="M 4 12 C 55 15, 115 16, 170 13 C 190 12, 206 10, 216 6"
            stroke="#FF5C55"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${filterId})`}
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        </svg>
      </span>
    </span>
  );
}

export function WobbleCircle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const filterId = useId().replace(/:/g, "");
  return (
    <span className={cn("relative inline-block px-[0.22em] text-ink", className)}>
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute select-none z-0 -inset-x-[0.42em] -inset-y-[0.28em] -rotate-[8deg]"
      >
        <svg
          className="w-full h-full overflow-visible"
          viewBox="0 0 180 86"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <defs>
            <filter id={filterId} x="-8%" y="-8%" width="116%" height="116%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.035"
                numOctaves="2"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="1.6"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
          <motion.path
            d="M46 14 C78 6, 132 8, 154 28 C176 48, 168 70, 124 76 C78 82, 22 74, 12 50 C4 28, 22 16, 48 18"
            stroke="#FF5C55"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${filterId})`}
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.75, ease: "easeOut" }}
          />
        </svg>
      </span>
    </span>
  );
}

/** Charcoal arches that sit under the marketing header, matching the reference edge. */
export function ScallopEdge() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 overflow-hidden sm:gap-3"
    >
      {Array.from({ length: 12 }).map((_, index) => (
        <span
          key={index}
          className="h-7 w-[9%] shrink-0 rounded-b-[999px] bg-ink sm:h-9"
        />
      ))}
    </div>
  );
}

export function CoralHighlight({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-block whitespace-nowrap", className)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-1 -right-1 top-[14%] bottom-[6%] rounded-[4px] -rotate-1 bg-[rgba(255,92,85,0.22)]"
      />
      <span className="relative z-10">{children}</span>
    </span>
  );
}

export function WavySectionDivider({
  fill = "#EAE7DD",
  flip = false,
}: {
  fill?: string;
  flip?: boolean;
}) {
  return (
    <div
      className={cn(
        "w-full overflow-hidden leading-none pointer-events-none select-none",
        flip && "rotate-180"
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1200 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-5 sm:h-7 block"
        preserveAspectRatio="none"
      >
        <path
          d="M 0 32 L 0 18 Q 30 10, 65 22 T 130 14 T 210 24 T 300 12 T 390 26 T 480 15 T 570 23 T 660 11 T 750 25 T 840 13 T 930 22 T 1020 12 T 1110 24 T 1200 16 L 1200 32 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}
