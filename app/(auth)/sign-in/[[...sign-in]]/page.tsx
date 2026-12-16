import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { getAuthSessionState } from "@/lib/auth/guards";
import { resolvePortalPath } from "@/lib/auth/redirects";
import { isClerkConfigured } from "@/lib/utils/env";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  if (!isClerkConfigured()) {
    return (
      <div className="w-full max-w-md rounded-[18px] border border-line bg-card p-6 sm:p-8 shadow-window space-y-4">
        <h2 className="text-xl font-extrabold text-ink">
          Clerk Authentication Not Configured
        </h2>
        <p className="text-sm text-ink-soft leading-relaxed">
          Configure{" "}
          <code className="font-mono text-xs bg-paper px-1.5 py-0.5 rounded">
            NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
          </code>{" "}
          and{" "}
          <code className="font-mono text-xs bg-paper px-1.5 py-0.5 rounded">
            CLERK_SECRET_KEY
          </code>{" "}
          in your environment to enable sign-in, Google OAuth, and multi-session
          switching.
        </p>
        <Link
          href="/"
          className="inline-flex px-4 py-2 rounded-[10px] bg-ink text-paper text-sm font-bold"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const state = await getAuthSessionState();
  if (state.status === "AUTHENTICATED") {
    redirect(resolvePortalPath(state.user));
  }
  if (state.status === "CONFIG_ERROR") {
    redirect("/onboarding");
  }

  return (
    <Suspense fallback={null}>
      <SignIn
        path="/sign-in"
        routing="path"
        signUpUrl="/sign-up"
        forceRedirectUrl="/onboarding"
      />
    </Suspense>
  );
}
