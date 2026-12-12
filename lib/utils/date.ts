import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

function toDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  if (typeof value === "number") {
    const d = new Date(value);
    return isValid(d) ? d : null;
  }
  const parsed = parseISO(value);
  if (isValid(parsed)) return parsed;
  const fallback = new Date(value);
  return isValid(fallback) ? fallback : null;
}

/**
 * Formats a date in Asia/Kolkata timezone (e.g., "14 Dec 2026").
 */
export function formatDateIST(
  value: Date | string | number | null | undefined,
  fallback = "—"
): string {
  const date = toDate(value);
  if (!date) return fallback;

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: DEFAULT_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Formats a date and time in Asia/Kolkata timezone (e.g., "14 Dec 2026, 10:30 AM IST").
 */
export function formatDateTimeIST(
  value: Date | string | number | null | undefined,
  fallback = "—"
): string {
  const date = toDate(value);
  if (!date) return fallback;

  return `${new Intl.DateTimeFormat("en-IN", {
    timeZone: DEFAULT_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date)} IST`;
}

/**
 * Formats relative time cleanly (e.g., "in 2 days" or "3 hours ago").
 */
export function formatRelativeTime(
  value: Date | string | number | null | undefined,
  fallback = "—"
): string {
  const date = toDate(value);
  if (!date) return fallback;
  return formatDistanceToNow(date, { addSuffix: true });
}

/**
 * Formats a Date into an HTML date input value (YYYY-MM-DD) in IST.
 */
export function toDateInputValueIST(
  value: Date | string | number | null | undefined
): string {
  const date = toDate(value);
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return parts;
}

/**
 * Formats a Date into month-year label for charts.
 */
export function formatMonthYear(date: Date): string {
  return format(date, "MMM yyyy");
}
