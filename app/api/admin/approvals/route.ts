import type { ApprovalStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireRole } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { adminApprovalSchema } from "@/lib/validation/auth";
import { processAdvocateApproval } from "@/services/admin/admin.service";

export async function GET(req: Request) {
  try {
    await requireRole("ADMIN");
    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status") as ApprovalStatus | null;

    const advocates = await prisma.user.findMany({
      where: {
        role: "ADVOCATE",
        advocateProfile: statusParam
          ? { approvalStatus: statusParam }
          : { isNot: null },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        accountStatus: true,
        createdAt: true,
        advocateProfile: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return ok({ advocates });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireRole("ADMIN");
    const body = await req.json();
    const input = adminApprovalSchema.parse(body);

    const profile = await processAdvocateApproval({
      adminUserId: admin.id,
      targetUserId: input.userId,
      decision: input.decision,
      rejectionReason: input.rejectionReason,
    });

    return ok({ profile });
  } catch (error) {
    return handleApiError(error);
  }
}
