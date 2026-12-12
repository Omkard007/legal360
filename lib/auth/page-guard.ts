import "server-only";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { getSessionUserOrNull } from "@/lib/auth/guards";
import { resolvePortalPath } from "@/lib/auth/redirects";
import type { AuthContextUser } from "@/types";

/**
 * Server Component guard for portal pages.
 * Redirects unauthenticated, suspended, un-onboarded, unapproved, or wrong-role users.
 */
export async function requirePortalPageUser(
  requiredRole: Role
): Promise<AuthContextUser> {
  const user = await getSessionUserOrNull();

  if (!user) {
    redirect("/sign-in");
  }

  if (user.accountStatus === "SUSPENDED" || user.accountStatus === "DEACTIVATED") {
    redirect("/account-suspended");
  }

  if (!user.onboardingCompleted && user.role !== "ADMIN") {
    redirect("/onboarding");
  }

  if (user.role !== requiredRole) {
    redirect("/unauthorized");
  }

  if (
    requiredRole === "ADVOCATE" &&
    (!user.advocateProfile || user.advocateProfile.approvalStatus !== "APPROVED")
  ) {
    redirect("/pending-approval");
  }

  return user;
}

/**
 * Redirects an already-authenticated user away from auth/onboarding entry pages if appropriate.
 */
export async function getAuthenticatedRedirectTarget(): Promise<string | null> {
  const user = await getSessionUserOrNull();
  if (!user) return null;
  return resolvePortalPath(user);
}
