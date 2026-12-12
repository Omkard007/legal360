import { prisma } from "@/lib/db/prisma";
import { requireActiveAccount } from "@/lib/auth/guards";
import { resolvePortalPath } from "@/lib/auth/redirects";
import { recordAuditLog } from "@/lib/auth/audit";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { onboardingSchema } from "@/lib/validation/auth";
import { redeemClientInvitation } from "@/services/clients/client.service";

/**
 * Completes role-specific onboarding for newly registered users.
 * Strictly restricts public onboarding to ADVOCATE or CLIENT; ADMIN is never permitted.
 */
export async function POST(req: Request) {
  try {
    const user = await requireActiveAccount();

    if (user.role === "ADMIN") {
      throw new AppError(
        "Administrator accounts cannot use public onboarding.",
        403,
        "FORBIDDEN"
      );
    }

    if (user.onboardingCompleted) {
      return ok({
        user,
        portalPath: resolvePortalPath(user),
      });
    }

    const body = await req.json();
    const parsed = onboardingSchema.parse(body);

    if (parsed.role === "ADVOCATE") {
      const existingBar = await prisma.advocateProfile.findUnique({
        where: { barCouncilNumber: parsed.barCouncilNumber },
      });
      if (existingBar && existingBar.userId !== user.id) {
        throw new AppError(
          "This Bar Council registration number is already registered.",
          409,
          "DUPLICATE_BAR_NUMBER"
        );
      }

      const updatedUser = await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: {
            fullName: parsed.fullName,
            role: "ADVOCATE",
            onboardingCompleted: true,
          },
        });

        await tx.advocateProfile.upsert({
          where: { userId: user.id },
          update: {
            barCouncilNumber: parsed.barCouncilNumber,
            practiceArea: parsed.practiceArea,
            experience: parsed.experience,
            contactInformation: parsed.contactInformation,
            officeAddress: parsed.officeAddress || null,
            approvalStatus: "PENDING",
          },
          create: {
            userId: user.id,
            barCouncilNumber: parsed.barCouncilNumber,
            practiceArea: parsed.practiceArea,
            experience: parsed.experience,
            contactInformation: parsed.contactInformation,
            officeAddress: parsed.officeAddress || null,
            approvalStatus: "PENDING",
          },
        });

        // Notify administrators of pending advocate approval
        const admins = await tx.user.findMany({
          where: { role: "ADMIN", accountStatus: "ACTIVE" },
          select: { id: true },
        });
        if (admins.length > 0) {
          await tx.notification.createMany({
            data: admins.map((a) => ({
              recipientId: a.id,
              type: "ACCOUNT_APPROVAL",
              title: "New advocate verification request",
              message: `${parsed.fullName} (Bar ID: ${parsed.barCouncilNumber}) submitted registration for approval.`,
              targetUrl: "/admin/approvals",
            })),
          });
        }

        return tx.user.findUniqueOrThrow({
          where: { id: user.id },
          include: { advocateProfile: true, clientProfile: true },
        });
      });

      await recordAuditLog({
        actorId: user.id,
        action: "ADVOCATE_ONBOARDING_SUBMITTED",
        resourceType: "User",
        resourceId: user.id,
        metadata: { barCouncilNumber: parsed.barCouncilNumber },
      });

      return ok({
        user: updatedUser,
        portalPath: resolvePortalPath(updatedUser),
      });
    }

    // Client onboarding
    const updatedUser = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          fullName: parsed.fullName,
          role: "CLIENT",
          onboardingCompleted: true,
        },
      });

      await tx.clientProfile.upsert({
        where: { userId: user.id },
        update: {
          contactInformation: parsed.contactInformation,
          address: parsed.address || null,
        },
        create: {
          userId: user.id,
          contactInformation: parsed.contactInformation,
          address: parsed.address || null,
        },
      });

      return tx.user.findUniqueOrThrow({
        where: { id: user.id },
        include: { advocateProfile: true, clientProfile: true },
      });
    });

    if (parsed.invitationToken && parsed.invitationToken.trim().length > 0) {
      await redeemClientInvitation({
        rawToken: parsed.invitationToken,
        clientUserId: updatedUser.id,
        clientEmail: updatedUser.email,
      });
    }

    await recordAuditLog({
      actorId: user.id,
      action: "CLIENT_ONBOARDING_COMPLETED",
      resourceType: "User",
      resourceId: user.id,
    });

    return ok({
      user: updatedUser,
      portalPath: resolvePortalPath(updatedUser),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
