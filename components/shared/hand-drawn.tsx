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
  const filterId = useId();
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
  const filterId = useId();
  return (
    <span className={cn("relative inline-block px-1.5 text-ink", className)}>
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute select-none z-0 -inset-x-3 -inset-y-2 -rotate-2"
      >
        <svg
          className="w-full h-full overflow-visible"
          viewBox="0 0 200 90"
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
            d="M 152 16 C 178 24, 192 42, 186 60 C 178 78, 140 85, 98 84 C 56 83, 14 74, 8 50 C 3 26, 45 10, 96 9 C 134 8, 165 14, 174 28"
            stroke="#FF5C55"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${filterId})`}
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </svg>
      </span>
    </span>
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
