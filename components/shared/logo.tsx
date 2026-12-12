import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  light?: boolean;
  className?: string;
}

/**
 * Minimal original Legal360 wordmark with a crisp geometric balance-and-folio mark.
 */
export function Legal360Logo({
  href = "/",
  size = "md",
  light = false,
  className,
}: LogoProps) {
  const iconSize = size === "sm" ? 24 : size === "lg" ? 32 : 28;
  const textClass =
    size === "sm"
      ? "text-lg"
      : size === "lg"
        ? "text-2xl"
        : "text-xl";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="7"
          fill={light ? "#F4F2EA" : "#393939"}
        />
        <path
          d="M9 11H23M16 9V22M11.5 22H20.5"
          stroke={light ? "#393939" : "#F4F2EA"}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M9.5 11L7.5 16.5C7.5 17.6 8.6 18.5 10 18.5C11.4 18.5 12.5 17.6 12.5 16.5L10.5 11"
          stroke="#FF5C55"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21.5 11L19.5 16.5C19.5 17.6 20.6 18.5 22 18.5C23.4 18.5 24.5 17.6 24.5 16.5L22.5 11"
          stroke="#FF5C55"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={cn(
          "font-extrabold tracking-tight leading-none",
          textClass,
          light ? "text-paper" : "text-ink"
        )}
      >
        Legal<span className="text-coral">360</span>
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label="Legal360 Home"
      className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral rounded-md"
    >
      {content}
    </Link>
  );
}
