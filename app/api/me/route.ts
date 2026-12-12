import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireActiveAccount, requireAuth } from "@/lib/auth/guards";
import { resolvePortalPath } from "@/lib/auth/redirects";
import { handleApiError, ok } from "@/lib/utils/api-response";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  contactInformation: z.string().trim().min(6).max(120).optional(),
  officeAddress: z.string().trim().max(500).optional(),
  address: z.string().trim().max(500).optional(),
  practiceArea: z.string().trim().min(2).max(120).optional(),
});

export async function GET() {
  try {
    const user = await requireAuth();
    return ok({
      user,
      portalPath: resolvePortalPath(user),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireActiveAccount();
    const body = await req.json();
    const input = updateProfileSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      if (input.fullName) {
        await tx.user.update({
          where: { id: user.id },
          data: { fullName: input.fullName },
        });
      }

      if (user.role === "ADVOCATE" && user.advocateProfile) {
        await tx.advocateProfile.update({
          where: { userId: user.id },
          data: {
            ...(input.contactInformation !== undefined
              ? { contactInformation: input.contactInformation }
              : {}),
            ...(input.officeAddress !== undefined
              ? { officeAddress: input.officeAddress || null }
              : {}),
            ...(input.practiceArea !== undefined
              ? { practiceArea: input.practiceArea }
              : {}),
          },
        });
      }

      if (user.role === "CLIENT" && user.clientProfile) {
        await tx.clientProfile.update({
          where: { userId: user.id },
          data: {
            ...(input.contactInformation !== undefined
              ? { contactInformation: input.contactInformation }
              : {}),
            ...(input.address !== undefined
              ? { address: input.address || null }
              : {}),
          },
        });
      }

      return tx.user.findUnique({
        where: { id: user.id },
        include: { advocateProfile: true, clientProfile: true },
      });
    });

    return ok({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
