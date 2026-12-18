import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuth = vi.fn();
const mockCurrentUser = vi.fn();

const mockPrisma = {
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
};

vi.mock("@clerk/nextjs/server", () => ({
  auth: mockAuth,
  currentUser: mockCurrentUser,
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

describe("Clerk <-> Prisma User Identity Synchronization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_configured";
    process.env.CLERK_SECRET_KEY = "sk_test_configured";
    process.env.DATABASE_URL = "mysql://localhost:3306/legal360_test";
  });

  it("preserves existing role, status, and onboarding state for matching Clerk ID", async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: "db_adv_1",
      clerkId: "user_adv_1",
      email: "adv@example.com",
      fullName: "Adv. Priya Rao",
      imageUrl: null,
      role: "ADVOCATE",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: { id: "ap_1", approvalStatus: "APPROVED" },
      clientProfile: null,
    });

    const { syncClerkUserIdentity } = await import("@/lib/auth/user-sync");
    const result = await syncClerkUserIdentity({
      clerkId: "user_adv_1",
      email: "adv@example.com",
      fullName: "Priya Rao",
      updateIdentityOnMatch: false,
    });

    expect(result.status).toBe("SYNCED");
    if (result.status === "SYNCED") {
      expect(result.user.role).toBe("ADVOCATE");
      expect(result.user.onboardingCompleted).toBe(true);
    }
    expect(mockPrisma.user.create).not.toHaveBeenCalled();
  });

  it("creates a non-privileged CLIENT record for a completely new Clerk user", async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(null) // by clerkId
      .mockResolvedValueOnce(null); // by email
    mockPrisma.user.create.mockResolvedValue({
      id: "db_new_1",
      clerkId: "user_new_1",
      email: "newuser@example.com",
      fullName: "New User",
      imageUrl: null,
      role: "CLIENT",
      accountStatus: "ACTIVE",
      onboardingCompleted: false,
      advocateProfile: null,
      clientProfile: null,
    });

    const { syncClerkUserIdentity } = await import("@/lib/auth/user-sync");
    const result = await syncClerkUserIdentity({
      clerkId: "user_new_1",
      email: "NewUser@Example.com",
      fullName: "New User",
    });

    expect(result.status).toBe("SYNCED");
    expect(mockPrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          clerkId: "user_new_1",
          email: "newuser@example.com",
          role: "CLIENT",
          accountStatus: "ACTIVE",
        }),
      })
    );
  });

  it("blocks automatic ownership transfer when email belongs to a different Clerk ID", async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(null) // by clerkId
      .mockResolvedValueOnce({
        id: "db_admin",
        clerkId: "user_real_admin",
      }); // by email

    const { syncClerkUserIdentity } = await import("@/lib/auth/user-sync");
    const result = await syncClerkUserIdentity({
      clerkId: "user_different_clerk",
      email: "admin@example.com",
      fullName: "Different Clerk",
    });

    expect(result.status).toBe("IDENTITY_CONFLICT");
    expect(mockPrisma.user.create).not.toHaveBeenCalled();
    expect(mockPrisma.user.update).not.toHaveBeenCalled();
  });

  it("recovers from concurrent creation P2002 by re-querying clerkId", async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(null) // initial clerkId check
      .mockResolvedValueOnce(null) // email check
      .mockResolvedValueOnce({
        // re-query after P2002
        id: "db_race_1",
        clerkId: "user_race_1",
        email: "race@example.com",
        fullName: "Race User",
        role: "CLIENT",
        accountStatus: "ACTIVE",
        onboardingCompleted: false,
        advocateProfile: null,
        clientProfile: null,
      });

    mockPrisma.user.create.mockRejectedValueOnce({ code: "P2002" });

    const { syncClerkUserIdentity } = await import("@/lib/auth/user-sync");
    const result = await syncClerkUserIdentity({
      clerkId: "user_race_1",
      email: "race@example.com",
      fullName: "Race User",
    });

    expect(result.status).toBe("SYNCED");
    if (result.status === "SYNCED") {
      expect(result.user.id).toBe("db_race_1");
    }
  });

  it("updates email cleanly on Clerk email change without overwriting role", async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({
        id: "db_adv_2",
        clerkId: "user_adv_2",
        email: "old@example.com",
        fullName: "Adv. Meera",
        imageUrl: null,
        role: "ADVOCATE",
        accountStatus: "ACTIVE",
        onboardingCompleted: true,
        advocateProfile: { id: "ap_2", approvalStatus: "APPROVED" },
        clientProfile: null,
      })
      .mockResolvedValueOnce(null); // new email not owned by anyone

    mockPrisma.user.update.mockResolvedValue({
      id: "db_adv_2",
      clerkId: "user_adv_2",
      email: "new@example.com",
      fullName: "Adv. Meera",
      imageUrl: null,
      role: "ADVOCATE",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: { id: "ap_2", approvalStatus: "APPROVED" },
      clientProfile: null,
    });

    const { syncClerkUserIdentity } = await import("@/lib/auth/user-sync");
    const result = await syncClerkUserIdentity({
      clerkId: "user_adv_2",
      email: "new@example.com",
      fullName: "Meera",
      updateIdentityOnMatch: true,
    });

    expect(result.status).toBe("SYNCED");
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          email: "new@example.com",
          fullName: "Adv. Meera",
          imageUrl: null,
        },
      })
    );
  });

  it("returns IDENTITY_CONFLICT from getAuthSessionState instead of DATABASE_UNAVAILABLE", async () => {
    mockAuth.mockResolvedValue({ userId: "user_new_clerk" });
    mockCurrentUser.mockResolvedValue({
      id: "user_new_clerk",
      firstName: "Test",
      lastName: "User",
      primaryEmailAddressId: "em_1",
      emailAddresses: [{ id: "em_1", emailAddress: "taken@example.com" }],
    });
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(null) // initial lookup in getAuthSessionState
      .mockResolvedValueOnce(null) // lookup in syncClerkUserIdentity
      .mockResolvedValueOnce({ id: "db_other", clerkId: "user_old_clerk" }); // email collision

    const { getAuthSessionState } = await import("@/lib/auth/guards");
    const state = await getAuthSessionState();

    expect(state).toMatchObject({
      status: "CONFIG_ERROR",
      reason: "IDENTITY_CONFLICT",
    });
  });

  it("returns DATABASE_UNAVAILABLE only on actual DB connectivity failures", async () => {
    mockAuth.mockResolvedValue({ userId: "user_db_down" });
    mockPrisma.user.findUnique.mockRejectedValueOnce({
      code: "P1001",
      message: "Can't reach database server",
    });

    const { getAuthSessionState } = await import("@/lib/auth/guards");
    const state = await getAuthSessionState();

    expect(state).toMatchObject({
      status: "CONFIG_ERROR",
      reason: "DATABASE_UNAVAILABLE",
    });
  });
});
