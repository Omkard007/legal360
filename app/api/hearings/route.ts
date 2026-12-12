import type { HearingStatus } from "@prisma/client";
import { z } from "zod";
import {
  requireActiveAccount,
  requireApprovedAdvocate,
} from "@/lib/auth/guards";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import {
  hearingCreateSchema,
  hearingUpdateSchema,
} from "@/lib/validation/tracking";
import {
  createHearing,
  deleteHearing,
  listAdvocateHearings,
  listClientHearings,
  updateHearing,
} from "@/services/tracking/hearing.service";

const patchHearingBody = hearingUpdateSchema.extend({
  id: z.string().cuid(),
});

const deleteHearingBody = z.object({
  id: z.string().cuid(),
});

export async function GET(req: Request) {
  try {
    const user = await requireActiveAccount();
    const { searchParams } = new URL(req.url);

    if (user.role === "CLIENT") {
      const items = await listClientHearings(user.id);
      return ok({ items });
    }

    if (user.role !== "ADVOCATE") {
      throw new AppError(
        "Administrators cannot access case hearings.",
        403,
        "FORBIDDEN"
      );
    }

    const advocate = await requireApprovedAdvocate();
    const statusParam = searchParams.get("status") as HearingStatus | null;
    const items = await listAdvocateHearings(advocate.id, {
      caseId: searchParams.get("caseId") || undefined,
      status: statusParam || undefined,
    });
    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = hearingCreateSchema.parse(body);

    const created = await createHearing(advocate.id, input);
    return ok(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = patchHearingBody.parse(body);

    const updated = await updateHearing(input.id, advocate.id, input);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = deleteHearingBody.parse(body);

    await deleteHearing(input.id, advocate.id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
