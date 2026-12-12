import Link from "next/link";
import { ShieldCheck, Lock, Scale } from "lucide-react";
import { Legal360Logo } from "@/components/shared/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-paper paper-grain grid grid-cols-1 lg:grid-cols-12">
      {/* Left Branded Editorial Panel */}
      <aside className="hidden lg:flex lg:col-span-5 bg-ink text-paper p-10 xl:p-14 flex-col justify-between border-r border-line-dark">
        <div className="space-y-8">
          <Legal360Logo href="/" light size="lg" />
          <div className="space-y-4 pt-6">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral">
              Legal360 Workspace
            </p>
            <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-[1.1]">
              Centralized legal case management &amp; verified document
              intelligence.
            </h1>
            <p className="text-sm text-paper/75 leading-relaxed max-w-md">
              Sign in with Clerk multi-session support to switch securely
              between verified advocate, client, or administrator portals.
            </p>
          </div>
        </div>

        <div className="space-y-4 border-t border-line-dark pt-6 text-xs text-paper/80">
          <div className="flex items-start gap-3">
            <Scale className="w-4 h-4 text-coral shrink-0 mt-0.5" />
            <span>
              Advocate accounts require administrator verification of Bar
              Council credentials before workspace access.
            </span>
          </div>
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-coral shrink-0 mt-0.5" />
            <span>
              Private storage and AES-256-GCM field encryption protect
              confidential notes and raw extractions.
            </span>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-coral shrink-0 mt-0.5" />
            <span>
              AI-generated outputs assist legal review and never replace
              independent professional legal advice.
            </span>
          </div>
          <div className="pt-2">
            <Link
              href="/"
              className="text-paper/70 hover:text-coral transition-colors underline underline-offset-4"
            >
              Return to Legal360 home
            </Link>
          </div>
        </div>
      </aside>

      {/* Right Interactive Auth Container */}
      <main className="lg:col-span-7 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-xl mb-6 lg:hidden flex items-center justify-between">
          <Legal360Logo href="/" />
          <Link
            href="/"
            className="text-xs font-bold uppercase tracking-wider text-ink-soft hover:text-coral-ink"
          >
            Home
          </Link>
        </div>
        <div className="w-full max-w-xl flex flex-col items-center">
          {children}
        </div>
      </main>
    </div>
  );
}
