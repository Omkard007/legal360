export function isClerkConfigured(): boolean {
  const pub = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const sec = process.env.CLERK_SECRET_KEY;
  return Boolean(pub && pub.trim().length > 0 && sec && sec.trim().length > 0);
}

export function isClerkPublishableKeyConfigured(): boolean {
  const pub = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return Boolean(pub && pub.trim().length > 0);
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.trim().length > 0);
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0);
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;
  return Boolean(
    url &&
      url.trim().length > 0 &&
      key &&
      key.trim().length > 0 &&
      bucket &&
      bucket.trim().length > 0
  );
}

export function getMaxUploadSizeBytes(): number {
  const rawMb = process.env.MAX_UPLOAD_SIZE_MB;
  const parsed = rawMb ? Number(rawMb) : 10;
  const mb = Number.isFinite(parsed) && parsed > 0 && parsed <= 50 ? parsed : 10;
  return Math.floor(mb * 1024 * 1024);
}

export function getGeminiModelName(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : "gemini-2.5-flash";
}

export function getAppUrl(): string {
  return (
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "http://localhost:3000"
  );
}
