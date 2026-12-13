"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, UserCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApprovalStatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/page-header";
import { formatDateIST } from "@/lib/utils/date";
import type { ApprovalStatus } from "@/types";

interface AdvocateRow {
  id: string;
  fullName: string;
  email: string;
  createdAt: string | Date;
  advocateProfile: {
    barCouncilNumber: string;
    practiceArea: string;
    experience: number;
    contactInformation: string;
    officeAddress: string | null;
    approvalStatus: ApprovalStatus;
    rejectionReason: string | null;
  } | null;
}

export function AdvocateApprovalsTable({
  advocates,
}: {
  advocates: AdvocateRow[];
}) {
  const router = useRouter();
  const [rejectTarget, setRejectTarget] = useState<AdvocateRow | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  async function submitDecision(
    userId: string,
    decision: "APPROVED" | "REJECTED",
    reason?: string
  ) {
    setSubmittingId(userId);
    try {
      const res = await fetch("/api/admin/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          decision,
          ...(reason ? { rejectionReason: reason } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Action failed.");

      toast.success(
        decision === "APPROVED"
          ? "Advocate account approved."
          : "Advocate application rejected."
      );
      setRejectTarget(null);
      setRejectionReason("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to process approval.");
    } finally {
      setSubmittingId(null);
    }
  }

  if (advocates.length === 0) {
    return (
      <EmptyState
        icon={UserCheck}
        title="No advocate applications found"
        description="Pending and reviewed advocate registrations will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {advocates.map((adv) => {
        const profile = adv.advocateProfile;
        if (!profile) return null;
        const isPending = profile.approvalStatus === "PENDING";
        return (
          <Card key={adv.id}>
            <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-base text-ink">{adv.fullName}</p>
                  <ApprovalStatusBadge status={profile.approvalStatus} />
                </div>
                <p className="text-xs text-ink-soft">
                  {adv.email} · {profile.contactInformation}
                </p>
                <p className="text-xs font-mono text-ink">
                  Bar ID: {profile.barCouncilNumber} · {profile.practiceArea} (
                  {profile.experience} yrs) · Registered{" "}
                  {formatDateIST(adv.createdAt)}
                </p>
                {profile.officeAddress && (
                  <p className="text-xs text-ink-muted">
                    Office: {profile.officeAddress}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {profile.approvalStatus !== "APPROVED" && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={submittingId === adv.id}
                    onClick={() => submitDecision(adv.id, "APPROVED")}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve</span>
                  </Button>
                )}
                {isPending && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={submittingId === adv.id}
                    onClick={() => setRejectTarget(adv)}
                  >
                    <XCircle className="w-4 h-4 text-coral-ink" />
                    <span>Reject</span>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Advocate Verification</DialogTitle>
            <DialogDescription>
              Provide a clear reason for rejecting{" "}
              {rejectTarget?.fullName ?? "this applicant"}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (rejectTarget) {
                submitDecision(rejectTarget.id, "REJECTED", rejectionReason);
              }
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="rej-reason">Rejection Reason</Label>
              <Input
                id="rej-reason"
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Bar Council number could not be verified"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive">
                Confirm Rejection
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
