import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/utils/api-response";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/utils/env";
import type { AuthContextUser } from "@/types";

const USER_INCLUDE = {
  advocateProfile: {
    select: {
      id: true,
      barCouncilNumber: true,
      practiceArea: true,
      experience: true,
      contactInformation: true,
      officeAddress: true,
      approvalStatus: true,
      rejectionReason: true,
    },
  },
  clientProfile: {
    select: {
      id: true,
      contactInformation: true,
      address: true,
    },
  },
} as const;

export type AuthSessionState =
  | { status: "UNAUTHENTICATED" }
  | {
      status: "CONFIG_ERROR";
      reason: "AUTH_NOT_CONFIGURED" | "DATABASE_NOT_CONFIGURED" | "DATABASE_ERROR";
      message: string;
    }
  | { status: "AUTHENTICATED"; user: AuthContextUser };

/**
 * Resolves Clerk authentication and MySQL user state explicitly, distinguishing
 * unauthenticated visitors from database configuration/migration issues so auth
 * pages never enter a /sign-in <-> /onboarding redirect loop.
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
      include: USER_INCLUDE,
    });

    if (existing) {
      return { status: "AUTHENTICATED", user: existing };
    }

    // Fallback provisioning if Clerk webhook hasn't arrived yet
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
        reason: "DATABASE_ERROR",
        message: "Your Clerk account does not have a verified primary email address.",
      };
    }

    const normalizedEmail = primaryEmail.toLowerCase();
    const fullName =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
      normalizedEmail.split("@")[0] ||
      "Legal360 User";

    // Idempotent creation: never overwrite existing role or approval status
    const createdOrFound = await prisma.user.upsert({
      where: { clerkId: clerkUserId },
      update: {},
      create: {
        clerkId: clerkUserId,
        email: normalizedEmail,
        fullName,
        imageUrl: clerkUser.imageUrl ?? null,
        role: "CLIENT",
        accountStatus: "ACTIVE",
        onboardingCompleted: false,
      },
      include: USER_INCLUDE,
    });

    return { status: "AUTHENTICATED", user: createdOrFound };
  } catch (err) {
    console.error(
      "[Legal360 Auth/DB Sync Error]",
      err instanceof Error ? err.message : "Unknown database error"
    );
    return {
      status: "CONFIG_ERROR",
      reason: "DATABASE_ERROR",
      message:
        "Signed in with Clerk, but could not query the MySQL database. Verify DATABASE_URL is reachable and Prisma migrations (npx prisma migrate deploy) have been applied.",
    };
  }
}

/**
 * Resolves the authenticated Clerk user against MySQL.
 * Returns null if unauthenticated or if DB/Clerk is unavailable.
 */
export async function getSessionUserOrNull(): Promise<AuthContextUser | null> {
  const state = await getAuthSessionState();
  return state.status === "AUTHENTICATED" ? state.user : null;
}

/**
 * Requires an authenticated Clerk session and resolved MySQL user record.
 */
export async function requireAuth(): Promise<AuthContextUser> {
  if (!isClerkConfigured()) {
    throw new AppError(
      "Authentication service is not configured.",
      503,
      "AUTH_NOT_CONFIGURED"
    );
  }
  if (!isDatabaseConfigured()) {
    throw new AppError(
      "Database connection is not configured.",
      503,
      "DATABASE_NOT_CONFIGURED"
    );
  }

  const user = await getSessionUserOrNull();
  if (!user) {
    throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
  }
  return user;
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
