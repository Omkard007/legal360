import { redirect } from "next/navigation";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { getAuthSessionState } from "@/lib/auth/guards";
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
  const state = await getAuthSessionState();

  if (state.status === "UNAUTHENTICATED") {
    redirect("/sign-in");
  }

  if (state.status === "CONFIG_ERROR") {
    return (
      <div className="w-full max-w-lg rounded-[18px] border border-line bg-card p-6 sm:p-8 shadow-window space-y-5">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-2 text-coral-ink font-bold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span>Database Setup Required</span>
          </div>
          <AccountSwitcher clerkEnabled={isClerkPublishableKeyConfigured()} />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-extrabold text-ink">
            Signed in, but user database is unavailable
          </h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            {state.message}
          </p>
        </div>
        <div className="flex items-center justify-between pt-2">
          <Link
            href="/"
            className="text-sm font-semibold text-ink-soft hover:text-ink underline underline-offset-4"
          >
            Back to Home
          </Link>
          <Link
            href="/onboarding"
            className="px-4 py-2 rounded-[10px] bg-ink text-paper text-sm font-bold hover:bg-ink-deep"
          >
            Retry Connection
          </Link>
        </div>
      </div>
    );
  }

  const user = state.user;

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
