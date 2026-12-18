import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { AuthContextUser } from "@/types";

export const AUTH_USER_INCLUDE = {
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

export type SyncClerkUserResult =
  | { status: "SYNCED"; user: AuthContextUser }
  | { status: "IDENTITY_CONFLICT"; message: string };

function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === code
  );
}

/**
 * Shared, idempotent Clerk <-> MySQL user identity synchronization.
 * - Uses clerkId as the authoritative external identity.
 * - Never transfers an existing database account to a different clerkId based on email.
 * - Preserves existing roles, accountStatus, onboardingCompleted, profiles, and case associations.
 * - Handles concurrent webhook + auth-fallback creation (P2002) safely by re-querying clerkId.
 */
export async function syncClerkUserIdentity(params: {
  clerkId: string;
  email: string;
  fullName: string;
  imageUrl?: string | null;
  updateIdentityOnMatch?: boolean;
}): Promise<SyncClerkUserResult> {
  const normalizedEmail = params.email.trim().toLowerCase();

  const existingByClerk = await prisma.user.findUnique({
    where: { clerkId: params.clerkId },
    include: AUTH_USER_INCLUDE,
  });

  if (existingByClerk) {
    if (!params.updateIdentityOnMatch) {
      return { status: "SYNCED", user: existingByClerk };
    }

    const emailChanged = existingByClerk.email !== normalizedEmail;
    if (emailChanged) {
      const emailOwner = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true, clerkId: true },
      });
      if (emailOwner && emailOwner.clerkId !== params.clerkId) {
        return {
          status: "IDENTITY_CONFLICT",
          message:
            "This email address is already linked to a different Clerk account. Contact an administrator for account reconciliation.",
        };
      }
    }

    const nextImageUrl =
      params.imageUrl !== undefined
        ? params.imageUrl
        : existingByClerk.imageUrl;
    const nextFullName = existingByClerk.onboardingCompleted
      ? existingByClerk.fullName
      : params.fullName;

    if (
      !emailChanged &&
      nextImageUrl === existingByClerk.imageUrl &&
      nextFullName === existingByClerk.fullName
    ) {
      return { status: "SYNCED", user: existingByClerk };
    }

    try {
      const updated = await prisma.user.update({
        where: { id: existingByClerk.id },
        data: {
          email: normalizedEmail,
          fullName: nextFullName,
          imageUrl: nextImageUrl,
        },
        include: AUTH_USER_INCLUDE,
      });
      return { status: "SYNCED", user: updated };
    } catch (err) {
      if (isPrismaErrorCode(err, "P2002")) {
        return {
          status: "IDENTITY_CONFLICT",
          message:
            "This email address is already linked to a different Clerk account. Contact an administrator for account reconciliation.",
        };
      }
      throw err;
    }
  }

  // Not found by clerkId: check if email already belongs to another Clerk identity
  const existingByEmail = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, clerkId: true },
  });

  if (existingByEmail && existingByEmail.clerkId !== params.clerkId) {
    return {
      status: "IDENTITY_CONFLICT",
      message:
        "An account with this email address already exists under a different Clerk identity. Automatic ownership transfer is blocked; contact an administrator for reconciliation.",
    };
  }

  // Create new non-privileged user; handle concurrent creation race via P2002 re-query
  try {
    const created = await prisma.user.create({
      data: {
        clerkId: params.clerkId,
        email: normalizedEmail,
        fullName: params.fullName,
        imageUrl: params.imageUrl ?? null,
        role: "CLIENT",
        accountStatus: "ACTIVE",
        onboardingCompleted: false,
      },
      include: AUTH_USER_INCLUDE,
    });
    return { status: "SYNCED", user: created };
  } catch (err) {
    if (isPrismaErrorCode(err, "P2002")) {
      // Re-query by clerkId in case webhook and auth fallback raced concurrently
      const concurrentSameClerk = await prisma.user.findUnique({
        where: { clerkId: params.clerkId },
        include: AUTH_USER_INCLUDE,
      });
      if (concurrentSameClerk) {
        return { status: "SYNCED", user: concurrentSameClerk };
      }

      return {
        status: "IDENTITY_CONFLICT",
        message:
          "An account with this email address already exists under a different Clerk identity. Contact an administrator for account reconciliation.",
      };
    }
    throw err;
  }
}
