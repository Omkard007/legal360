import { describe, expect, it } from "vitest";
import {
  sanitizeFileName,
  validateUploadedFile,
} from "@/lib/validation/document";

describe("File Validation & Signature Checks", () => {
  const MAX_10MB = 10 * 1024 * 1024;

  it("accepts a valid PDF signature and filename", () => {
    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    const res = validateUploadedFile({
      fileName: "Court_Order_2026.pdf",
      mimeType: "application/pdf",
      sizeBytes: 2048,
      headerBytes: pdfHeader,
      maxSizeBytes: MAX_10MB,
    });
    expect(res.valid).toBe(true);
    expect(res.detectedMime).toBe("application/pdf");
  });

  it("accepts a valid PNG signature", () => {
    const pngHeader = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const res = validateUploadedFile({
      fileName: "scanned_page.png",
      mimeType: "image/png",
      sizeBytes: 4096,
      headerBytes: pngHeader,
      maxSizeBytes: MAX_10MB,
    });
    expect(res.valid).toBe(true);
    expect(res.detectedMime).toBe("image/png");
  });

  it("rejects mismatched magic bytes (spoofed PDF extension)", () => {
    const fakeHeader = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03]); // PE/EXE header
    const res = validateUploadedFile({
      fileName: "malicious.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1024,
      headerBytes: fakeHeader,
      maxSizeBytes: MAX_10MB,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("signature");
  });

  it("rejects suspicious double extensions and executables", () => {
    expect(sanitizeFileName("document.exe.pdf")).toBeNull();
    expect(sanitizeFileName("payload.html")).toBeNull();
    expect(sanitizeFileName("valid_order.pdf")).toBe("valid_order.pdf");
  });

  it("rejects files exceeding configured max size", () => {
    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    const res = validateUploadedFile({
      fileName: "oversized.pdf",
      mimeType: "application/pdf",
      sizeBytes: MAX_10MB + 1,
      headerBytes: pdfHeader,
      maxSizeBytes: MAX_10MB,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("maximum allowed size");
  });
});
