import type { AuthContextUser } from "@/types";

/**
 * Computes the canonical portal path for an authenticated user based on
 * account status, onboarding status, database role, and advocate approval status.
 */
export function resolvePortalPath(user: AuthContextUser): string {
  if (user.accountStatus === "SUSPENDED" || user.accountStatus === "DEACTIVATED") {
    return "/account-suspended";
  }

  if (!user.onboardingCompleted && user.role !== "ADMIN") {
    return "/onboarding";
  }

  if (user.role === "ADMIN") {
    return "/admin/dashboard";
  }

  if (user.role === "ADVOCATE") {
    if (!user.advocateProfile || user.advocateProfile.approvalStatus !== "APPROVED") {
      return "/pending-approval";
    }
    return "/advocate/dashboard";
  }

  return "/client/dashboard";
}
