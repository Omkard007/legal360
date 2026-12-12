import "server-only";
import type { ReminderType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/utils/api-response";

export async function listUserReminders(userId: string) {
  return prisma.reminder.findMany({
    where: { userId },
    include: {
      case: { select: { id: true, caseCode: true, title: true } },
      hearing: { select: { id: true, courtName: true, hearingDate: true } },
    },
    orderBy: [{ isCompleted: "asc" }, { dueDate: "asc" }],
  });
}

export async function createReminder(
  userId: string,
  input: {
    caseId?: string | null;
    hearingId?: string | null;
    title: string;
    description?: string;
    reminderType: ReminderType;
    dueDate: string;
    offsetDays: number;
  }
) {
  if (input.caseId) {
    const ownedCase = await prisma.case.findFirst({
      where: { id: input.caseId, advocateId: userId },
    });
    if (!ownedCase) {
      throw new AppError("Case not found or access denied.", 403, "FORBIDDEN");
    }
  }

  const dueDate = new Date(input.dueDate);
  if (Number.isNaN(dueDate.getTime())) {
    throw new AppError("Invalid due date.", 400, "INVALID_DATE");
  }

  return prisma.reminder.create({
    data: {
      userId,
      caseId: input.caseId ?? null,
      hearingId: input.hearingId ?? null,
      title: input.title,
      description: input.description || null,
      reminderType: input.reminderType,
      dueDate,
      offsetDays: input.offsetDays,
    },
  });
}

export async function updateReminder(
  reminderId: string,
  userId: string,
  input: {
    title?: string;
    description?: string | null;
    dueDate?: string;
    offsetDays?: number;
    isCompleted?: boolean;
  }
) {
  const existing = await prisma.reminder.findFirst({
    where: { id: reminderId, userId },
  });
  if (!existing) {
    throw new AppError("Reminder not found.", 404, "REMINDER_NOT_FOUND");
  }

  return prisma.reminder.update({
    where: { id: reminderId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.dueDate !== undefined
        ? { dueDate: new Date(input.dueDate) }
        : {}),
      ...(input.offsetDays !== undefined
        ? { offsetDays: input.offsetDays }
        : {}),
      ...(input.isCompleted !== undefined
        ? {
            isCompleted: input.isCompleted,
            completedAt: input.isCompleted ? new Date() : null,
          }
        : {}),
    },
  });
}

export async function deleteReminder(reminderId: string, userId: string) {
  const existing = await prisma.reminder.findFirst({
    where: { id: reminderId, userId },
  });
  if (!existing) {
    throw new AppError("Reminder not found.", 404, "REMINDER_NOT_FOUND");
  }
  await prisma.reminder.delete({ where: { id: reminderId } });
}
