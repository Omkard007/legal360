import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-line pb-5",
        className
      )}
    >
      <div className="space-y-1">
        {eyebrow && (
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-coral-ink">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          {title}
        </h1>
        {description && (
          <p className="text-sm sm:text-base text-ink-soft max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  accent?: boolean;
}) {
  return (
    <Card className={cn(accent && "border-coral/40")}>
      <CardContent className="p-5 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {label}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink font-mono">
            {value}
          </p>
          {subtext && <p className="text-xs text-ink-soft">{subtext}</p>}
        </div>
        <div
          className={cn(
            "p-2.5 rounded-[10px] border",
            accent
              ? "bg-coral-tint border-coral/30 text-coral-ink"
              : "bg-paper border-line text-ink"
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-[16px] border border-dashed border-line bg-card/70 px-6 py-12 text-center flex flex-col items-center justify-center gap-3">
      <div className="h-12 w-12 rounded-[12px] border border-line bg-paper flex items-center justify-center text-ink-soft">
        <Icon className="h-6 w-6" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-base font-bold text-ink">{title}</h3>
        <p className="text-sm text-ink-soft">{description}</p>
      </div>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  action,
}: {
  title?: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="rounded-[16px] border border-coral/40 bg-coral-tint/60 px-6 py-8 text-center space-y-3"
    >
      <h3 className="text-base font-bold text-coral-ink">{title}</h3>
      <p className="text-sm text-ink">{message}</p>
      {action && <div>{action}</div>}
    </div>
  );
}
