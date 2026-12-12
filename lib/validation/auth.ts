import { z } from "zod";

export const publicRoleEnum = z.enum(["ADVOCATE", "CLIENT"]);

export const advocateOnboardingSchema = z.object({
  role: z.literal("ADVOCATE"),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  contactInformation: z
    .string()
    .trim()
    .min(6, "Valid contact phone or information is required")
    .max(120),
  barCouncilNumber: z
    .string()
    .trim()
    .min(4, "Bar Council registration number is required")
    .max(60)
    .regex(/^[A-Za-z0-9/\-]+$/, "Only letters, numbers, '/' and '-' are allowed"),
  practiceArea: z.string().trim().min(2, "Practice area is required").max(120),
  experience: z.coerce
    .number()
    .int()
    .min(0, "Experience cannot be negative")
    .max(70, "Enter a valid number of years"),
  officeAddress: z.string().trim().max(500).optional().or(z.literal("")),
});

export const clientOnboardingSchema = z.object({
  role: z.literal("CLIENT"),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  contactInformation: z
    .string()
    .trim()
    .min(6, "Valid contact information is required")
    .max(120),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  invitationToken: z.string().trim().max(200).optional().or(z.literal("")),
});

export const onboardingSchema = z.discriminatedUnion("role", [
  advocateOnboardingSchema,
  clientOnboardingSchema,
]);

export const adminApprovalSchema = z.object({
  userId: z.string().cuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
  rejectionReason: z.string().trim().max(500).optional(),
});

export const adminUserUpdateSchema = z.object({
  accountStatus: z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED"]).optional(),
  role: z.enum(["ADMIN", "ADVOCATE", "CLIENT"]).optional(),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
