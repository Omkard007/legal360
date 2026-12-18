import "server-only";
import crypto from "node:crypto";
import type { DocumentCategory, DocumentProcessingStatus } from "@prisma/client";
import { extractText, getDocumentProxy } from "unpdf";
import { prisma } from "@/lib/db/prisma";
import {
  deletePrivateDocumentObject,
  downloadPrivateDocumentBytes,
  uploadPrivateDocument,
} from "@/lib/storage/supabase";
import { encryptSensitiveText } from "@/lib/encryption/crypto";
import { recordAuditLog } from "@/lib/auth/audit";
import { AppError } from "@/lib/utils/api-response";

function generateDocumentCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `DOC-${year}-${suffix}`;
}

export async function createAndUploadDocument(params: {
  caseId: string;
  uploadedBy: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  category: DocumentCategory;
  fileBuffer: Buffer;
}) {
  const documentCode = generateDocumentCode();
  const ext =
    params.mimeType === "application/pdf"
      ? "pdf"
      : params.mimeType === "image/png"
        ? "png"
        : "jpg";
  const storagePath = `cases/${params.caseId}/${documentCode}-${crypto.randomUUID()}.${ext}`;

  await uploadPrivateDocument({
    storagePath,
    fileBuffer: params.fileBuffer,
    mimeType: params.mimeType,
  });

  try {
    const doc = await prisma.$transaction(async (tx) => {
      const created = await tx.document.create({
        data: {
          documentCode,
          caseId: params.caseId,
          uploadedBy: params.uploadedBy,
          originalFileName: params.originalFileName,
          storagePath,
          mimeType: params.mimeType,
          fileSize: params.fileSize,
          category: params.category,
          processingStatus: "UPLOADED",
        },
      });

      await tx.documentAnalysis.create({
        data: {
          documentId: created.id,
          processingStatus: "UPLOADED",
          verificationStatus: "UNVERIFIED",
        },
      });

      await tx.timelineEvent.create({
        data: {
          caseId: params.caseId,
          createdBy: params.uploadedBy,
          sourceDocumentId: created.id,
          title: `Document Uploaded: ${params.originalFileName}`,
          description: `${params.originalFileName} (${created.documentCode}) uploaded to private vault.`,
          eventDate: new Date(),
          category: "DOCUMENT",
          sourceType: "MANUAL",
          visibleToClient: false,
          sourceReference: created.documentCode,
        },
      });

      return created;
    });

    await recordAuditLog({
      actorId: params.uploadedBy,
      action: "DOCUMENT_UPLOADED",
      resourceType: "Document",
      resourceId: doc.id,
      metadata: {
        caseId: params.caseId,
        category: params.category,
        mimeType: params.mimeType,
        fileSize: params.fileSize,
      },
    });

    return doc;
  } catch (err) {
    // Clean up orphaned object if DB write fails
    await deletePrivateDocumentObject(storagePath).catch(() => undefined);
    throw err;
  }
}

export interface PdfExtractionResult {
  extractedText: string;
  pageCount: number;
  needsOcr: boolean;
}

/**
 * Extracts text from a digital PDF on the server using unpdf while preserving page markers.
 * Detects scanned/image-only PDFs where extracted text is sparse so the UI can invoke browser OCR.
 */
export async function extractDigitalPdfText(
  documentId: string
): Promise<PdfExtractionResult> {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, deletedAt: null },
  });

  if (!doc) {
    throw new AppError("Document not found.", 404, "DOCUMENT_NOT_FOUND");
  }

  if (doc.mimeType !== "application/pdf") {
    return { extractedText: "", pageCount: 1, needsOcr: true };
  }

  await prisma.$transaction([
    prisma.document.update({
      where: { id: documentId },
      data: { processingStatus: "EXTRACTING" },
    }),
    prisma.documentAnalysis.updateMany({
      where: { documentId },
      data: { processingStatus: "EXTRACTING", errorCode: null, errorMessage: null },
    }),
  ]);

  try {
    const bytes = await downloadPrivateDocumentBytes(doc.storagePath);
    const pdf = await getDocumentProxy(bytes);
    const { totalPages, text } = await extractText(pdf, { mergePages: false });

    const pageTexts = Array.isArray(text) ? text : [String(text ?? "")];
    const formatted = pageTexts
      .map((pageBody, idx) => `[Page ${idx + 1}]\n${pageBody.trim()}`)
      .join("\n\n")
      .trim();

    const meaningfulChars = formatted
      .replace(/\[Page \d+\]/g, "")
      .replace(/\s+/g, "").length;
    const needsOcr = meaningfulChars < 40;

    const status: DocumentProcessingStatus = needsOcr ? "UPLOADED" : "EXTRACTED";

    await prisma.$transaction([
      prisma.document.update({
        where: { id: documentId },
        data: {
          pageCount: totalPages,
          processingStatus: status,
        },
      }),
      prisma.documentAnalysis.updateMany({
        where: { documentId },
        data: {
          processingStatus: status,
          ...(!needsOcr && process.env.APP_ENCRYPTION_KEY?.trim()
            ? { extractedTextEncrypted: encryptSensitiveText(formatted) }
            : {}),
        },
      }),
    ]);

    return {
      extractedText: formatted,
      pageCount: totalPages,
      needsOcr,
    };
  } catch (err) {
    await prisma.$transaction([
      prisma.document.update({
        where: { id: documentId },
        data: { processingStatus: "FAILED" },
      }),
      prisma.documentAnalysis.updateMany({
        where: { documentId },
        data: {
          processingStatus: "FAILED",
          errorCode: "PDF_EXTRACTION_FAILED",
          errorMessage:
            err instanceof Error
              ? err.message.slice(0, 300)
              : "Could not read PDF structure.",
        },
      }),
    ]);
    throw new AppError(
      "Could not extract text from PDF. You may run OCR if this is a scanned file.",
      422,
      "PDF_EXTRACTION_FAILED"
    );
  }
}

/**
 * Persists browser-extracted OCR text securely (encrypted with AES-256-GCM)
 * without invoking external AI analysis.
 */
export async function saveExtractedDocumentText(params: {
  documentId: string;
  advocateId: string;
  extractedText: string;
  pageCount?: number;
}) {
  const doc = await prisma.document.findFirst({
    where: { id: params.documentId, deletedAt: null },
    include: { case: true },
  });

  if (!doc || doc.case.advocateId !== params.advocateId) {
    throw new AppError("Document not found or access denied.", 403, "FORBIDDEN");
  }

  if (!process.env.APP_ENCRYPTION_KEY?.trim()) {
    throw new AppError(
      "APP_ENCRYPTION_KEY must be configured to store encrypted extracted text.",
      503,
      "ENCRYPTION_NOT_CONFIGURED"
    );
  }

  const encrypted = encryptSensitiveText(params.extractedText);

  await prisma.$transaction([
    prisma.document.update({
      where: { id: doc.id },
      data: {
        processingStatus: "EXTRACTED",
        ...(params.pageCount ? { pageCount: params.pageCount } : {}),
      },
    }),
    prisma.documentAnalysis.upsert({
      where: { documentId: doc.id },
      update: {
        extractedTextEncrypted: encrypted,
        processingStatus: "EXTRACTED",
        errorCode: null,
        errorMessage: null,
      },
      create: {
        documentId: doc.id,
        extractedTextEncrypted: encrypted,
        processingStatus: "EXTRACTED",
        verificationStatus: "UNVERIFIED",
      },
    }),
  ]);

  return { saved: true, processingStatus: "EXTRACTED" as const };
}

export async function updateDocumentMetadata(params: {
  documentId: string;
  advocateId: string;
  originalFileName?: string;
  category?: DocumentCategory;
}) {
  const doc = await prisma.document.findFirst({
    where: { id: params.documentId, deletedAt: null },
    include: { case: true },
  });

  if (!doc || doc.case.advocateId !== params.advocateId) {
    throw new AppError("Document not found or access denied.", 403, "FORBIDDEN");
  }

  return prisma.document.update({
    where: { id: params.documentId },
    data: {
      ...(params.originalFileName ? { originalFileName: params.originalFileName } : {}),
      ...(params.category ? { category: params.category } : {}),
    },
  });
}

export async function shareDocumentWithClient(params: {
  documentId: string;
  advocateId: string;
  clientUserId: string;
  canDownload: boolean;
  shareSummary: boolean;
  revoke?: boolean;
}) {
  if (params.revoke) {
    await prisma.documentShare.updateMany({
      where: {
        documentId: params.documentId,
        clientUserId: params.clientUserId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    await recordAuditLog({
      actorId: params.advocateId,
      action: "DOCUMENT_SHARE_REVOKED",
      resourceType: "Document",
      resourceId: params.documentId,
      metadata: { clientUserId: params.clientUserId },
    });
    return null;
  }

  const share = await prisma.documentShare.upsert({
    where: {
      documentId_clientUserId: {
        documentId: params.documentId,
        clientUserId: params.clientUserId,
      },
    },
    update: {
      canDownload: params.canDownload,
      shareSummary: params.shareSummary,
      revokedAt: null,
      sharedBy: params.advocateId,
    },
    create: {
      documentId: params.documentId,
      clientUserId: params.clientUserId,
      sharedBy: params.advocateId,
      canDownload: params.canDownload,
      shareSummary: params.shareSummary,
    },
    include: {
      document: { select: { originalFileName: true, caseId: true } },
    },
  });

  await prisma.timelineEvent.create({
    data: {
      caseId: share.document.caseId,
      createdBy: params.advocateId,
      sourceDocumentId: params.documentId,
      title: `Document Shared: ${share.document.originalFileName}`,
      description: `Document "${share.document.originalFileName}" was shared with an assigned client.`,
      eventDate: new Date(),
      category: "DOCUMENT",
      sourceType: "MANUAL",
      visibleToClient: true,
    },
  });

  await prisma.notification.create({
    data: {
      recipientId: params.clientUserId,
      type: "DOCUMENT_SHARED",
      title: "New document shared",
      message: `Document "${share.document.originalFileName}" has been shared with you.`,
      targetUrl: `/client/cases/${share.document.caseId}`,
    },
  });

  await recordAuditLog({
    actorId: params.advocateId,
    action: "DOCUMENT_SHARED",
    resourceType: "Document",
    resourceId: params.documentId,
    metadata: {
      clientUserId: params.clientUserId,
      canDownload: params.canDownload,
      shareSummary: params.shareSummary,
    },
  });

  return share;
}

export async function softDeleteDocument(params: {
  documentId: string;
  advocateId: string;
  purgeFromStorage?: boolean;
}) {
  const doc = await prisma.document.findFirst({
    where: { id: params.documentId, deletedAt: null },
    include: { case: true },
  });

  if (!doc || doc.case.advocateId !== params.advocateId) {
    throw new AppError("Document not found or access denied.", 403, "FORBIDDEN");
  }

  await prisma.$transaction([
    prisma.document.update({
      where: { id: params.documentId },
      data: { deletedAt: new Date() },
    }),
    prisma.documentShare.updateMany({
      where: { documentId: params.documentId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.caseSearchIndex.deleteMany({
      where: { documentId: params.documentId },
    }),
  ]);

  if (params.purgeFromStorage) {
    await deletePrivateDocumentObject(doc.storagePath).catch(() => undefined);
  }

  await recordAuditLog({
    actorId: params.advocateId,
    action: "DOCUMENT_DELETED",
    resourceType: "Document",
    resourceId: doc.id,
    metadata: { purged: Boolean(params.purgeFromStorage) },
  });
}
