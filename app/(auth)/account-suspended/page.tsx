import Link from "next/link";
import { Ban } from "lucide-react";
import { AccountSwitcher } from "@/components/auth/account-switcher";
import { isClerkPublishableKeyConfigured } from "@/lib/utils/env";

export default function AccountSuspendedPage() {
  return (
    <div className="w-full max-w-md rounded-[18px] border border-line bg-card p-6 sm:p-8 shadow-window text-center space-y-5">
      <div className="flex justify-end">
        <AccountSwitcher clerkEnabled={isClerkPublishableKeyConfigured()} />
      </div>
      <div className="h-12 w-12 rounded-[12px] bg-red-50 border border-red-200 text-coral-ink flex items-center justify-center mx-auto">
        <Ban className="w-6 h-6" />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-mono font-bold uppercase tracking-widest text-coral-ink">
          Account Restricted
        </p>
        <h2 className="text-2xl font-extrabold text-ink">
          Account Suspended or Deactivated
        </h2>
        <p className="text-sm text-ink-soft leading-relaxed">
          This account is currently suspended or deactivated and cannot access
          Legal360 resources. Please switch accounts or contact an administrator.
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex px-5 py-2.5 rounded-[10px] bg-ink text-paper text-sm font-bold hover:bg-ink-deep"
      >
        Return to Home
      </Link>
    </div>
  );
}
