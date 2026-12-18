import "server-only";
import type { HearingStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  encryptSensitiveText,
  tryDecryptSensitiveText,
} from "@/lib/encryption/crypto";
import { recordAuditLog } from "@/lib/auth/audit";
import { AppError } from "@/lib/utils/api-response";

export async function listAdvocateHearings(
  advocateId: string,
  options?: { caseId?: string; status?: HearingStatus }
) {
  const hearings = await prisma.hearing.findMany({
    where: {
      case: { advocateId },
      ...(options?.caseId ? { caseId: options.caseId } : {}),
      ...(options?.status ? { status: options.status } : {}),
    },
    include: {
      case: {
        select: { id: true, caseCode: true, title: true, caseType: true },
      },
    },
    orderBy: { hearingDate: "asc" },
  });

  return hearings.map((h) => ({
    ...h,
    privateNotes: tryDecryptSensitiveText(h.notesEncrypted),
  }));
}

export async function listClientHearings(clientUserId: string) {
  return prisma.hearing.findMany({
    where: {
      visibleToClient: true,
      case: {
        clients: {
          some: { clientUserId },
        },
      },
    },
    select: {
      id: true,
      caseId: true,
      courtName: true,
      hearingDate: true,
      hearingTime: true,
      purpose: true,
      status: true,
      case: {
        select: {
          id: true,
          caseCode: true,
          title: true,
          caseType: true,
        },
      },
    },
    orderBy: { hearingDate: "asc" },
  });
}

export async function createHearing(
  advocateId: string,
  input: {
    caseId: string;
    courtName: string;
    hearingDate: string;
    hearingTime?: string;
    purpose: string;
    privateNotes?: string;
    status: HearingStatus;
    visibleToClient: boolean;
    createReminder: boolean;
    reminderOffsetDays: number;
  }
) {
  const caseRecord = await prisma.case.findFirst({
    where: { id: input.caseId, advocateId },
    include: { clients: { select: { clientUserId: true } } },
  });

  if (!caseRecord) {
    throw new AppError("Case not found or access denied.", 403, "FORBIDDEN");
  }

  const parsedDate = new Date(input.hearingDate);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError("Invalid hearing date.", 400, "INVALID_DATE");
  }

  let notesEncrypted: string | null = null;
  if (input.privateNotes && input.privateNotes.trim().length > 0) {
    if (!process.env.APP_ENCRYPTION_KEY?.trim()) {
      throw new AppError(
        "APP_ENCRYPTION_KEY is required to encrypt private hearing notes.",
        503,
        "ENCRYPTION_NOT_CONFIGURED"
      );
    }
    notesEncrypted = encryptSensitiveText(input.privateNotes.trim());
  }

  const hearing = await prisma.$transaction(async (tx) => {
    const created = await tx.hearing.create({
      data: {
        caseId: input.caseId,
        createdBy: advocateId,
        courtName: input.courtName,
        hearingDate: parsedDate,
        hearingTime: input.hearingTime || null,
        purpose: input.purpose,
        notesEncrypted,
        status: input.status,
        visibleToClient: input.visibleToClient,
      },
    });

    await tx.timelineEvent.create({
      data: {
        caseId: input.caseId,
        createdBy: advocateId,
        title: `Hearing Scheduled: ${input.purpose}`,
        description: `Scheduled at ${input.courtName} on ${parsedDate.toLocaleDateString(
          "en-IN",
          { timeZone: "Asia/Kolkata" }
        )}.`,
        eventDate: parsedDate,
        category: "HEARING",
        sourceType: "MANUAL",
        visibleToClient: input.visibleToClient,
      },
    });

    if (input.createReminder) {
      await tx.reminder.create({
        data: {
          userId: advocateId,
          caseId: input.caseId,
          hearingId: created.id,
          title: `Hearing: ${input.purpose}`,
          description: `Scheduled at ${input.courtName}${
            input.hearingTime ? ` (${input.hearingTime})` : ""
          }`,
          reminderType: "HEARING",
          dueDate: parsedDate,
          offsetDays: input.reminderOffsetDays,
        },
      });
    }

    if (input.visibleToClient && caseRecord.clients.length > 0) {
      await tx.notification.createMany({
        data: caseRecord.clients.map((c) => ({
          recipientId: c.clientUserId,
          type: "CASE_UPDATE",
          title: `Hearing scheduled (${caseRecord.caseCode})`,
          message: `${input.purpose} at ${input.courtName} on ${parsedDate.toLocaleDateString(
            "en-IN",
            { timeZone: "Asia/Kolkata" }
          )}.`,
          targetUrl: `/client/cases/${caseRecord.id}`,
        })),
      });
    }

    return created;
  });

  await recordAuditLog({
    actorId: advocateId,
    action: "HEARING_CREATED",
    resourceType: "Hearing",
    resourceId: hearing.id,
    metadata: { caseId: input.caseId },
  });

  return hearing;
}

export async function updateHearing(
  hearingId: string,
  advocateId: string,
  input: {
    courtName?: string;
    hearingDate?: string;
    hearingTime?: string;
    purpose?: string;
    privateNotes?: string;
    status?: HearingStatus;
    visibleToClient?: boolean;
  }
) {
  const existing = await prisma.hearing.findUnique({
    where: { id: hearingId },
    include: { case: true },
  });

  if (!existing || existing.case.advocateId !== advocateId) {
    throw new AppError("Hearing not found or access denied.", 403, "FORBIDDEN");
  }

  let notesEncrypted = existing.notesEncrypted;
  if (input.privateNotes !== undefined) {
    if (input.privateNotes.trim().length === 0) {
      notesEncrypted = null;
    } else if (!process.env.APP_ENCRYPTION_KEY?.trim()) {
      throw new AppError(
        "APP_ENCRYPTION_KEY is required to store encrypted notes.",
        503,
        "ENCRYPTION_NOT_CONFIGURED"
      );
    } else {
      notesEncrypted = encryptSensitiveText(input.privateNotes.trim());
    }
  }

  const updated = await prisma.hearing.update({
    where: { id: hearingId },
    data: {
      ...(input.courtName !== undefined ? { courtName: input.courtName } : {}),
      ...(input.hearingDate !== undefined
        ? { hearingDate: new Date(input.hearingDate) }
        : {}),
      ...(input.hearingTime !== undefined
        ? { hearingTime: input.hearingTime || null }
        : {}),
      ...(input.purpose !== undefined ? { purpose: input.purpose } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.visibleToClient !== undefined
        ? { visibleToClient: input.visibleToClient }
        : {}),
      notesEncrypted,
    },
  });

  if (input.status === "COMPLETED" && existing.status !== "COMPLETED") {
    await prisma.timelineEvent.create({
      data: {
        caseId: existing.caseId,
        createdBy: advocateId,
        title: `Hearing Completed: ${existing.purpose}`,
        description: `Hearing at ${existing.courtName} marked completed.`,
        eventDate: existing.hearingDate,
        category: "HEARING",
        sourceType: "MANUAL",
        visibleToClient: existing.visibleToClient,
      },
    });
  }

  return updated;
}

export async function deleteHearing(hearingId: string, advocateId: string) {
  const existing = await prisma.hearing.findUnique({
    where: { id: hearingId },
    include: { case: true },
  });

  if (!existing || existing.case.advocateId !== advocateId) {
    throw new AppError("Hearing not found or access denied.", 403, "FORBIDDEN");
  }

  await prisma.hearing.delete({ where: { id: hearingId } });
}
