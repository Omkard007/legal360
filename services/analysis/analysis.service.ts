import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { analyzeLegalDocumentWithGemini } from "@/lib/ai/gemini";
import {
  encryptSensitiveText,
  tryDecryptSensitiveText,
} from "@/lib/encryption/crypto";
import { recordAuditLog } from "@/lib/auth/audit";
import { AppError } from "@/lib/utils/api-response";
import type { LegalDocumentAnalysis } from "@/lib/validation/analysis";
import { z } from "zod";
import { verifyAnalysisSchema } from "@/lib/validation/analysis";

export async function runDocumentAiAnalysis(params: {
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

  // Prevent duplicate concurrent analysis requests (2-minute lock window)
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
  if (doc.processingStatus === "ANALYZING" && doc.updatedAt > twoMinutesAgo) {
    throw new AppError(
      "AI analysis is already in progress for this document.",
      409,
      "ANALYSIS_IN_PROGRESS"
    );
  }

  if (!process.env.APP_ENCRYPTION_KEY?.trim()) {
    throw new AppError(
      "APP_ENCRYPTION_KEY must be configured to store encrypted document text.",
      503,
      "ENCRYPTION_NOT_CONFIGURED"
    );
  }

  const encryptedText = encryptSensitiveText(params.extractedText);

  await prisma.$transaction([
    prisma.document.update({
      where: { id: doc.id },
      data: {
        processingStatus: "ANALYZING",
        ...(params.pageCount ? { pageCount: params.pageCount } : {}),
      },
    }),
    prisma.documentAnalysis.upsert({
      where: { documentId: doc.id },
      update: {
        extractedTextEncrypted: encryptedText,
        processingStatus: "ANALYZING",
        errorCode: null,
        errorMessage: null,
      },
      create: {
        documentId: doc.id,
        extractedTextEncrypted: encryptedText,
        processingStatus: "ANALYZING",
        verificationStatus: "UNVERIFIED",
      },
    }),
  ]);

  try {
    const result = await analyzeLegalDocumentWithGemini({
      documentTitle: doc.originalFileName,
      documentCategory: doc.category,
      extractedText: params.extractedText,
    });

    const updated = await prisma.$transaction(async (tx) => {
      await tx.document.update({
        where: { id: doc.id },
        data: { processingStatus: "REVIEW_REQUIRED" },
      });

      return tx.documentAnalysis.update({
        where: { documentId: doc.id },
        data: {
          summary: result.analysis.summary,
          structuredAnalysis:
            result.analysis as unknown as Prisma.InputJsonValue,
          processingStatus: "REVIEW_REQUIRED",
          verificationStatus: "UNVERIFIED",
          modelIdentifier: result.modelIdentifier,
          promptVersion: result.promptVersion,
          errorCode: null,
          errorMessage: null,
        },
      });
    });

    await prisma.notification.create({
      data: {
        recipientId: params.advocateId,
        type: "ANALYSIS_READY",
        title: `AI analysis ready for review`,
        message: `Review and verify extracted findings for "${doc.originalFileName}" before publishing.`,
        targetUrl: `/advocate/analysis/${doc.id}`,
      },
    });

    await recordAuditLog({
      actorId: params.advocateId,
      action: "DOCUMENT_AI_ANALYZED",
      resourceType: "Document",
      resourceId: doc.id,
      metadata: {
        modelIdentifier: result.modelIdentifier,
        promptVersion: result.promptVersion,
      },
    });

    return updated;
  } catch (err) {
    const errorCode = err instanceof AppError ? err.code : "AI_ANALYSIS_FAILED";
    const errorMessage =
      err instanceof Error ? err.message : "AI analysis failed.";

    await prisma.$transaction([
      prisma.document.update({
        where: { id: doc.id },
        data: { processingStatus: "FAILED" },
      }),
      prisma.documentAnalysis.updateMany({
        where: { documentId: doc.id },
        data: {
          processingStatus: "FAILED",
          errorCode,
          errorMessage,
        },
      }),
      prisma.notification.create({
        data: {
          recipientId: params.advocateId,
          type: "SYSTEM",
          title: "AI analysis failed",
          message: `Analysis could not be completed for "${doc.originalFileName}". You can retry safely.`,
          targetUrl: `/advocate/analysis/${doc.id}`,
        },
      }),
    ]);

    throw err;
  }
}

export async function getAdvocateDocumentAnalysisDetail(
  documentId: string,
  advocateId: string
) {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, deletedAt: null },
    include: {
      case: {
        select: {
          id: true,
          caseCode: true,
          title: true,
          caseType: true,
          courtName: true,
          advocateId: true,
        },
      },
      analysis: true,
      shares: {
        where: { revokedAt: null },
        include: {
          client: { select: { id: true, fullName: true, email: true } },
        },
      },
    },
  });

  if (!doc || doc.case.advocateId !== advocateId) {
    throw new AppError("Document not found or access denied.", 403, "FORBIDDEN");
  }

  const extractedText = tryDecryptSensitiveText(
    doc.analysis?.extractedTextEncrypted
  );

  return {
    document: doc,
    extractedText,
  };
}

/**
 * Advocate verification & approval workflow.
 * Only after explicit approval can AI summaries enter CaseSearchIndex or timeline events
 * be added to the official case timeline.
 */
export async function verifyDocumentAnalysis(params: {
  documentId: string;
  advocateId: string;
  input: z.infer<typeof verifyAnalysisSchema>;
}) {
  const doc = await prisma.document.findFirst({
    where: { id: params.documentId, deletedAt: null },
    include: {
      case: true,
      analysis: true,
    },
  });

  if (!doc || doc.case.advocateId !== params.advocateId) {
    throw new AppError("Document not found or access denied.", 403, "FORBIDDEN");
  }

  // Prevent duplicate concurrent analysis requests (2-minute lock window)
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
  if (doc.processingStatus === "ANALYZING" && doc.updatedAt > twoMinutesAgo) {
    throw new AppError(
      "AI analysis is already in progress for this document.",
      409,
      "ANALYSIS_IN_PROGRESS"
    );
  }

  if (!doc.analysis) {
    throw new AppError(
      "No analysis record exists for this document.",
      400,
      "ANALYSIS_NOT_FOUND"
    );
  }

  const now = new Date();
  const isApproved = params.input.decision === "APPROVED";
  const finalSummary = params.input.summary ?? doc.analysis.summary ?? "";
  const effectiveStructured = (params.input.editedAnalysis ??
    doc.analysis.structuredAnalysis) as LegalDocumentAnalysis | null;

  await prisma.$transaction(async (tx) => {
    await tx.document.update({
      where: { id: doc.id },
      data: {
        processingStatus: isApproved ? "COMPLETED" : "REVIEW_REQUIRED",
      },
    });

    await tx.documentAnalysis.update({
      where: { documentId: doc.id },
      data: {
        summary: finalSummary,
        ...(params.input.editedAnalysis
          ? {
              advocateEditedAnalysis:
                params.input.editedAnalysis as unknown as Prisma.InputJsonValue,
            }
          : {}),
        verificationStatus: params.input.decision,
        processingStatus: isApproved ? "COMPLETED" : "REVIEW_REQUIRED",
        reviewedBy: params.advocateId,
        reviewedAt: now,
        verificationNotes: params.input.verificationNotes ?? null,
      },
    });

    // Add advocate-verified timeline events only when explicitly approved & requested
    if (isApproved && params.input.timelineEventsToApprove?.length) {
      for (const ev of params.input.timelineEventsToApprove) {
        const parsedDate = new Date(ev.eventDate);
        if (Number.isNaN(parsedDate.getTime())) continue;

        // Prevent duplicate timeline events for the same document, title & date
        const duplicate = await tx.timelineEvent.findFirst({
          where: {
            caseId: doc.caseId,
            sourceDocumentId: doc.id,
            title: ev.title,
            eventDate: parsedDate,
          },
        });
        if (duplicate) continue;

        await tx.timelineEvent.create({
          data: {
            caseId: doc.caseId,
            createdBy: params.advocateId,
            sourceDocumentId: doc.id,
            title: ev.title,
            description: ev.description,
            eventDate: parsedDate,
            category: ev.category,
            sourceType: "AI_APPROVED",
            visibleToClient: ev.visibleToClient,
            sourceReference: ev.sourceReference ?? doc.documentCode,
          },
        });
      }
    }

    // Add advocate-verified deadline reminders only when explicitly requested
    if (isApproved && params.input.deadlinesToApprove?.length) {
      for (const dl of params.input.deadlinesToApprove) {
        const dueDate = new Date(dl.dueDate);
        if (Number.isNaN(dueDate.getTime())) continue;

        const duplicateReminder = await tx.reminder.findFirst({
          where: {
            userId: params.advocateId,
            caseId: doc.caseId,
            title: dl.title,
            dueDate,
          },
        });
        if (duplicateReminder) continue;

        await tx.reminder.create({
          data: {
            userId: params.advocateId,
            caseId: doc.caseId,
            title: dl.title,
            description: `Extracted from ${doc.originalFileName} and verified by advocate.`,
            reminderType: "DEADLINE",
            dueDate,
            offsetDays: dl.offsetDays,
          },
        });
      }
    }

    // Notify clients who already have summary sharing enabled on this document
    if (isApproved) {
      const summaryShares = await tx.documentShare.findMany({
        where: {
          documentId: doc.id,
          shareSummary: true,
          revokedAt: null,
        },
        select: { clientUserId: true },
      });
      if (summaryShares.length > 0) {
        await tx.notification.createMany({
          data: summaryShares.map((s) => ({
            recipientId: s.clientUserId,
            type: "DOCUMENT_SHARED",
            title: "Verified document summary available",
            message: `An advocate-verified summary for "${doc.originalFileName}" is now available.`,
            targetUrl: `/client/documents/${doc.id}`,
          })),
        });
      }
    }

    // Publish ONLY explicitly approved summary & legal sections to FULLTEXT search index
    if (isApproved && params.input.publishToSearchIndex) {
      const legalSectionsText =
        effectiveStructured?.legalSections
          ?.map((s) => `${s.act} Section ${s.section}`)
          .join("; ") ?? "";
      const keyPointsText =
        effectiveStructured?.keyPoints?.map((k) => k.statement).join(" ") ?? "";

      await tx.caseSearchIndex.upsert({
        where: { documentId: doc.id },
        update: {
          title: doc.originalFileName,
          caseNumber:
            effectiveStructured?.caseNumber ??
            doc.case.officialCaseNumber ??
            doc.case.caseCode,
          courtName: effectiveStructured?.courtName ?? doc.case.courtName,
          caseType: doc.case.caseType,
          caseStatus: doc.case.status,
          documentCategory: doc.category,
          approvedSummary: finalSummary,
          legalSections: legalSectionsText,
          searchableContent: `${finalSummary} ${keyPointsText}`.trim(),
        },
        create: {
          caseId: doc.caseId,
          documentId: doc.id,
          advocateId: params.advocateId,
          title: doc.originalFileName,
          caseNumber:
            effectiveStructured?.caseNumber ??
            doc.case.officialCaseNumber ??
            doc.case.caseCode,
          courtName: effectiveStructured?.courtName ?? doc.case.courtName,
          caseType: doc.case.caseType,
          caseStatus: doc.case.status,
          documentCategory: doc.category,
          approvedSummary: finalSummary,
          legalSections: legalSectionsText,
          searchableContent: `${finalSummary} ${keyPointsText}`.trim(),
        },
      });
    } else if (!isApproved) {
      await tx.caseSearchIndex.deleteMany({
        where: { documentId: doc.id },
      });
    }
  });

  await recordAuditLog({
    actorId: params.advocateId,
    action: isApproved ? "ANALYSIS_APPROVED" : "ANALYSIS_REJECTED",
    resourceType: "DocumentAnalysis",
    resourceId: doc.analysis.id,
    metadata: {
      documentId: doc.id,
      eventsAdded: params.input.timelineEventsToApprove?.length ?? 0,
    },
  });

  return prisma.documentAnalysis.findUnique({
    where: { documentId: doc.id },
  });
}
