import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/utils/api-response";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/utils/env";
import {
  AUTH_USER_INCLUDE,
  syncClerkUserIdentity,
} from "@/lib/auth/user-sync";
import type { AuthContextUser } from "@/types";

export type AuthConfigErrorReason =
  | "AUTH_NOT_CONFIGURED"
  | "DATABASE_NOT_CONFIGURED"
  | "DATABASE_UNAVAILABLE"
  | "IDENTITY_CONFLICT"
  | "MISSING_USER_SYNC"
  | "UNEXPECTED_ERROR";

export type AuthSessionState =
  | { status: "UNAUTHENTICATED" }
  | {
      status: "CONFIG_ERROR";
      reason: AuthConfigErrorReason;
      message: string;
    }
  | { status: "AUTHENTICATED"; user: AuthContextUser };

function isDatabaseConnectivityError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String((err as { code: unknown }).code) : "";
  const name = "name" in err ? String((err as { name: unknown }).name) : "";
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return (
    code === "P1001" ||
    code === "P1002" ||
    code === "P1003" ||
    code === "P1017" ||
    name === "PrismaClientInitializationError" ||
    msg.includes("can't reach database server") ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout")
  );
}

/**
 * Resolves Clerk authentication and MySQL user state explicitly, distinguishing
 * unauthenticated visitors, database connectivity failures, identity conflicts,
 * missing user sync, and unexpected errors so auth pages never loop.
 */
export async function getAuthSessionState(): Promise<AuthSessionState> {
  if (!isClerkConfigured()) {
    return {
      status: "CONFIG_ERROR",
      reason: "AUTH_NOT_CONFIGURED",
      message:
        "Clerk environment variables (NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY) are not configured.",
    };
  }

  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return { status: "UNAUTHENTICATED" };
  }

  if (!isDatabaseConfigured()) {
    return {
      status: "CONFIG_ERROR",
      reason: "DATABASE_NOT_CONFIGURED",
      message:
        "DATABASE_URL is not configured in this environment. Add your MySQL connection string and run Prisma migrations.",
    };
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
      include: AUTH_USER_INCLUDE,
    });

    if (existing) {
      return { status: "AUTHENTICATED", user: existing };
    }

    // Fallback synchronization if Clerk webhook hasn't arrived yet
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return { status: "UNAUTHENTICATED" };
    }

    const primaryEmail =
      clerkUser.emailAddresses.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;

    if (!primaryEmail) {
      return {
        status: "CONFIG_ERROR",
        reason: "MISSING_USER_SYNC",
        message:
          "Your signed-in Clerk account does not have a verified primary email address required for user synchronization.",
      };
    }

    const normalizedEmail = primaryEmail.toLowerCase();
    const fullName =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
      normalizedEmail.split("@")[0] ||
      "Legal360 User";

    const syncResult = await syncClerkUserIdentity({
      clerkId: clerkUserId,
      email: normalizedEmail,
      fullName,
      imageUrl: clerkUser.imageUrl ?? null,
      updateIdentityOnMatch: false,
    });

    if (syncResult.status === "IDENTITY_CONFLICT") {
      return {
        status: "CONFIG_ERROR",
        reason: "IDENTITY_CONFLICT",
        message: syncResult.message,
      };
    }

    return { status: "AUTHENTICATED", user: syncResult.user };
  } catch (err) {
    console.error(
      "[Legal360 Auth/DB Sync Error]",
      err instanceof Error ? err.message : "Unknown error"
    );

    if (isDatabaseConnectivityError(err)) {
      return {
        status: "CONFIG_ERROR",
        reason: "DATABASE_UNAVAILABLE",
        message:
          "Unable to reach the MySQL database server. Verify DATABASE_URL and database availability.",
      };
    }

    return {
      status: "CONFIG_ERROR",
      reason: "UNEXPECTED_ERROR",
      message:
        "An unexpected error occurred while synchronizing your account. Please retry or contact an administrator.",
    };
  }
}

/**
 * Resolves the authenticated Clerk user against MySQL.
 * Returns null if unauthenticated or if DB/Clerk sync fails.
 */
export async function getSessionUserOrNull(): Promise<AuthContextUser | null> {
  const state = await getAuthSessionState();
  return state.status === "AUTHENTICATED" ? state.user : null;
}

/**
 * Requires an authenticated Clerk session and resolved MySQL user record.
 */
export async function requireAuth(): Promise<AuthContextUser> {
  const state = await getAuthSessionState();
  if (state.status === "UNAUTHENTICATED") {
    throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
  }
  if (state.status === "CONFIG_ERROR") {
    const statusMap: Record<AuthConfigErrorReason, number> = {
      AUTH_NOT_CONFIGURED: 503,
      DATABASE_NOT_CONFIGURED: 503,
      DATABASE_UNAVAILABLE: 503,
      IDENTITY_CONFLICT: 409,
      MISSING_USER_SYNC: 422,
      UNEXPECTED_ERROR: 500,
    };
    throw new AppError(
      state.message,
      statusMap[state.reason],
      state.reason
    );
  }
  return state.user;
}

/**
 * Requires an authenticated user whose account is ACTIVE (not SUSPENDED or DEACTIVATED).
 */
export async function requireActiveAccount(): Promise<AuthContextUser> {
  const user = await requireAuth();
  if (user.accountStatus === "SUSPENDED") {
    throw new AppError(
      "Your account has been suspended by an administrator.",
      403,
      "ACCOUNT_SUSPENDED"
    );
  }
  if (user.accountStatus === "DEACTIVATED") {
    throw new AppError(
      "Your account has been deactivated.",
      403,
      "ACCOUNT_DEACTIVATED"
    );
  }
  return user;
}

/**
 * Requires an active authenticated user with one of the permitted roles.
 */
export async function requireRole(
  allowedRoles: Role | Role[]
): Promise<AuthContextUser> {
  const user = await requireActiveAccount();
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  if (!roles.includes(user.role)) {
    throw new AppError(
      "You do not have permission to access this resource.",
      403,
      "FORBIDDEN"
    );
  }

  return user;
}

/**
 * Requires an active user with ADVOCATE role AND APPROVED advocate profile status.
 * Pending or rejected advocates are blocked from advocate operations.
 */
export async function requireApprovedAdvocate(): Promise<AuthContextUser> {
  const user = await requireRole("ADVOCATE");
  if (!user.onboardingCompleted || !user.advocateProfile) {
    throw new AppError(
      "Advocate onboarding is incomplete.",
      403,
      "ONBOARDING_REQUIRED"
    );
  }
  if (user.advocateProfile.approvalStatus !== "APPROVED") {
    throw new AppError(
      "Your advocate account is awaiting administrator approval.",
      403,
      "ADVOCATE_APPROVAL_REQUIRED"
    );
  }
  return user;
}

/**
 * Requires that the current user is the owning approved advocate for the specified case.
 */
export async function requireCaseOwnership(caseId: string) {
  const advocate = await requireApprovedAdvocate();
  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
  });

  if (!caseRecord) {
    throw new AppError("Case not found.", 404, "CASE_NOT_FOUND");
  }

  if (caseRecord.advocateId !== advocate.id) {
    throw new AppError(
      "You are not authorized to manage this case.",
      403,
      "FORBIDDEN"
    );
  }

  return { user: advocate, caseRecord };
}

/**
 * Requires either owning approved advocate OR explicitly assigned client access to a case.
 * Administrators are intentionally NOT granted automatic access to confidential case workspaces.
 */
export async function requireCaseAccess(caseId: string) {
  const user = await requireActiveAccount();

  if (user.role === "ADVOCATE") {
    if (!user.advocateProfile || user.advocateProfile.approvalStatus !== "APPROVED") {
      throw new AppError(
        "Advocate approval is required.",
        403,
        "ADVOCATE_APPROVAL_REQUIRED"
      );
    }

    const caseRecord = await prisma.case.findUnique({
      where: { id: caseId },
    });

    if (!caseRecord) {
      throw new AppError("Case not found.", 404, "CASE_NOT_FOUND");
    }

    if (caseRecord.advocateId !== user.id) {
      throw new AppError("Access to this case is denied.", 403, "FORBIDDEN");
    }

    return { user, caseRecord, accessMode: "OWNER" as const };
  }

  if (user.role === "CLIENT") {
    const assignment = await prisma.caseClient.findUnique({
      where: {
        caseId_clientUserId: {
          caseId,
          clientUserId: user.id,
        },
      },
      include: { case: true },
    });

    if (!assignment) {
      throw new AppError(
        "You are not assigned to this case.",
        403,
        "FORBIDDEN"
      );
    }

    return {
      user,
      caseRecord: assignment.case,
      accessMode: "CLIENT" as const,
    };
  }

  throw new AppError(
    "Administrators cannot access confidential case records.",
    403,
    "FORBIDDEN"
  );
}

/**
 * Requires either owning approved advocate OR an active DocumentShare for a client.
 */
export async function requireDocumentAccess(documentId: string) {
  const user = await requireActiveAccount();

  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      deletedAt: null,
    },
    include: {
      case: true,
    },
  });

  if (!document) {
    throw new AppError("Document not found.", 404, "DOCUMENT_NOT_FOUND");
  }

  if (user.role === "ADVOCATE") {
    if (
      !user.advocateProfile ||
      user.advocateProfile.approvalStatus !== "APPROVED" ||
      document.case.advocateId !== user.id
    ) {
      throw new AppError("Access to this document is denied.", 403, "FORBIDDEN");
    }
    return { user, document, share: null, accessMode: "OWNER" as const };
  }

  if (user.role === "CLIENT") {
    const assignment = await prisma.caseClient.findUnique({
      where: {
        caseId_clientUserId: {
          caseId: document.caseId,
          clientUserId: user.id,
        },
      },
    });
    if (!assignment) {
      throw new AppError("Access to this document is denied.", 403, "FORBIDDEN");
    }

    const share = await prisma.documentShare.findFirst({
      where: {
        documentId: document.id,
        clientUserId: user.id,
        revokedAt: null,
      },
    });

    if (!share) {
      throw new AppError(
        "This document has not been shared with you.",
        403,
        "FORBIDDEN"
      );
    }

    return { user, document, share, accessMode: "CLIENT" as const };
  }

  throw new AppError(
    "Administrators cannot access confidential legal documents.",
    403,
    "FORBIDDEN"
  );
}

/**
 * Verifies that an approved advocate owns a document and is permitted to share it with a client assigned to the same case.
 */
export async function requireDocumentSharePermission(
  documentId: string,
  targetClientUserId: string
) {
  const advocate = await requireApprovedAdvocate();

  const document = await prisma.document.findFirst({
    where: { id: documentId, deletedAt: null },
    include: { case: true },
  });

  if (!document) {
    throw new AppError("Document not found.", 404, "DOCUMENT_NOT_FOUND");
  }

  if (document.case.advocateId !== advocate.id) {
    throw new AppError(
      "Only the owning advocate can share this document.",
      403,
      "FORBIDDEN"
    );
  }

  const caseClient = await prisma.caseClient.findUnique({
    where: {
      caseId_clientUserId: {
        caseId: document.caseId,
        clientUserId: targetClientUserId,
      },
    },
    include: { client: true },
  });

  if (!caseClient || caseClient.client.role !== "CLIENT") {
    throw new AppError(
      "Documents can only be shared with clients explicitly assigned to this case.",
      400,
      "CLIENT_NOT_ASSIGNED"
    );
  }

  return { advocate, document, clientUser: caseClient.client };
}
