import { prisma } from "@/lib/db/prisma";
import {
  requireApprovedAdvocate,
  requireCaseAccess,
  requireCaseOwnership,
} from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/auth/audit";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { caseUpdateSchema } from "@/lib/validation/case";
import {
  getAdvocateCaseDetail,
  getClientCaseDetail,
  updateCaseRecord,
} from "@/services/cases/case.service";

interface RouteContext {
  params: Promise<{ caseId: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { caseId } = await context.params;
    const access = await requireCaseAccess(caseId);

    if (access.accessMode === "OWNER") {
      const detail = await getAdvocateCaseDetail(caseId, access.user.id);
      return ok({ accessMode: "OWNER", caseDetail: detail });
    }

    const detail = await getClientCaseDetail(caseId, access.user.id);
    return ok({ accessMode: "CLIENT", ...detail });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const { caseId } = await context.params;
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = caseUpdateSchema.parse(body);

    const updated = await updateCaseRecord(caseId, advocate.id, input);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  try {
    const { caseId } = await context.params;
    const { user, caseRecord } = await requireCaseOwnership(caseId);

    await prisma.$transaction([
      prisma.case.update({
        where: { id: caseRecord.id },
        data: { status: "ARCHIVED" },
      }),
      prisma.caseSearchIndex.updateMany({
        where: { caseId: caseRecord.id },
        data: { caseStatus: "ARCHIVED" },
      }),
    ]);

    await recordAuditLog({
      actorId: user.id,
      action: "CASE_ARCHIVED",
      resourceType: "Case",
      resourceId: caseRecord.id,
    });

    return ok({ archived: true, caseId: caseRecord.id });
  } catch (error) {
    return handleApiError(error);
  }
}
