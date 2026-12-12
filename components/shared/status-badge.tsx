import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  CASE_PRIORITY_LABELS,
  CASE_STATUS_LABELS,
  PROCESSING_STATUS_LABELS,
  type AccountStatus,
  type ApprovalStatus,
  type CasePriority,
  type CaseStatus,
  type DocumentProcessingStatus,
  type HearingStatus,
  type VerificationStatus,
} from "@/types";

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const variantMap: Record<CaseStatus, BadgeProps["variant"]> = {
    DRAFT: "default",
    ACTIVE: "success",
    PENDING: "warning",
    ON_HOLD: "info",
    CLOSED: "ink",
    ARCHIVED: "default",
  };
  return <Badge variant={variantMap[status]}>{CASE_STATUS_LABELS[status]}</Badge>;
}

export function CasePriorityBadge({ priority }: { priority: CasePriority }) {
  const variantMap: Record<CasePriority, BadgeProps["variant"]> = {
    LOW: "default",
    MEDIUM: "info",
    HIGH: "warning",
    URGENT: "danger",
  };
  return (
    <Badge variant={variantMap[priority]}>
      {CASE_PRIORITY_LABELS[priority]}
    </Badge>
  );
}

export function ProcessingStatusBadge({
  status,
}: {
  status: DocumentProcessingStatus;
}) {
  const variantMap: Record<DocumentProcessingStatus, BadgeProps["variant"]> = {
    UPLOADED: "default",
    EXTRACTING: "info",
    EXTRACTED: "info",
    ANALYZING: "warning",
    REVIEW_REQUIRED: "coral",
    COMPLETED: "success",
    FAILED: "danger",
  };
  return (
    <Badge variant={variantMap[status]}>
      {PROCESSING_STATUS_LABELS[status]}
    </Badge>
  );
}

export function VerificationStatusBadge({
  status,
}: {
  status: VerificationStatus;
}) {
  if (status === "APPROVED") {
    return <Badge variant="success">Advocate Verified</Badge>;
  }
  if (status === "REJECTED") {
    return <Badge variant="danger">Revision Needed</Badge>;
  }
  return <Badge variant="warning">Unverified AI Output</Badge>;
}

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  if (status === "APPROVED") return <Badge variant="success">Approved</Badge>;
  if (status === "REJECTED") return <Badge variant="danger">Rejected</Badge>;
  return <Badge variant="warning">Pending Review</Badge>;
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  if (status === "ACTIVE") return <Badge variant="success">Active</Badge>;
  if (status === "SUSPENDED") return <Badge variant="danger">Suspended</Badge>;
  return <Badge variant="default">Deactivated</Badge>;
}

export function HearingStatusBadge({ status }: { status: HearingStatus }) {
  if (status === "COMPLETED") return <Badge variant="success">Completed</Badge>;
  if (status === "ADJOURNED") return <Badge variant="warning">Adjourned</Badge>;
  if (status === "CANCELLED") return <Badge variant="danger">Cancelled</Badge>;
  return <Badge variant="coral">Scheduled</Badge>;
}
