import type {
  AccountStatus,
  ApprovalStatus,
  CasePriority,
  CaseStatus,
  CaseType,
  DocumentCategory,
  DocumentProcessingStatus,
  HearingStatus,
  NotificationType,
  ReminderType,
  Role,
  TimelineEventCategory,
  TimelineSourceType,
  VerificationStatus,
} from "@prisma/client";

export type {
  AccountStatus,
  ApprovalStatus,
  CasePriority,
  CaseStatus,
  CaseType,
  DocumentCategory,
  DocumentProcessingStatus,
  HearingStatus,
  NotificationType,
  ReminderType,
  Role,
  TimelineEventCategory,
  TimelineSourceType,
  VerificationStatus,
};

export interface AuthContextUser {
  id: string;
  clerkId: string;
  email: string;
  fullName: string;
  imageUrl: string | null;
  role: Role;
  accountStatus: AccountStatus;
  onboardingCompleted: boolean;
  advocateProfile: {
    id: string;
    barCouncilNumber: string;
    practiceArea: string;
    experience: number;
    contactInformation: string;
    officeAddress: string | null;
    approvalStatus: ApprovalStatus;
    rejectionReason: string | null;
  } | null;
  clientProfile: {
    id: string;
    contactInformation: string;
    address: string | null;
  } | null;
}

export const CASE_TYPE_LABELS: Record<CaseType, string> = {
  CIVIL: "Civil",
  CRIMINAL: "Criminal",
  FAMILY: "Family",
  PROPERTY: "Property",
  CORPORATE: "Corporate",
  CONSUMER: "Consumer",
  LABOUR: "Labour",
  OTHER: "Other",
};

export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  PENDING: "Pending",
  ON_HOLD: "On Hold",
  CLOSED: "Closed",
  ARCHIVED: "Archived",
};

export const CASE_PRIORITY_LABELS: Record<CasePriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  COURT_ORDER: "Court Order",
  JUDGMENT: "Judgment",
  PETITION: "Petition",
  FIR: "FIR",
  AFFIDAVIT: "Affidavit",
  AGREEMENT: "Agreement",
  LEGAL_NOTICE: "Legal Notice",
  EVIDENCE: "Evidence",
  BAIL_APPLICATION: "Bail Application",
  OTHER: "Other",
};

export const PROCESSING_STATUS_LABELS: Record<DocumentProcessingStatus, string> = {
  UPLOADED: "Uploaded",
  EXTRACTING: "Extracting Text",
  EXTRACTED: "Text Extracted",
  ANALYZING: "Analyzing with AI",
  REVIEW_REQUIRED: "Review Required",
  COMPLETED: "Verified & Complete",
  FAILED: "Processing Failed",
};
