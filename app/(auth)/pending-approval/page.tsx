import { redirect } from "next/navigation";
import Link from "next/link";
import { Clock, XCircle } from "lucide-react";
import { getSessionUserOrNull } from "@/lib/auth/guards";
import { resolvePortalPath } from "@/lib/auth/redirects";
import { AccountSwitcher } from "@/components/auth/account-switcher";
import { isClerkPublishableKeyConfigured } from "@/lib/utils/env";

export const dynamic = "force-dynamic";

export default async function PendingApprovalPage() {
  const user = await getSessionUserOrNull();
  if (!user) {
    redirect("/sign-in");
  }

  const target = resolvePortalPath(user);
  if (target !== "/pending-approval") {
    redirect(target);
  }

  const isRejected = user.advocateProfile?.approvalStatus === "REJECTED";

  return (
    <div className="w-full max-w-lg rounded-[18px] border border-line bg-card p-6 sm:p-8 shadow-window space-y-6">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-coral-ink">
          Advocate Verification
        </span>
        <AccountSwitcher
          clerkEnabled={isClerkPublishableKeyConfigured()}
          expectedClerkUserId={user.clerkId}
          fallbackName={user.fullName}
        />
      </div>

      <div className="space-y-3">
        <div
          className={`h-12 w-12 rounded-[12px] flex items-center justify-center ${
            isRejected
              ? "bg-red-50 text-coral-ink border border-red-200"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          {isRejected ? (
            <XCircle className="w-6 h-6" />
          ) : (
            <Clock className="w-6 h-6" />
          )}
        </div>

        <h2 className="text-2xl font-extrabold text-ink tracking-tight">
          {isRejected
            ? "Advocate Application Not Approved"
            : "Advocate Account Pending Approval"}
        </h2>

        <p className="text-sm text-ink-soft leading-relaxed">
          {isRejected
            ? user.advocateProfile?.rejectionReason ||
              "Your advocate verification request was not approved by an administrator."
            : "Your advocate profile and Bar Council registration are currently under administrator review. Operational case, document, and AI tools remain restricted until approval."}
        </p>
      </div>

      {user.advocateProfile && (
        <div className="rounded-[12px] border border-line bg-paper p-4 space-y-2 text-xs sm:text-sm">
          <div className="flex justify-between">
            <span className="text-ink-muted">Name</span>
            <span className="font-semibold text-ink">{user.fullName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">Bar Council ID</span>
            <span className="font-mono font-semibold text-ink">
              {user.advocateProfile.barCouncilNumber}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">Practice Area</span>
            <span className="font-semibold text-ink">
              {user.advocateProfile.practiceArea}
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <Link
          href="/"
          className="text-sm font-semibold text-ink-soft hover:text-ink underline underline-offset-4"
        >
          Back to Home
        </Link>
        <Link
          href="/pending-approval"
          className="px-4 py-2 rounded-[10px] bg-ink text-paper text-sm font-bold hover:bg-ink-deep"
        >
          Refresh Status
        </Link>
      </div>
    </div>
  );
}
