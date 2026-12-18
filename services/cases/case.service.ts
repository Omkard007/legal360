import "server-only";
import crypto from "node:crypto";
import type { CasePriority, CaseStatus, CaseType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  encryptSensitiveText,
  tryDecryptSensitiveText,
} from "@/lib/encryption/crypto";
import { recordAuditLog } from "@/lib/auth/audit";
import { AppError } from "@/lib/utils/api-response";
import type { CaseCreateInput, CaseUpdateInput } from "@/lib/validation/case";

function generateCaseCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `L360-${year}-${suffix}`;
}

function parseOptionalDate(value?: string | null): Date | null {
  if (!value || value.trim().length === 0) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function tryEncryptNotes(notes?: string | null): string | null {
  if (!notes || notes.trim().length === 0) return null;
  if (!process.env.APP_ENCRYPTION_KEY?.trim()) {
    throw new AppError(
      "Application encryption key (APP_ENCRYPTION_KEY) is required to store confidential case notes.",
      503,
      "ENCRYPTION_NOT_CONFIGURED"
    );
  }
  return encryptSensitiveText(notes.trim());
}

export async function createCaseRecord(
  advocateId: string,
  input: CaseCreateInput
) {
  const caseCode = generateCaseCode();
  const notesEncrypted = tryEncryptNotes(input.privateNotes);

  const created = await prisma.$transaction(async (tx) => {
    const c = await tx.case.create({
      data: {
        caseCode,
        officialCaseNumber: input.officialCaseNumber || null,
        title: input.title,
        caseType: input.caseType,
        description: input.description,
        courtName: input.courtName,
        jurisdiction: input.jurisdiction || null,
        filingDate: parseOptionalDate(input.filingDate),
        status: input.status,
        priority: input.priority,
        advocateId,
        opposingParty: input.opposingParty || null,
        notesEncrypted,
      },
    });

    // Maintain non-confidential case-level search index entry
    await tx.caseSearchIndex.create({
      data: {
        caseId: c.id,
        advocateId,
        title: c.title,
        caseNumber: c.officialCaseNumber ?? c.caseCode,
        courtName: c.courtName,
        caseType: c.caseType,
        caseStatus: c.status,
        searchableContent: c.description,
      },
    });

    await tx.timelineEvent.create({
      data: {
        caseId: c.id,
        createdBy: advocateId,
        title: c.filingDate ? "Case Filed" : "Case Created",
        description: `Case ${c.caseCode} registered before ${c.courtName}.`,
        eventDate: c.filingDate ?? new Date(),
        category: c.filingDate ? "FILING" : "GENERAL",
        sourceType: "MANUAL",
        visibleToClient: true,
      },
    });

    return c;
  });

  await recordAuditLog({
    actorId: advocateId,
    action: "CASE_CREATED",
    resourceType: "Case",
    resourceId: created.id,
    metadata: { caseCode: created.caseCode, caseType: created.caseType },
  });

  return created;
}

export async function updateCaseRecord(
  caseId: string,
  advocateId: string,
  input: CaseUpdateInput
) {
  const existing = await prisma.case.findUnique({ where: { id: caseId } });
  if (!existing) {
    throw new AppError("Case not found.", 404, "CASE_NOT_FOUND");
  }
  if (existing.advocateId !== advocateId) {
    throw new AppError("Access denied.", 403, "FORBIDDEN");
  }

  const notesEncrypted =
    input.privateNotes !== undefined
      ? tryEncryptNotes(input.privateNotes)
      : existing.notesEncrypted;

  const updated = await prisma.$transaction(async (tx) => {
    const c = await tx.case.update({
      where: { id: caseId },
      data: {
        ...(input.officialCaseNumber !== undefined
          ? { officialCaseNumber: input.officialCaseNumber || null }
          : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.caseType !== undefined ? { caseType: input.caseType } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.courtName !== undefined ? { courtName: input.courtName } : {}),
        ...(input.jurisdiction !== undefined
          ? { jurisdiction: input.jurisdiction || null }
          : {}),
        ...(input.filingDate !== undefined
          ? { filingDate: parseOptionalDate(input.filingDate) }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.opposingParty !== undefined
          ? { opposingParty: input.opposingParty || null }
          : {}),
        notesEncrypted,
      },
    });

    await tx.caseSearchIndex.updateMany({
      where: { caseId: c.id, documentId: null },
      data: {
        title: c.title,
        caseNumber: c.officialCaseNumber ?? c.caseCode,
        courtName: c.courtName,
        caseType: c.caseType,
        caseStatus: c.status,
        searchableContent: c.description,
      },
    });

    if (input.status && input.status !== existing.status) {
      await tx.timelineEvent.create({
        data: {
          caseId: c.id,
          createdBy: advocateId,
          title: `Case Status Updated: ${c.status}`,
          description: `Case ${c.caseCode} status changed from ${existing.status} to ${c.status}.`,
          eventDate: new Date(),
          category: "GENERAL",
          sourceType: "MANUAL",
          visibleToClient: true,
        },
      });

      const assignedClients = await tx.caseClient.findMany({
        where: { caseId: c.id },
        select: { clientUserId: true },
      });
      if (assignedClients.length > 0) {
        await tx.notification.createMany({
          data: assignedClients.map((cl) => ({
            recipientId: cl.clientUserId,
            type: "CASE_UPDATE",
            title: `Case status updated (${c.caseCode})`,
            message: `"${c.title}" status is now ${c.status}.`,
            targetUrl: `/client/cases/${c.id}`,
          })),
        });
      }
    }

    return c;
  });

  await recordAuditLog({
    actorId: advocateId,
    action: "CASE_UPDATED",
    resourceType: "Case",
    resourceId: updated.id,
    metadata: { status: updated.status },
  });

  return updated;
}

export async function listAdvocateCases(
  advocateId: string,
  params: {
    search?: string;
    status?: CaseStatus;
    caseType?: CaseType;
    priority?: CasePriority;
    dateFrom?: string;
    dateTo?: string;
    sortBy?: "updatedAt" | "createdAt" | "filingDate" | "title";
    sortOrder?: "asc" | "desc";
    page?: number;
    pageSize?: number;
  }
) {
  const page = Math.max(params.page ?? 1, 1);
  const pageSize = Math.min(Math.max(params.pageSize ?? 12, 1), 50);
  const skip = (page - 1) * pageSize;

  const where: Prisma.CaseWhereInput = {
    advocateId,
    ...(params.status ? { status: params.status } : {}),
    ...(params.caseType ? { caseType: params.caseType } : {}),
    ...(params.priority ? { priority: params.priority } : {}),
    ...(params.dateFrom || params.dateTo
      ? {
          filingDate: {
            ...(params.dateFrom ? { gte: new Date(params.dateFrom) } : {}),
            ...(params.dateTo ? { lte: new Date(params.dateTo) } : {}),
          },
        }
      : {}),
    ...(params.search
      ? {
          OR: [
            { title: { contains: params.search } },
            { caseCode: { contains: params.search } },
            { officialCaseNumber: { contains: params.search } },
            { courtName: { contains: params.search } },
          ],
        }
      : {}),
  };

  const sortBy = params.sortBy ?? "updatedAt";
  const sortOrder = params.sortOrder ?? "desc";

  const [items, total] = await Promise.all([
    prisma.case.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: pageSize,
      include: {
        _count: {
          select: {
            documents: { where: { deletedAt: null } },
            hearings: true,
            clients: true,
          },
        },
      },
    }),
    prisma.case.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAdvocateCaseDetail(caseId: string, advocateId: string) {
  const caseRecord = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      clients: {
        include: {
          client: {
            select: {
              id: true,
              fullName: true,
              email: true,
              imageUrl: true,
              clientProfile: true,
            },
          },
        },
        orderBy: { assignedAt: "desc" },
      },
      documents: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        include: {
          analysis: {
            select: {
              id: true,
              processingStatus: true,
              verificationStatus: true,
              summary: true,
              reviewedAt: true,
            },
          },
          shares: {
            where: { revokedAt: null },
            select: {
              id: true,
              clientUserId: true,
              canDownload: true,
              shareSummary: true,
            },
          },
        },
      },
      hearings: {
        orderBy: { hearingDate: "asc" },
      },
      timelineEvents: {
        orderBy: { eventDate: "desc" },
        include: {
          sourceDocument: {
            select: { id: true, originalFileName: true, documentCode: true },
          },
        },
      },
      reminders: {
        orderBy: { dueDate: "asc" },
      },
    },
  });

  if (!caseRecord) {
    throw new AppError("Case not found.", 404, "CASE_NOT_FOUND");
  }
  if (caseRecord.advocateId !== advocateId) {
    throw new AppError("Access denied.", 403, "FORBIDDEN");
  }

  const privateNotes = tryDecryptSensitiveText(caseRecord.notesEncrypted);
  const hearingsWithNotes = caseRecord.hearings.map((h) => ({
    ...h,
    privateNotes: tryDecryptSensitiveText(h.notesEncrypted),
  }));

  const auditLogs = await prisma.auditLog.findMany({
    where: {
      resourceType: "Case",
      resourceId: caseId,
    },
    orderBy: { createdAt: "desc" },
    take: 25,
    include: {
      actor: { select: { fullName: true, role: true } },
    },
  });

  return {
    ...caseRecord,
    privateNotes,
    hearings: hearingsWithNotes,
    auditLogs,
  };
}

export async function assignClientToCase(params: {
  caseId: string;
  advocateId: string;
  clientUserId: string;
}) {
  const [caseRecord, clientUser] = await Promise.all([
    prisma.case.findUnique({ where: { id: params.caseId } }),
    prisma.user.findUnique({ where: { id: params.clientUserId } }),
  ]);

  if (!caseRecord || caseRecord.advocateId !== params.advocateId) {
    throw new AppError("Case not found or access denied.", 403, "FORBIDDEN");
  }

  if (!clientUser || clientUser.role !== "CLIENT" || clientUser.accountStatus !== "ACTIVE") {
    throw new AppError(
      "Selected user must be an active registered client account.",
      400,
      "INVALID_CLIENT_ACCOUNT"
    );
  }

  const assignment = await prisma.caseClient.upsert({
    where: {
      caseId_clientUserId: {
        caseId: params.caseId,
        clientUserId: params.clientUserId,
      },
    },
    update: {},
    create: {
      caseId: params.caseId,
      clientUserId: params.clientUserId,
      assignedBy: params.advocateId,
    },
  });

  await prisma.timelineEvent.create({
    data: {
      caseId: caseRecord.id,
      createdBy: params.advocateId,
      title: "Client Assigned",
      description: `${clientUser.fullName} was assigned to case ${caseRecord.caseCode}.`,
      eventDate: new Date(),
      category: "GENERAL",
      sourceType: "MANUAL",
      visibleToClient: false,
    },
  });

  await prisma.notification.create({
    data: {
      recipientId: clientUser.id,
      type: "CASE_UPDATE",
      title: `Assigned to case ${caseRecord.caseCode}`,
      message: `You have been granted client access to "${caseRecord.title}".`,
      targetUrl: `/client/cases/${caseRecord.id}`,
    },
  });

  await recordAuditLog({
    actorId: params.advocateId,
    action: "CLIENT_ASSIGNED_TO_CASE",
    resourceType: "Case",
    resourceId: caseRecord.id,
    metadata: { clientUserId: clientUser.id },
  });

  return assignment;
}

export async function removeClientFromCase(params: {
  caseId: string;
  advocateId: string;
  clientUserId: string;
}) {
  const caseRecord = await prisma.case.findUnique({
    where: { id: params.caseId },
  });
  if (!caseRecord || caseRecord.advocateId !== params.advocateId) {
    throw new AppError("Case not found or access denied.", 403, "FORBIDDEN");
  }

  await prisma.$transaction(async (tx) => {
    await tx.caseClient.deleteMany({
      where: {
        caseId: params.caseId,
        clientUserId: params.clientUserId,
      },
    });

    // Also revoke any shared documents on this case for this client
    const caseDocs = await tx.document.findMany({
      where: { caseId: params.caseId },
      select: { id: true },
    });
    if (caseDocs.length > 0) {
      await tx.documentShare.updateMany({
        where: {
          clientUserId: params.clientUserId,
          documentId: { in: caseDocs.map((d) => d.id) },
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }
  });

  await recordAuditLog({
    actorId: params.advocateId,
    action: "CLIENT_REMOVED_FROM_CASE",
    resourceType: "Case",
    resourceId: params.caseId,
    metadata: { clientUserId: params.clientUserId },
  });
}

export async function listClientCases(clientUserId: string) {
  return prisma.caseClient.findMany({
    where: { clientUserId },
    orderBy: { assignedAt: "desc" },
    include: {
      case: {
        select: {
          id: true,
          caseCode: true,
          officialCaseNumber: true,
          title: true,
          caseType: true,
          description: true,
          courtName: true,
          jurisdiction: true,
          filingDate: true,
          status: true,
          priority: true,
          opposingParty: true,
          updatedAt: true,
          advocate: {
            select: {
              fullName: true,
              advocateProfile: {
                select: { practiceArea: true, contactInformation: true },
              },
            },
          },
          _count: {
            select: {
              hearings: { where: { visibleToClient: true } },
              timelineEvents: { where: { visibleToClient: true } },
            },
          },
        },
      },
    },
  });
}

export async function getClientCaseDetail(caseId: string, clientUserId: string) {
  const assignment = await prisma.caseClient.findUnique({
    where: {
      caseId_clientUserId: {
        caseId,
        clientUserId,
      },
    },
    include: {
      case: {
        select: {
          id: true,
          caseCode: true,
          officialCaseNumber: true,
          title: true,
          caseType: true,
          description: true,
          courtName: true,
          jurisdiction: true,
          filingDate: true,
          status: true,
          priority: true,
          opposingParty: true,
          createdAt: true,
          updatedAt: true,
          // NEVER select notesEncrypted for client!
          advocate: {
            select: {
              fullName: true,
              advocateProfile: {
                select: {
                  barCouncilNumber: true,
                  practiceArea: true,
                  contactInformation: true,
                },
              },
            },
          },
          hearings: {
            where: { visibleToClient: true },
            orderBy: { hearingDate: "asc" },
            select: {
              id: true,
              courtName: true,
              hearingDate: true,
              hearingTime: true,
              purpose: true,
              status: true,
              // NEVER select notesEncrypted!
            },
          },
          timelineEvents: {
            where: { visibleToClient: true },
            orderBy: { eventDate: "desc" },
            select: {
              id: true,
              title: true,
              description: true,
              eventDate: true,
              category: true,
              sourceReference: true,
            },
          },
        },
      },
    },
  });

  if (!assignment) {
    throw new AppError("Case not found or access denied.", 403, "FORBIDDEN");
  }

  const sharedDocs = await prisma.documentShare.findMany({
    where: {
      clientUserId,
      revokedAt: null,
      document: {
        caseId,
        deletedAt: null,
      },
    },
    include: {
      document: {
        select: {
          id: true,
          documentCode: true,
          originalFileName: true,
          mimeType: true,
          fileSize: true,
          category: true,
          createdAt: true,
          analysis: {
            select: {
              summary: true,
              verificationStatus: true,
              reviewedAt: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const permittedDocuments = sharedDocs.map((share) => {
    const isApproved = share.document.analysis?.verificationStatus === "APPROVED";
    return {
      shareId: share.id,
      canDownload: share.canDownload,
      shareSummary: share.shareSummary,
      document: {
        id: share.document.id,
        documentCode: share.document.documentCode,
        originalFileName: share.document.originalFileName,
        mimeType: share.document.mimeType,
        fileSize: share.document.fileSize,
        category: share.document.category,
        createdAt: share.document.createdAt,
        approvedSummary:
          share.shareSummary && isApproved
            ? share.document.analysis?.summary ?? null
            : null,
      },
    };
  });

  return {
    caseRecord: assignment.case,
    permittedDocuments,
  };
}
