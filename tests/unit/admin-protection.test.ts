import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPrisma = {
  user: {
    findUnique: vi.fn(),
    count: vi.fn(),
    update: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
};

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

describe("Admin Last-Account Protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks demoting the last active administrator", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "admin_1",
      role: "ADMIN",
      accountStatus: "ACTIVE",
    });
    mockPrisma.user.count.mockResolvedValue(1);

    const { updateAdminManagedUser } = await import(
      "@/services/admin/admin.service"
    );

    await expect(
      updateAdminManagedUser({
        adminUserId: "admin_other",
        targetUserId: "admin_1",
        role: "CLIENT",
      })
    ).rejects.toMatchObject({
      code: "LAST_ADMIN_PROTECTED",
      statusCode: 400,
    });
    expect(mockPrisma.user.update).not.toHaveBeenCalled();
  });

  it("blocks suspending the last active administrator", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "admin_1",
      role: "ADMIN",
      accountStatus: "ACTIVE",
    });
    mockPrisma.user.count.mockResolvedValue(1);

    const { updateAdminManagedUser } = await import(
      "@/services/admin/admin.service"
    );

    await expect(
      updateAdminManagedUser({
        adminUserId: "admin_other",
        targetUserId: "admin_1",
        accountStatus: "SUSPENDED",
      })
    ).rejects.toMatchObject({
      code: "LAST_ADMIN_PROTECTED",
      statusCode: 400,
    });
  });

  it("allows demoting an admin when another active admin exists", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "admin_2",
      role: "ADMIN",
      accountStatus: "ACTIVE",
    });
    mockPrisma.user.count.mockResolvedValue(2);
    mockPrisma.user.update.mockResolvedValue({
      id: "admin_2",
      role: "ADVOCATE",
      accountStatus: "ACTIVE",
    });

    const { updateAdminManagedUser } = await import(
      "@/services/admin/admin.service"
    );

    const updated = await updateAdminManagedUser({
      adminUserId: "admin_1",
      targetUserId: "admin_2",
      role: "ADVOCATE",
    });

    expect(updated.role).toBe("ADVOCATE");
    expect(mockPrisma.user.update).toHaveBeenCalledTimes(1);
  });
});
