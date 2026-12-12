import "server-only";
import type { TimelineEventCategory } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/utils/api-response";

export async function listAdvocateTimelineEvents(
  advocateId: string,
  caseId?: string
) {
  return prisma.timelineEvent.findMany({
    where: {
      case: { advocateId },
      ...(caseId ? { caseId } : {}),
    },
    include: {
      case: { select: { id: true, caseCode: true, title: true } },
      sourceDocument: {
        select: { id: true, documentCode: true, originalFileName: true },
      },
    },
    orderBy: { eventDate: "desc" },
  });
}

export async function createTimelineEvent(
  advocateId: string,
  input: {
    caseId: string;
    title: string;
    description: string;
    eventDate: string;
    category: TimelineEventCategory;
    visibleToClient: boolean;
    sourceDocumentId?: string | null;
    sourceReference?: string;
  }
) {
  const caseRecord = await prisma.case.findFirst({
    where: { id: input.caseId, advocateId },
  });
  if (!caseRecord) {
    throw new AppError("Case not found or access denied.", 403, "FORBIDDEN");
  }

  const parsedDate = new Date(input.eventDate);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError("Invalid event date.", 400, "INVALID_DATE");
  }

  const duplicate = await prisma.timelineEvent.findFirst({
    where: {
      caseId: input.caseId,
      title: input.title,
      eventDate: parsedDate,
    },
  });
  if (duplicate) {
    throw new AppError(
      "A timeline event with the same title and date already exists.",
      409,
      "DUPLICATE_TIMELINE_EVENT"
    );
  }

  return prisma.timelineEvent.create({
    data: {
      caseId: input.caseId,
      createdBy: advocateId,
      sourceDocumentId: input.sourceDocumentId ?? null,
      title: input.title,
      description: input.description,
      eventDate: parsedDate,
      category: input.category,
      sourceType: "MANUAL",
      visibleToClient: input.visibleToClient,
      sourceReference: input.sourceReference || null,
    },
  });
}

export async function updateTimelineEvent(
  eventId: string,
  advocateId: string,
  input: {
    title?: string;
    description?: string;
    eventDate?: string;
    category?: TimelineEventCategory;
    visibleToClient?: boolean;
    sourceReference?: string;
  }
) {
  const existing = await prisma.timelineEvent.findUnique({
    where: { id: eventId },
    include: { case: true },
  });
  if (!existing || existing.case.advocateId !== advocateId) {
    throw new AppError(
      "Timeline event not found or access denied.",
      403,
      "FORBIDDEN"
    );
  }

  return prisma.timelineEvent.update({
    where: { id: eventId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.eventDate !== undefined
        ? { eventDate: new Date(input.eventDate) }
        : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.visibleToClient !== undefined
        ? { visibleToClient: input.visibleToClient }
        : {}),
      ...(input.sourceReference !== undefined
        ? { sourceReference: input.sourceReference || null }
        : {}),
    },
  });
}

export async function deleteTimelineEvent(eventId: string, advocateId: string) {
  const existing = await prisma.timelineEvent.findUnique({
    where: { id: eventId },
    include: { case: true },
  });
  if (!existing || existing.case.advocateId !== advocateId) {
    throw new AppError(
      "Timeline event not found or access denied.",
      403,
      "FORBIDDEN"
    );
  }

  await prisma.timelineEvent.delete({ where: { id: eventId } });
}
