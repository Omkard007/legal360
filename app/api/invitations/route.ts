import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireApprovedAdvocate, requireRole } from "@/lib/auth/guards";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import {
  acceptInvitationSchema,
  invitationCreateSchema,
} from "@/lib/validation/case";
import {
  createClientInvitation,
  redeemClientInvitation,
} from "@/services/clients/client.service";

const revokeSchema = z.object({
  invitationId: z.string().cuid(),
});

export async function POST(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const limit = checkRateLimit(`invite:${advocate.id}`, 20, 60 * 60 * 1000);
    if (!limit.allowed) {
      throw new AppError(
        "Invitation rate limit reached. Please try again later.",
        429,
        "RATE_LIMITED"
      );
    }

    const body = await req.json();
    const input = invitationCreateSchema.parse(body);

    const result = await createClientInvitation({
      advocateId: advocate.id,
      email: input.email,
      clientContactId: input.clientContactId,
      caseId: input.caseId,
      expiresInDays: input.expiresInDays,
    });

    return ok(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const client = await requireRole("CLIENT");
    const body = await req.json();
    const input = acceptInvitationSchema.parse(body);

    const invitation = await redeemClientInvitation({
      rawToken: input.token,
      clientUserId: client.id,
      clientEmail: client.email,
    });

    return ok({ accepted: true, caseId: invitation.caseId });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = revokeSchema.parse(body);

    await prisma.invitation.updateMany({
      where: {
        id: input.invitationId,
        advocateId: advocate.id,
        status: "PENDING",
      },
      data: { status: "REVOKED" },
    });

    return ok({ revoked: true });
  } catch (error) {
    return handleApiError(error);
  }
}
