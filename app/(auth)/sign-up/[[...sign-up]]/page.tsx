import { redirect } from "next/navigation";
import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { getAuthenticatedRedirectTarget } from "@/lib/auth/page-guard";
import { isClerkConfigured } from "@/lib/utils/env";

export const dynamic = "force-dynamic";

export default async function SignUpPage() {
  const redirectTarget = await getAuthenticatedRedirectTarget();
  if (redirectTarget) {
    redirect(redirectTarget);
  }

  if (!isClerkConfigured()) {
    return (
      <div className="w-full max-w-md rounded-[18px] border border-line bg-card p-6 sm:p-8 shadow-window space-y-4">
        <h2 className="text-xl font-extrabold text-ink">
          Clerk Registration Not Configured
        </h2>
        <p className="text-sm text-ink-soft leading-relaxed">
          Add your Clerk publishable and secret keys to your environment
          configuration before testing user registration.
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

  return (
    <SignUp
      path="/sign-up"
      routing="path"
      signInUrl="/sign-in"
      forceRedirectUrl="/onboarding"
    />
  );
}
