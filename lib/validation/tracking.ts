import { z } from "zod";

export const hearingCreateSchema = z.object({
  caseId: z.string().cuid("Valid case ID is required"),
  courtName: z.string().trim().min(2, "Court name is required").max(200),
  hearingDate: z.string().trim().min(4, "Hearing date is required"),
  hearingTime: z.string().trim().max(20).optional().or(z.literal("")),
  purpose: z.string().trim().min(3, "Hearing purpose is required").max(300),
  privateNotes: z.string().trim().max(5000).optional().or(z.literal("")),
  status: z
    .enum(["SCHEDULED", "COMPLETED", "ADJOURNED", "CANCELLED"])
    .default("SCHEDULED"),
  visibleToClient: z.boolean().default(true),
  createReminder: z.boolean().default(true),
  reminderOffsetDays: z.coerce.number().int().min(0).max(30).default(1),
});

export const hearingUpdateSchema = hearingCreateSchema.partial();

export const timelineCreateSchema = z.object({
  caseId: z.string().cuid("Valid case ID is required"),
  title: z.string().trim().min(2, "Title is required").max(200),
  description: z.string().trim().min(3, "Description is required").max(2500),
  eventDate: z.string().trim().min(4, "Event date is required"),
  category: z
    .enum(["FILING", "HEARING", "ORDER", "DOCUMENT", "DEADLINE", "EVIDENCE", "GENERAL"])
    .default("GENERAL"),
  visibleToClient: z.boolean().default(false),
  sourceDocumentId: z.string().cuid().optional().nullable(),
  sourceReference: z.string().trim().max(300).optional().or(z.literal("")),
});

export const timelineUpdateSchema = timelineCreateSchema.partial();

export const reminderCreateSchema = z.object({
  caseId: z.string().cuid().optional().nullable(),
  hearingId: z.string().cuid().optional().nullable(),
  title: z.string().trim().min(2, "Title is required").max(200),
  description: z.string().trim().max(1500).optional().or(z.literal("")),
  reminderType: z
    .enum(["HEARING", "DOCUMENT_SUBMISSION", "DEADLINE", "FOLLOW_UP"])
    .default("DEADLINE"),
  dueDate: z.string().trim().min(4, "Due date is required"),
  offsetDays: z.coerce.number().int().min(0).max(30).default(1),
});

export const reminderUpdateSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(1500).optional().nullable(),
  dueDate: z.string().trim().optional(),
  offsetDays: z.coerce.number().int().min(0).max(30).optional(),
  isCompleted: z.boolean().optional(),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(180),
  organization: z.string().trim().max(150).optional().or(z.literal("")),
  roleInterest: z.enum(["ADVOCATE", "LAW_FIRM", "CLIENT", "GENERAL"]).default("GENERAL"),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(3000),
});
