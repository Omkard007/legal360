import type { DocumentCategory } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  requireActiveAccount,
  requireApprovedAdvocate,
  requireCaseOwnership,
} from "@/lib/auth/guards";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { getMaxUploadSizeBytes } from "@/lib/utils/env";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import {
  documentCategoryValues,
  validateUploadedFile,
} from "@/lib/validation/document";
import { createAndUploadDocument } from "@/services/documents/document.service";

export async function GET(req: Request) {
  try {
    const user = await requireActiveAccount();
    const { searchParams } = new URL(req.url);
    const caseId = searchParams.get("caseId") || undefined;

    if (user.role === "CLIENT") {
      const shares = await prisma.documentShare.findMany({
        where: {
          clientUserId: user.id,
          revokedAt: null,
          document: {
            deletedAt: null,
            ...(caseId ? { caseId } : {}),
          },
        },
        include: {
          document: {
            select: {
              id: true,
              documentCode: true,
              caseId: true,
              originalFileName: true,
              mimeType: true,
              fileSize: true,
              category: true,
              createdAt: true,
              case: {
                select: { id: true, caseCode: true, title: true },
              },
              analysis: {
                select: {
                  summary: true,
                  verificationStatus: true,
                  reviewedAt: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const items = shares.map((s) => ({
        ...s.document,
        canDownload: s.canDownload,
        shareSummary: s.shareSummary,
        approvedSummary:
          s.shareSummary &&
          s.document.analysis?.verificationStatus === "APPROVED"
            ? s.document.analysis.summary
            : null,
        analysis: undefined,
      }));

      return ok({ items });
    }

    if (user.role !== "ADVOCATE") {
      throw new AppError(
        "Administrators cannot access legal documents.",
        403,
        "FORBIDDEN"
      );
    }

    const advocate = await requireApprovedAdvocate();
    const categoryParam = searchParams.get("category");
    const category = documentCategoryValues.includes(
      categoryParam as DocumentCategory
    )
      ? (categoryParam as DocumentCategory)
      : undefined;

    const items = await prisma.document.findMany({
      where: {
        deletedAt: null,
        case: { advocateId: advocate.id },
        ...(caseId ? { caseId } : {}),
        ...(category ? { category } : {}),
      },
      include: {
        case: { select: { id: true, caseCode: true, title: true } },
        analysis: {
          select: {
            id: true,
            processingStatus: true,
            verificationStatus: true,
            reviewedAt: true,
          },
        },
        _count: {
          select: { shares: { where: { revokedAt: null } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const limit = checkRateLimit(`upload:${advocate.id}`, 30, 60 * 60 * 1000);
    if (!limit.allowed) {
      throw new AppError(
        "Document upload rate limit exceeded. Please try again later.",
        429,
        "RATE_LIMITED"
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const caseId = String(formData.get("caseId") ?? "");
    const rawCategory = String(formData.get("category") ?? "OTHER");

    if (!caseId) {
      throw new AppError("Case ID is required.", 400, "MISSING_CASE_ID");
    }

    await requireCaseOwnership(caseId);

    if (!(file instanceof File)) {
      throw new AppError("A valid file is required.", 400, "MISSING_FILE");
    }

    const category: DocumentCategory = documentCategoryValues.includes(
      rawCategory as DocumentCategory
    )
      ? (rawCategory as DocumentCategory)
      : "OTHER";

    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    const validation = validateUploadedFile({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: fileBuffer.byteLength,
      headerBytes: new Uint8Array(fileBuffer.subarray(0, 16)),
      maxSizeBytes: getMaxUploadSizeBytes(),
    });

    if (!validation.valid || !validation.sanitizedName || !validation.detectedMime) {
      throw new AppError(
        validation.error ?? "Invalid file upload.",
        400,
        "INVALID_FILE"
      );
    }

    const created = await createAndUploadDocument({
      caseId,
      uploadedBy: advocate.id,
      originalFileName: validation.sanitizedName,
      mimeType: validation.detectedMime,
      fileSize: fileBuffer.byteLength,
      category,
      fileBuffer,
    });

    return ok(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
