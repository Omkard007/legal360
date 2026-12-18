import "server-only";
import type { AccountStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { recordAuditLog } from "@/lib/auth/audit";
import { AppError } from "@/lib/utils/api-response";

export async function getAdminDashboardOverview() {
  const [
    totalUsers,
    totalAdvocates,
    totalClients,
    pendingApprovals,
    activeAccounts,
    suspendedAccounts,
    roleGroups,
    recentUsers,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "ADVOCATE" } }),
    prisma.user.count({ where: { role: "CLIENT" } }),
    prisma.advocateProfile.count({ where: { approvalStatus: "PENDING" } }),
    prisma.user.count({ where: { accountStatus: "ACTIVE" } }),
    prisma.user.count({ where: { accountStatus: "SUSPENDED" } }),
    prisma.user.groupBy({
      by: ["role"],
      _count: { role: true },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: { createdAt: true, role: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        actor: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
    }),
  ]);

  // Build 6-month registration trend
  const monthBuckets = new Map<string, { month: string; users: number }>();
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", {
      month: "short",
      year: "2-digit",
    });
    monthBuckets.set(key, { month: label, users: 0 });
  }

  for (const u of recentUsers) {
    const key = `${u.createdAt.getFullYear()}-${String(
      u.createdAt.getMonth() + 1
    ).padStart(2, "0")}`;
    const bucket = monthBuckets.get(key);
    if (bucket) bucket.users += 1;
  }

  return {
    stats: {
      totalUsers,
      totalAdvocates,
      totalClients,
      pendingApprovals,
      activeAccounts,
      suspendedAccounts,
    },
    roleDistribution: roleGroups.map((g) => ({
      role: g.role,
      count: g._count.role,
    })),
    registrationTrends: Array.from(monthBuckets.values()),
    recentActivity,
  };
}

export async function listPlatformUsers(params?: {
  role?: Role;
  accountStatus?: AccountStatus;
  search?: string;
}) {
  return prisma.user.findMany({
    where: {
      ...(params?.role ? { role: params.role } : {}),
      ...(params?.accountStatus ? { accountStatus: params.accountStatus } : {}),
      ...(params?.search
        ? {
            OR: [
              { fullName: { contains: params.search } },
              { email: { contains: params.search } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      imageUrl: true,
      role: true,
      accountStatus: true,
      onboardingCompleted: true,
      createdAt: true,
      updatedAt: true,
      advocateProfile: {
        select: {
          barCouncilNumber: true,
          practiceArea: true,
          experience: true,
          approvalStatus: true,
          approvedAt: true,
        },
      },
      clientProfile: {
        select: {
          contactInformation: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAdminUserDetail(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      clerkId: true,
      email: true,
      fullName: true,
      imageUrl: true,
      role: true,
      accountStatus: true,
      onboardingCompleted: true,
      createdAt: true,
      updatedAt: true,
      advocateProfile: true,
      clientProfile: true,
      _count: {
        select: {
          ownedCases: true,
          caseAssignments: true,
          uploadedDocuments: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }

  const auditLogs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { actorId: userId },
        { resourceType: "User", resourceId: userId },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return { user, auditLogs };
}

export async function processAdvocateApproval(params: {
  adminUserId: string;
  targetUserId: string;
  decision: "APPROVED" | "REJECTED";
  rejectionReason?: string;
}) {
  const targetUser = await prisma.user.findUnique({
    where: { id: params.targetUserId },
    include: { advocateProfile: true },
  });

  if (!targetUser || targetUser.role !== "ADVOCATE" || !targetUser.advocateProfile) {
    throw new AppError(
      "Advocate profile not found for this user.",
      404,
      "ADVOCATE_NOT_FOUND"
    );
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const profile = await tx.advocateProfile.update({
      where: { userId: params.targetUserId },
      data: {
        approvalStatus: params.decision,
        approvedAt: params.decision === "APPROVED" ? now : null,
        approvedBy: params.decision === "APPROVED" ? params.adminUserId : null,
        rejectionReason:
          params.decision === "REJECTED"
            ? params.rejectionReason || "Application did not meet verification requirements."
            : null,
      },
    });

    await tx.notification.create({
      data: {
        recipientId: targetUser.id,
        type: "ACCOUNT_APPROVAL",
        title:
          params.decision === "APPROVED"
            ? "Advocate account approved"
            : "Advocate verification update",
        message:
          params.decision === "APPROVED"
            ? "Your advocate registration has been approved. Full workspace access is now enabled."
            : `Your advocate registration was not approved: ${
                params.rejectionReason || "Please review your registration details."
              }`,
        targetUrl:
          params.decision === "APPROVED"
            ? "/advocate/dashboard"
            : "/pending-approval",
      },
    });

    return profile;
  });

  await recordAuditLog({
    actorId: params.adminUserId,
    action:
      params.decision === "APPROVED"
        ? "ADVOCATE_APPROVED"
        : "ADVOCATE_REJECTED",
    resourceType: "User",
    resourceId: targetUser.id,
    metadata: { barCouncilNumber: targetUser.advocateProfile.barCouncilNumber },
  });

  return updated;
}

export async function updateAdminManagedUser(params: {
  adminUserId: string;
  targetUserId: string;
  accountStatus?: AccountStatus;
  role?: Role;
}) {
  if (params.adminUserId === params.targetUserId && params.accountStatus && params.accountStatus !== "ACTIVE") {
    throw new AppError(
      "Administrators cannot suspend or deactivate their own active account.",
      400,
      "SELF_MODIFICATION_BLOCKED"
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: params.targetUserId },
  });
  if (!target) {
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }

  const nextRole = params.role ?? target.role;
  const nextStatus = params.accountStatus ?? target.accountStatus;
  const wouldRemoveActiveAdmin =
    target.role === "ADMIN" &&
    target.accountStatus === "ACTIVE" &&
    (nextRole !== "ADMIN" || nextStatus !== "ACTIVE");

  if (wouldRemoveActiveAdmin) {
    const activeAdminCount = await prisma.user.count({
      where: { role: "ADMIN", accountStatus: "ACTIVE" },
    });
    if (activeAdminCount <= 1) {
      throw new AppError(
        "Cannot suspend, deactivate, or demote the last active administrator.",
        400,
        "LAST_ADMIN_PROTECTED"
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id: params.targetUserId },
    data: {
      ...(params.accountStatus !== undefined
        ? { accountStatus: params.accountStatus }
        : {}),
      ...(params.role !== undefined ? { role: params.role } : {}),
    },
  });

  await recordAuditLog({
    actorId: params.adminUserId,
    action: "ADMIN_USER_UPDATED",
    resourceType: "User",
    resourceId: target.id,
    metadata: {
      accountStatus: params.accountStatus ?? target.accountStatus,
      role: params.role ?? target.role,
    },
  });

  return updated;
}
