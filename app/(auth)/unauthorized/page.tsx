import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="w-full max-w-md rounded-[18px] border border-line bg-card p-6 sm:p-8 shadow-window text-center space-y-5">
      <div className="h-12 w-12 rounded-[12px] bg-coral-tint text-coral-ink flex items-center justify-center mx-auto">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-mono font-bold uppercase tracking-widest text-coral-ink">
          403 — Access Denied
        </p>
        <h2 className="text-2xl font-extrabold text-ink">
          Unauthorized Workspace Access
        </h2>
        <p className="text-sm text-ink-soft leading-relaxed">
          Your current account role does not have permission to view this
          portal or resource.
        </p>
      </div>
      <div className="flex items-center justify-center gap-3 pt-2">
        <Link
          href="/onboarding"
          className="px-4 py-2.5 rounded-[10px] bg-ink text-paper text-sm font-bold hover:bg-ink-deep"
        >
          Go to My Portal
        </Link>
        <Link
          href="/"
          className="px-4 py-2.5 rounded-[10px] border border-line text-ink text-sm font-semibold hover:bg-paper"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
