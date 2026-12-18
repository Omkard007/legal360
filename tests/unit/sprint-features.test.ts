import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuth = vi.fn();
const mockPrisma = {
  user: { findUnique: vi.fn() },
  document: { findFirst: vi.fn() },
  caseClient: { findUnique: vi.fn() },
  documentShare: {
    findFirst: vi.fn(),
    upsert: vi.fn(),
    updateMany: vi.fn(),
  },
  hearing: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
  },
  reminder: {
    findMany: vi.fn(),
    updateMany: vi.fn(),
  },
  notification: {
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  timelineEvent: {
    create: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
};

vi.mock("@clerk/nextjs/server", () => ({
  auth: mockAuth,
  currentUser: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/storage/supabase", () => ({
  createSignedDocumentUrl: vi.fn().mockResolvedValue("https://signed.example/doc"),
}));

describe("Non-AI Platform Security & Feature Tests (Mocked DB/Clerk)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_configured";
    process.env.CLERK_SECRET_KEY = "sk_test_configured";
    process.env.DATABASE_URL = "mysql://localhost:3306/legal360_test";
  });

  it("blocks unauthorized download when client share has canDownload=false", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_c1" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "client_1",
      clerkId: "clerk_c1",
      email: "c1@example.com",
      fullName: "Client One",
      imageUrl: null,
      role: "CLIENT",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: null,
      clientProfile: { id: "cp_1", contactInformation: "999999", address: null },
    });
    mockPrisma.document.findFirst.mockResolvedValue({
      id: "doc_1",
      caseId: "case_1",
      storagePath: "cases/case_1/doc.pdf",
      mimeType: "application/pdf",
      originalFileName: "Order.pdf",
      case: { id: "case_1", advocateId: "adv_1" },
    });
    mockPrisma.caseClient.findUnique.mockResolvedValue({
      id: "cc_1",
      caseId: "case_1",
      clientUserId: "client_1",
    });
    mockPrisma.documentShare.findFirst.mockResolvedValue({
      id: "share_1",
      documentId: "doc_1",
      clientUserId: "client_1",
      canDownload: false,
      shareSummary: false,
      revokedAt: null,
    });

    const { GET } = await import(
      "@/app/api/documents/[documentId]/download/route"
    );
    const res = await GET(
      new Request("http://localhost/api/documents/doc_1/download?mode=download"),
      { params: Promise.resolve({ documentId: "doc_1" }) }
    );
    expect(res.status).toBe(403);
  });

  it("prevents sharing a document with a client not assigned to the case", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_adv1" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "adv_1",
      clerkId: "clerk_adv1",
      email: "adv1@example.com",
      fullName: "Advocate One",
      imageUrl: null,
      role: "ADVOCATE",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: {
        id: "ap_1",
        barCouncilNumber: "MAH/1/2020",
        practiceArea: "Civil",
        experience: 5,
        contactInformation: "999999",
        officeAddress: null,
        approvalStatus: "APPROVED",
        rejectionReason: null,
      },
      clientProfile: null,
    });
    mockPrisma.document.findFirst.mockResolvedValue({
      id: "doc_1",
      caseId: "case_1",
      case: { id: "case_1", advocateId: "adv_1" },
    });
    mockPrisma.caseClient.findUnique.mockResolvedValue(null);

    const { requireDocumentSharePermission } = await import("@/lib/auth/guards");
    await expect(
      requireDocumentSharePermission("doc_1", "unassigned_client")
    ).rejects.toMatchObject({
      code: "CLIENT_NOT_ASSIGNED",
      statusCode: 400,
    });
  });

  it("revokes document sharing access via shareDocumentWithClient", async () => {
    const { shareDocumentWithClient } = await import(
      "@/services/documents/document.service"
    );
    await shareDocumentWithClient({
      documentId: "doc_1",
      advocateId: "adv_1",
      clientUserId: "client_1",
      canDownload: true,
      shareSummary: false,
      revoke: true,
    });

    expect(mockPrisma.documentShare.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          documentId: "doc_1",
          clientUserId: "client_1",
          revokedAt: null,
        }),
      })
    );
  });

  it("blocks a non-owning advocate from modifying another advocate's hearing", async () => {
    mockPrisma.hearing.findUnique.mockResolvedValue({
      id: "h_1",
      caseId: "case_other",
      status: "SCHEDULED",
      case: { id: "case_other", advocateId: "adv_2" },
    });

    const { updateHearing } = await import(
      "@/services/tracking/hearing.service"
    );
    await expect(
      updateHearing("h_1", "adv_1", { status: "COMPLETED" })
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      statusCode: 403,
    });
  });

  it("scopes MySQL FULLTEXT search strictly to the authenticated advocate", async () => {
    mockPrisma.$queryRaw.mockResolvedValue([]);
    const { searchAuthorizedLegalRecords } = await import(
      "@/services/search/search.service"
    );

    await searchAuthorizedLegalRecords("adv_owner_99", {
      query: "specific performance",
    });

    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
    const sqlArg = mockPrisma.$queryRaw.mock.calls[0][0];
    expect(JSON.stringify(sqlArg)).toContain("adv_owner_99");
  });

  it("processes due reminders idempotently without duplicate notifications", async () => {
    const pastDue = new Date(Date.now() - 2 * 60 * 60 * 1000);
    mockPrisma.reminder.findMany.mockResolvedValue([
      {
        id: "rem_1",
        userId: "adv_1",
        caseId: "case_1",
        title: "Filing Deadline",
        description: "Submit reply",
        reminderType: "DEADLINE",
        dueDate: pastDue,
        offsetDays: 1,
        case: { id: "case_1", caseCode: "L360-1", title: "Matter 1" },
      },
    ]);

    // Simulate race where another worker already claimed notifiedAt
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<void>) => {
      await cb({
        reminder: {
          updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        },
        notification: {
          create: mockPrisma.notification.create,
        },
      });
    });

    const { processDueReminders } = await import(
      "@/services/notifications/notification.service"
    );
    const count = await processDueReminders("adv_1");
    expect(count).toBe(0);
    expect(mockPrisma.notification.create).not.toHaveBeenCalled();
  });

  it("enforces recipientId ownership when marking a notification read", async () => {
    const { markNotificationRead } = await import(
      "@/services/notifications/notification.service"
    );
    await markNotificationRead("user_owner", "notif_123");

    expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "notif_123",
          recipientId: "user_owner",
        },
      })
    );
  });
});
