"use client";

import { AlertTriangle, ShieldAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function AiDisclaimerBanner({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div className="rounded-[12px] border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
      <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        <p className="font-semibold">
          AI-Assisted Legal Review Notice
        </p>
        <p className="text-amber-900 leading-relaxed">
          {compact
            ? "AI-generated summaries and extracted facts assist legal review and are not a substitute for independent legal advice. Advocate verification is required before publishing."
            : "Legal360 uses an external AI service (Google Gemini) to assist advocates with document summarization and structured extraction. AI-generated outputs are unverified suggestions, may contain omissions, and must never be relied upon as professional legal advice without thorough advocate verification against the source document."}
        </p>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  loading = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            {destructive && (
              <span className="p-2 rounded-lg bg-coral-tint text-coral-ink">
                <AlertTriangle className="h-4 w-4" />
              </span>
            )}
            <DialogTitle>{title}</DialogTitle>
          </div>
          <DialogDescription className="pt-1">{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "ink"}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
