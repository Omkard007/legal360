import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireRole } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/auth/audit";
import { handleApiError, ok } from "@/lib/utils/api-response";

const settingSchema = z.object({
  key: z.string().trim().min(2).max(80),
  value: z.string().trim().max(1000),
});

export async function GET() {
  try {
    await requireRole("ADMIN");
    const [logs, settings] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          actor: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
      }),
      prisma.platformSetting.findMany({
        orderBy: { key: "asc" },
      }),
    ]);

    return ok({ logs, settings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireRole("ADMIN");
    const body = await req.json();
    const input = settingSchema.parse(body);

    const setting = await prisma.platformSetting.upsert({
      where: { key: input.key },
      update: { value: input.value, updatedBy: admin.id },
      create: { key: input.key, value: input.value, updatedBy: admin.id },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "PLATFORM_SETTING_UPDATED",
      resourceType: "PlatformSetting",
      resourceId: input.key,
    });

    return ok({ setting });
  } catch (error) {
    return handleApiError(error);
  }
}
