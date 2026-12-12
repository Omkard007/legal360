import { z } from "zod";

export const documentCategoryValues = [
  "COURT_ORDER",
  "JUDGMENT",
  "PETITION",
  "FIR",
  "AFFIDAVIT",
  "AGREEMENT",
  "LEGAL_NOTICE",
  "EVIDENCE",
  "BAIL_APPLICATION",
  "OTHER",
] as const;

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
] as const;

export const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"] as const;

export const documentUploadMetaSchema = z.object({
  caseId: z.string().cuid("Valid case ID is required"),
  category: z.enum(documentCategoryValues).default("OTHER"),
  originalFileName: z.string().trim().min(1).max(240),
});

export const documentUpdateSchema = z.object({
  originalFileName: z.string().trim().min(1).max(240).optional(),
  category: z.enum(documentCategoryValues).optional(),
});

export const documentShareSchema = z.object({
  clientUserId: z.string().cuid("Valid client user ID is required"),
  canDownload: z.boolean().default(true),
  shareSummary: z.boolean().default(false),
  revoke: z.boolean().optional(),
});

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  sanitizedName?: string;
  detectedMime?: (typeof ALLOWED_MIME_TYPES)[number];
}

const SUSPICIOUS_EXTENSIONS = [
  ".exe",
  ".bat",
  ".cmd",
  ".sh",
  ".ps1",
  ".js",
  ".mjs",
  ".vbs",
  ".scr",
  ".dll",
  ".msi",
  ".html",
  ".htm",
  ".svg",
];

/**
 * Sanitizes a filename and rejects path traversal, null bytes, and suspicious double extensions.
 */
export function sanitizeFileName(rawName: string): string | null {
  if (!rawName || rawName.includes("\0")) return null;
  const base = rawName.split(/[\\/]/).pop()?.trim() ?? "";
  if (!base || base === "." || base === "..") return null;

  const lower = base.toLowerCase();
  for (const dangerous of SUSPICIOUS_EXTENSIONS) {
    if (lower.includes(`${dangerous}.`) || lower.endsWith(dangerous)) {
      return null;
    }
  }

  return base.replace(/[^a-zA-Z0-9._\- ]+/g, "_").slice(0, 200);
}

/**
 * Validates file signature (magic bytes), extension, MIME type, and file size.
 */
export function validateUploadedFile(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  headerBytes: Uint8Array;
  maxSizeBytes: number;
}): FileValidationResult {
  const { fileName, mimeType, sizeBytes, headerBytes, maxSizeBytes } = params;

  if (sizeBytes <= 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }
  if (sizeBytes > maxSizeBytes) {
    const maxMb = Math.round((maxSizeBytes / (1024 * 1024)) * 10) / 10;
    return {
      valid: false,
      error: `File exceeds the maximum allowed size of ${maxMb} MB.`,
    };
  }

  const sanitizedName = sanitizeFileName(fileName);
  if (!sanitizedName) {
    return {
      valid: false,
      error: "Filename contains disallowed characters or suspicious extensions.",
    };
  }

  const lower = sanitizedName.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      valid: false,
      error: "Only PDF, PNG, and JPEG files are permitted.",
    };
  }

  if (
    !ALLOWED_MIME_TYPES.includes(mimeType as (typeof ALLOWED_MIME_TYPES)[number])
  ) {
    return {
      valid: false,
      error: "Unsupported MIME type. Only PDF, PNG, and JPEG are permitted.",
    };
  }

  // Magic-byte signature verification
  const isPdf =
    headerBytes.length >= 5 &&
    headerBytes[0] === 0x25 && // %
    headerBytes[1] === 0x50 && // P
    headerBytes[2] === 0x44 && // D
    headerBytes[3] === 0x46 && // F
    headerBytes[4] === 0x2d; // -

  const isPng =
    headerBytes.length >= 8 &&
    headerBytes[0] === 0x89 &&
    headerBytes[1] === 0x50 &&
    headerBytes[2] === 0x4e &&
    headerBytes[3] === 0x47 &&
    headerBytes[4] === 0x0d &&
    headerBytes[5] === 0x0a &&
    headerBytes[6] === 0x1a &&
    headerBytes[7] === 0x0a;

  const isJpeg =
    headerBytes.length >= 3 &&
    headerBytes[0] === 0xff &&
    headerBytes[1] === 0xd8 &&
    headerBytes[2] === 0xff;

  if (mimeType === "application/pdf") {
    if (!isPdf || !lower.endsWith(".pdf")) {
      return {
        valid: false,
        error: "File signature does not match a valid PDF document.",
      };
    }
    return { valid: true, sanitizedName, detectedMime: "application/pdf" };
  }

  if (mimeType === "image/png") {
    if (!isPng || !lower.endsWith(".png")) {
      return {
        valid: false,
        error: "File signature does not match a valid PNG image.",
      };
    }
    return { valid: true, sanitizedName, detectedMime: "image/png" };
  }

  if (mimeType === "image/jpeg") {
    if (!isJpeg || (!lower.endsWith(".jpg") && !lower.endsWith(".jpeg"))) {
      return {
        valid: false,
        error: "File signature does not match a valid JPEG image.",
      };
    }
    return { valid: true, sanitizedName, detectedMime: "image/jpeg" };
  }

  return { valid: false, error: "Unsupported file format." };
}
