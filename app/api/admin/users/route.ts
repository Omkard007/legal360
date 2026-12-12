import type { AccountStatus, Role } from "@prisma/client";
import { z } from "zod";
import { requireRole } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { adminUserUpdateSchema } from "@/lib/validation/auth";
import {
  listPlatformUsers,
  updateAdminManagedUser,
} from "@/services/admin/admin.service";

const patchUserSchema = adminUserUpdateSchema.extend({
  userId: z.string().cuid(),
});

export async function GET(req: Request) {
  try {
    await requireRole("ADMIN");
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") as Role | null;
    const accountStatus = searchParams.get(
      "accountStatus"
    ) as AccountStatus | null;
    const search = searchParams.get("search")?.trim() || undefined;

    const users = await listPlatformUsers({
      role: role || undefined,
      accountStatus: accountStatus || undefined,
      search,
    });
    return ok({ users });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireRole("ADMIN");
    const body = await req.json();
    const input = patchUserSchema.parse(body);

    const updated = await updateAdminManagedUser({
      adminUserId: admin.id,
      targetUserId: input.userId,
      accountStatus: input.accountStatus,
      role: input.role,
    });

    return ok({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
