import "server-only";
import { prisma } from "@/lib/db/prisma";
import { generateSecureToken, hashToken } from "@/lib/encryption/crypto";
import { recordAuditLog } from "@/lib/auth/audit";
import { AppError } from "@/lib/utils/api-response";
import { getAppUrl } from "@/lib/utils/env";
import type { ClientContactInput } from "@/lib/validation/case";

export async function listAdvocateClients(advocateId: string) {
  const [contacts, caseAssignments, invitations] = await Promise.all([
    prisma.clientContact.findMany({
      where: { advocateId },
      orderBy: { updatedAt: "desc" },
      include: {
        linkedUser: {
          select: {
            id: true,
            fullName: true,
            email: true,
            imageUrl: true,
            accountStatus: true,
            clientProfile: true,
          },
        },
        invitations: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    }),
    prisma.caseClient.findMany({
      where: { case: { advocateId } },
      include: {
        client: {
          select: {
            id: true,
            fullName: true,
            email: true,
            imageUrl: true,
            accountStatus: true,
            clientProfile: true,
          },
        },
        case: {
          select: {
            id: true,
            caseCode: true,
            title: true,
            status: true,
          },
        },
      },
    }),
    prisma.invitation.findMany({
      where: { advocateId },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return { contacts, caseAssignments, invitations };
}

export async function createClientContact(
  advocateId: string,
  input: ClientContactInput
) {
  const normalizedEmail = input.email.toLowerCase();

  const existing = await prisma.clientContact.findUnique({
    where: {
      advocateId_email: {
        advocateId,
        email: normalizedEmail,
      },
    },
  });

  if (existing) {
    throw new AppError(
      "A client contact with this email already exists in your directory.",
      409,
      "DUPLICATE_CLIENT_CONTACT"
    );
  }

  const contact = await prisma.clientContact.create({
    data: {
      advocateId,
      fullName: input.fullName,
      email: normalizedEmail,
      phone: input.phone || null,
      address: input.address || null,
      notes: input.notes || null,
    },
  });

  await recordAuditLog({
    actorId: advocateId,
    action: "CLIENT_CONTACT_CREATED",
    resourceType: "ClientContact",
    resourceId: contact.id,
  });

  return contact;
}

export async function getAdvocateClientDetail(
  advocateId: string,
  clientIdOrContactId: string
) {
  const contact = await prisma.clientContact.findFirst({
    where: {
      advocateId,
      OR: [{ id: clientIdOrContactId }, { linkedUserId: clientIdOrContactId }],
    },
    include: {
      linkedUser: {
        select: {
          id: true,
          fullName: true,
          email: true,
          imageUrl: true,
          accountStatus: true,
          clientProfile: true,
        },
      },
      invitations: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const assignedCases = await prisma.caseClient.findMany({
    where: {
      case: { advocateId },
      clientUserId: contact?.linkedUserId ?? clientIdOrContactId,
    },
    include: {
      case: {
        select: {
          id: true,
          caseCode: true,
          title: true,
          caseType: true,
          status: true,
          courtName: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!contact && assignedCases.length === 0) {
    throw new AppError("Client record not found.", 404, "CLIENT_NOT_FOUND");
  }

  return { contact, assignedCases };
}

export async function updateClientContact(
  advocateId: string,
  contactId: string,
  input: Partial<ClientContactInput>
) {
  const existing = await prisma.clientContact.findFirst({
    where: { id: contactId, advocateId },
  });
  if (!existing) {
    throw new AppError("Client contact not found.", 404, "CLIENT_NOT_FOUND");
  }

  return prisma.clientContact.update({
    where: { id: contactId },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.email !== undefined ? { email: input.email.toLowerCase() } : {}),
      ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
      ...(input.address !== undefined ? { address: input.address || null } : {}),
      ...(input.notes !== undefined ? { notes: input.notes || null } : {}),
    },
  });
}

/**
 * Generates an expiring, single-use invitation token hashed with SHA-256 before persistence.
 * Clients are never linked to cases solely by matching emails; they must redeem a verified token.
 */
export async function createClientInvitation(params: {
  advocateId: string;
  email: string;
  clientContactId?: string;
  caseId?: string;
  expiresInDays: number;
}) {
  const normalizedEmail = params.email.toLowerCase();

  if (params.caseId) {
    const ownedCase = await prisma.case.findFirst({
      where: { id: params.caseId, advocateId: params.advocateId },
    });
    if (!ownedCase) {
      throw new AppError("Case not found or access denied.", 403, "FORBIDDEN");
    }
  }

  if (params.clientContactId) {
    const ownedContact = await prisma.clientContact.findFirst({
      where: { id: params.clientContactId, advocateId: params.advocateId },
    });
    if (!ownedContact) {
      throw new AppError(
        "Client contact not found.",
        404,
        "CLIENT_CONTACT_NOT_FOUND"
      );
    }
  }

  const { rawToken, tokenHash } = generateSecureToken();
  const expiresAt = new Date(
    Date.now() + params.expiresInDays * 24 * 60 * 60 * 1000
  );

  const invitation = await prisma.invitation.create({
    data: {
      advocateId: params.advocateId,
      clientContactId: params.clientContactId ?? null,
      caseId: params.caseId ?? null,
      email: normalizedEmail,
      tokenHash,
      status: "PENDING",
      expiresAt,
    },
  });

  const inviteUrl = `${getAppUrl()}/onboarding?invite=${encodeURIComponent(rawToken)}`;

  await recordAuditLog({
    actorId: params.advocateId,
    action: "CLIENT_INVITATION_CREATED",
    resourceType: "Invitation",
    resourceId: invitation.id,
    metadata: { caseId: params.caseId ?? null },
  });

  return {
    invitation,
    inviteUrl,
  };
}

/**
 * Redeems a single-use expiring invitation token for a verified authenticated client.
 * Requires the authenticated user's verified email to match the invited email.
 */
export async function redeemClientInvitation(params: {
  rawToken: string;
  clientUserId: string;
  clientEmail: string;
}) {
  const tokenHash = hashToken(params.rawToken.trim());
  const now = new Date();

  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash },
  });

  if (!invitation) {
    throw new AppError("Invalid invitation token.", 404, "INVALID_INVITATION");
  }

  if (invitation.status !== "PENDING") {
    throw new AppError(
      "This invitation has already been used or revoked.",
      400,
      "INVITATION_UNAVAILABLE"
    );
  }

  if (invitation.expiresAt <= now) {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "EXPIRED" },
    });
    throw new AppError("This invitation has expired.", 400, "INVITATION_EXPIRED");
  }

  if (invitation.email.toLowerCase() !== params.clientEmail.toLowerCase()) {
    throw new AppError(
      "This invitation was issued for a different email address.",
      403,
      "INVITATION_EMAIL_MISMATCH"
    );
  }

  await prisma.$transaction(async (tx) => {
    const claim = await tx.invitation.updateMany({
      where: {
        id: invitation.id,
        status: "PENDING",
      },
      data: {
        status: "ACCEPTED",
        acceptedByUserId: params.clientUserId,
        acceptedAt: now,
      },
    });

    if (claim.count === 0) {
      throw new AppError(
        "This invitation has already been redeemed.",
        409,
        "INVITATION_ALREADY_USED"
      );
    }

    if (invitation.clientContactId) {
      await tx.clientContact.updateMany({
        where: { id: invitation.clientContactId },
        data: { linkedUserId: params.clientUserId },
      });
    }

    if (invitation.caseId) {
      await tx.caseClient.upsert({
        where: {
          caseId_clientUserId: {
            caseId: invitation.caseId,
            clientUserId: params.clientUserId,
          },
        },
        update: {},
        create: {
          caseId: invitation.caseId,
          clientUserId: params.clientUserId,
          assignedBy: invitation.advocateId,
        },
      });
    }

    await tx.notification.create({
      data: {
        recipientId: invitation.advocateId,
        type: "INVITATION",
        title: "Client accepted invitation",
        message: `${params.clientEmail} completed registration and accepted your invitation.`,
        targetUrl: invitation.caseId
          ? `/advocate/cases/${invitation.caseId}`
          : "/advocate/clients",
      },
    });
  });

  await recordAuditLog({
    actorId: params.clientUserId,
    action: "CLIENT_INVITATION_ACCEPTED",
    resourceType: "Invitation",
    resourceId: invitation.id,
  });

  return invitation;
}
