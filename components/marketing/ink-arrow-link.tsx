import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function InkArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center justify-center gap-3 rounded-[12px] bg-ink px-6 py-3.5 text-[15px] font-semibold text-paper shadow-sm transition-all duration-150 hover:bg-ink-deep active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
        className
      )}
    >
      <span>{children}</span>
      <ArrowRight className="h-4 w-4 text-coral transition-transform duration-150 group-hover:translate-x-0.5" />
    </Link>
  );
}
