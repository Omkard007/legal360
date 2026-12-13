import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuth = vi.fn();
const mockCurrentUser = vi.fn();

const mockPrisma = {
  user: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
  },
  case: {
    findUnique: vi.fn(),
  },
  caseClient: {
    findUnique: vi.fn(),
  },
  document: {
    findFirst: vi.fn(),
  },
  documentShare: {
    findFirst: vi.fn(),
  },
};

vi.mock("@clerk/nextjs/server", () => ({
  auth: mockAuth,
  currentUser: mockCurrentUser,
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

describe("Server Authorization & Cross-Account Isolation Guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_configured";
    process.env.CLERK_SECRET_KEY = "sk_test_configured";
    process.env.DATABASE_URL = "mysql://localhost:3306/legal360_test";
  });

  it("blocks a pending advocate from using approved advocate functionality", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_adv_pending" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u_adv_pending",
      clerkId: "clerk_adv_pending",
      email: "pending@example.com",
      fullName: "Pending Advocate",
      imageUrl: null,
      role: "ADVOCATE",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: {
        id: "ap_1",
        barCouncilNumber: "MAH/999/2026",
        practiceArea: "Civil",
        experience: 2,
        contactInformation: "9999999999",
        officeAddress: null,
        approvalStatus: "PENDING",
        rejectionReason: null,
      },
      clientProfile: null,
    });

    const { requireApprovedAdvocate } = await import("@/lib/auth/guards");
    await expect(requireApprovedAdvocate()).rejects.toMatchObject({
      code: "ADVOCATE_APPROVAL_REQUIRED",
      statusCode: 403,
    });
  });

  it("blocks a suspended account from accessing protected resources", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_suspended" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u_susp",
      clerkId: "clerk_suspended",
      email: "suspended@example.com",
      fullName: "Suspended User",
      imageUrl: null,
      role: "CLIENT",
      accountStatus: "SUSPENDED",
      onboardingCompleted: true,
      advocateProfile: null,
      clientProfile: null,
    });

    const { requireActiveAccount } = await import("@/lib/auth/guards");
    await expect(requireActiveAccount()).rejects.toMatchObject({
      code: "ACCOUNT_SUSPENDED",
      statusCode: 403,
    });
  });

  it("prevents an advocate from accessing another advocate's private case", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_adv_1" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u_adv_1",
      clerkId: "clerk_adv_1",
      email: "adv1@example.com",
      fullName: "Advocate One",
      imageUrl: null,
      role: "ADVOCATE",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: {
        id: "ap_1",
        barCouncilNumber: "MAH/101/2020",
        practiceArea: "Civil",
        experience: 6,
        contactInformation: "9999999999",
        officeAddress: null,
        approvalStatus: "APPROVED",
        rejectionReason: null,
      },
      clientProfile: null,
    });
    mockPrisma.case.findUnique.mockResolvedValue({
      id: "case_other",
      advocateId: "u_adv_2",
    });

    const { requireCaseOwnership } = await import("@/lib/auth/guards");
    await expect(requireCaseOwnership("case_other")).rejects.toMatchObject({
      code: "FORBIDDEN",
      statusCode: 403,
    });
  });

  it("prevents a client from accessing an unassigned case", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_client_1" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u_client_1",
      clerkId: "clerk_client_1",
      email: "client1@example.com",
      fullName: "Client One",
      imageUrl: null,
      role: "CLIENT",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: null,
      clientProfile: { id: "cp_1", contactInformation: "9999", address: null },
    });
    mockPrisma.caseClient.findUnique.mockResolvedValue(null);

    const { requireCaseAccess } = await import("@/lib/auth/guards");
    await expect(requireCaseAccess("case_private")).rejects.toMatchObject({
      code: "FORBIDDEN",
      statusCode: 403,
    });
  });

  it("prevents a client from accessing an unshared document even on an assigned case", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_client_1" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u_client_1",
      clerkId: "clerk_client_1",
      email: "client1@example.com",
      fullName: "Client One",
      imageUrl: null,
      role: "CLIENT",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: null,
      clientProfile: { id: "cp_1", contactInformation: "9999", address: null },
    });
    mockPrisma.document.findFirst.mockResolvedValue({
      id: "doc_1",
      caseId: "case_1",
      case: { id: "case_1", advocateId: "u_adv_1" },
    });
    mockPrisma.caseClient.findUnique.mockResolvedValue({
      id: "cc_1",
      caseId: "case_1",
      clientUserId: "u_client_1",
    });
    mockPrisma.documentShare.findFirst.mockResolvedValue(null);

    const { requireDocumentAccess } = await import("@/lib/auth/guards");
    await expect(requireDocumentAccess("doc_1")).rejects.toMatchObject({
      code: "FORBIDDEN",
      statusCode: 403,
    });
  });

  it("prevents non-admin users from accessing ADMIN-only routes", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_client_1" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u_client_1",
      clerkId: "clerk_client_1",
      email: "client1@example.com",
      fullName: "Client One",
      imageUrl: null,
      role: "CLIENT",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: null,
      clientProfile: null,
    });

    const { requireRole } = await import("@/lib/auth/guards");
    await expect(requireRole("ADMIN")).rejects.toMatchObject({
      code: "FORBIDDEN",
      statusCode: 403,
    });
  });
});
