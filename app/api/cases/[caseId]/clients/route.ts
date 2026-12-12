import { z } from "zod";
import { requireApprovedAdvocate } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { assignClientSchema } from "@/lib/validation/case";
import {
  assignClientToCase,
  removeClientFromCase,
} from "@/services/cases/case.service";

interface RouteContext {
  params: Promise<{ caseId: string }>;
}

const removeSchema = z.object({
  clientUserId: z.string().cuid(),
});

export async function POST(req: Request, context: RouteContext) {
  try {
    const { caseId } = await context.params;
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = assignClientSchema.parse(body);

    const assignment = await assignClientToCase({
      caseId,
      advocateId: advocate.id,
      clientUserId: input.clientUserId,
    });

    return ok(assignment, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    const { caseId } = await context.params;
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = removeSchema.parse(body);

    await removeClientFromCase({
      caseId,
      advocateId: advocate.id,
      clientUserId: input.clientUserId,
    });

    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
