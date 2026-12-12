"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Legal360 App Error]", error.message);
  }, [error]);

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-[18px] border border-line bg-card p-8 shadow-window text-center space-y-5">
        <div className="h-12 w-12 rounded-[12px] bg-coral-tint text-coral-ink flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-extrabold text-ink">
            Something went wrong
          </h1>
          <p className="text-sm text-ink-soft">
            An unexpected error interrupted this view. No confidential records
            were modified.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <Button type="button" variant="ink" onClick={reset}>
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
