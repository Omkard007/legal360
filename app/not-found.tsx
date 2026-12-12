import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { Legal360Logo } from "@/components/shared/logo";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-paper paper-grain flex flex-col items-center justify-center px-4 text-center">
      <div className="max-w-md w-full rounded-[18px] border border-line bg-card p-8 shadow-window space-y-5">
        <div className="flex justify-center">
          <Legal360Logo href="/" />
        </div>
        <div className="h-12 w-12 rounded-[12px] border border-line bg-paper flex items-center justify-center mx-auto text-coral-ink">
          <FileQuestion className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-coral-ink">
            404 — Not Found
          </p>
          <h1 className="text-2xl font-extrabold text-ink">
            Page could not be found
          </h1>
          <p className="text-sm text-ink-soft">
            The requested case record, document, or page does not exist or has
            been moved.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[10px] bg-ink text-paper text-sm font-bold hover:bg-ink-deep transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Home</span>
        </Link>
      </div>
    </div>
  );
}
