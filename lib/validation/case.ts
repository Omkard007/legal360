import { z } from "zod";

export const caseTypeValues = [
  "CIVIL",
  "CRIMINAL",
  "FAMILY",
  "PROPERTY",
  "CORPORATE",
  "CONSUMER",
  "LABOUR",
  "OTHER",
] as const;

export const caseStatusValues = [
  "DRAFT",
  "ACTIVE",
  "PENDING",
  "ON_HOLD",
  "CLOSED",
  "ARCHIVED",
] as const;

export const casePriorityValues = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

export const caseCreateSchema = z.object({
  officialCaseNumber: z.string().trim().max(100).optional().or(z.literal("")),
  title: z.string().trim().min(3, "Case title is required").max(220),
  caseType: z.enum(caseTypeValues),
  description: z.string().trim().min(10, "Provide a concise case description").max(5000),
  courtName: z.string().trim().min(2, "Court name is required").max(200),
  jurisdiction: z.string().trim().max(150).optional().or(z.literal("")),
  filingDate: z.string().trim().optional().or(z.literal("")),
  status: z.enum(caseStatusValues).default("ACTIVE"),
  priority: z.enum(casePriorityValues).default("MEDIUM"),
  opposingParty: z.string().trim().max(200).optional().or(z.literal("")),
  privateNotes: z.string().trim().max(10000).optional().or(z.literal("")),
});

export const caseUpdateSchema = caseCreateSchema.partial();

export const assignClientSchema = z.object({
  clientUserId: z.string().cuid("Valid client user ID is required"),
});

export const clientContactSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email address is required").max(180),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const invitationCreateSchema = z.object({
  email: z.string().trim().email("Valid email address is required").max(180),
  clientContactId: z.string().cuid().optional(),
  caseId: z.string().cuid().optional(),
  expiresInDays: z.coerce.number().int().min(1).max(30).default(7),
});

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16, "Invalid invitation token").max(256),
});

export type CaseCreateInput = z.infer<typeof caseCreateSchema>;
export type CaseUpdateInput = z.infer<typeof caseUpdateSchema>;
export type ClientContactInput = z.infer<typeof clientContactSchema>;
