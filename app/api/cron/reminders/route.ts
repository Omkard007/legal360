import { headers } from "next/headers";
import crypto from "node:crypto";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { processDueReminders } from "@/services/notifications/notification.service";

function safeCompareSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Scheduled reminder processor endpoint (compatible with Vercel Cron).
 * Requires Authorization: Bearer <CRON_SECRET>.
 */
export async function GET() {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (!cronSecret) {
      throw new AppError(
        "CRON_SECRET is not configured.",
        503,
        "CRON_NOT_CONFIGURED"
      );
    }

    const headerStore = await headers();
    const authHeader = headerStore.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token || !safeCompareSecret(token, cronSecret)) {
      throw new AppError("Unauthorized cron invocation.", 401, "UNAUTHORIZED");
    }

    const processed = await processDueReminders();
    return ok({ processedCount: processed, timestamp: new Date().toISOString() });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST() {
  return GET();
}
