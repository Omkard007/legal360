import { prisma } from "@/lib/db/prisma";
import {
  requireApprovedAdvocate,
  requireDocumentAccess,
} from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { documentUpdateSchema } from "@/lib/validation/document";
import {
  softDeleteDocument,
  updateDocumentMetadata,
} from "@/services/documents/document.service";
import { getAdvocateDocumentAnalysisDetail } from "@/services/analysis/analysis.service";

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;
    const access = await requireDocumentAccess(documentId);

    if (access.accessMode === "OWNER") {
      const detail = await getAdvocateDocumentAnalysisDetail(
        documentId,
        access.user.id
      );
      return ok({ accessMode: "OWNER", ...detail });
    }

    const analysis = await prisma.documentAnalysis.findUnique({
      where: { documentId },
      select: {
        summary: true,
        verificationStatus: true,
        reviewedAt: true,
      },
    });

    const approvedSummary =
      access.share?.shareSummary && analysis?.verificationStatus === "APPROVED"
        ? analysis.summary
        : null;

    return ok({
      accessMode: "CLIENT",
      document: {
        id: access.document.id,
        documentCode: access.document.documentCode,
        caseId: access.document.caseId,
        originalFileName: access.document.originalFileName,
        mimeType: access.document.mimeType,
        fileSize: access.document.fileSize,
        category: access.document.category,
        createdAt: access.document.createdAt,
        canDownload: access.share?.canDownload ?? false,
        approvedSummary,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = documentUpdateSchema.parse(body);

    const updated = await updateDocumentMetadata({
      documentId,
      advocateId: advocate.id,
      originalFileName: input.originalFileName,
      category: input.category,
    });

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;
    const advocate = await requireApprovedAdvocate();
    const { searchParams } = new URL(req.url);
    const purge = searchParams.get("purge") === "true";

    await softDeleteDocument({
      documentId,
      advocateId: advocate.id,
      purgeFromStorage: purge,
    });

    return ok({ deleted: true, documentId });
  } catch (error) {
    return handleApiError(error);
  }
}
