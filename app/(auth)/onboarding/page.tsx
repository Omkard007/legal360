import { redirect } from "next/navigation";
import { getSessionUserOrNull } from "@/lib/auth/guards";
import { resolvePortalPath } from "@/lib/auth/redirects";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { AccountSwitcher } from "@/components/auth/account-switcher";
import { isClerkPublishableKeyConfigured } from "@/lib/utils/env";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const user = await getSessionUserOrNull();
  if (!user) {
    redirect("/sign-in");
  }

  if (user.accountStatus !== "ACTIVE") {
    redirect("/account-suspended");
  }

  if (user.onboardingCompleted || user.role === "ADMIN") {
    redirect(resolvePortalPath(user));
  }

  const params = await searchParams;

  return (
    <div className="w-full max-w-xl rounded-[18px] border border-line bg-card p-6 sm:p-8 shadow-window space-y-6">
      <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-coral-ink">
            Account Onboarding
          </p>
          <h2 className="text-2xl font-extrabold text-ink tracking-tight">
            Complete your Legal360 profile
          </h2>
          <p className="text-sm text-ink-soft">
            Choose your account type to configure your workspace permissions.
          </p>
        </div>
        <AccountSwitcher
          clerkEnabled={isClerkPublishableKeyConfigured()}
          expectedClerkUserId={user.clerkId}
          fallbackName={user.fullName}
        />
      </div>

      <OnboardingForm
        defaultName={user.fullName}
        email={user.email}
        initialInviteToken={params.invite}
      />
    </div>
  );
}
