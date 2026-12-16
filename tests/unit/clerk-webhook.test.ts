import { beforeEach, describe, expect, it, vi } from "vitest";
import { Webhook } from "svix";

const mockHeaders = new Map<string, string>();

vi.mock("next/headers", () => ({
  headers: async () => ({
    get: (key: string) => mockHeaders.get(key.toLowerCase()) ?? null,
  }),
}));

const mockPrisma = {
  user: {
    upsert: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
};

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

function signPayload(secret: string, payload: string) {
  const wh = new Webhook(secret);
  const msgId = "msg_test_123";
  const timestamp = new Date();
  const sig = wh.sign(msgId, timestamp, payload);
  mockHeaders.clear();
  mockHeaders.set("svix-id", msgId);
  mockHeaders.set("svix-timestamp", String(Math.floor(timestamp.getTime() / 1000)));
  mockHeaders.set("svix-signature", sig);
}

describe("Clerk Webhook Synchronization", () => {
  const TEST_SECRET = "whsec_dGVzdF9zZWNyZXRfZm9yX3VuaXRfdGVzdGluZ18xMjM0";

  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.clear();
    process.env.CLERK_WEBHOOK_SIGNING_SECRET = TEST_SECRET;
  });

  it("rejects requests with missing Svix headers", async () => {
    const { POST } = await import("@/app/api/webhooks/clerk/route");
    const req = new Request("http://localhost/api/webhooks/clerk", {
      method: "POST",
      body: JSON.stringify({ type: "user.created", data: { id: "user_1" } }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects requests with invalid Svix signature", async () => {
    mockHeaders.set("svix-id", "msg_bad");
    mockHeaders.set("svix-timestamp", String(Math.floor(Date.now() / 1000)));
    mockHeaders.set("svix-signature", "v1,invalidsignature");

    const { POST } = await import("@/app/api/webhooks/clerk/route");
    const req = new Request("http://localhost/api/webhooks/clerk", {
      method: "POST",
      body: JSON.stringify({ type: "user.created", data: { id: "user_1" } }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("handles user.created idempotently without assigning ADMIN role", async () => {
    const body = JSON.stringify({
      type: "user.created",
      data: {
        id: "user_abc",
        first_name: "Aarav",
        last_name: "Mehta",
        primary_email_address_id: "em_1",
        email_addresses: [{ id: "em_1", email_address: "Aarav@Example.com" }],
        image_url: "https://img.example/avatar.png",
      },
    });
    signPayload(TEST_SECRET, body);

    const { POST } = await import("@/app/api/webhooks/clerk/route");
    const res = await POST(
      new Request("http://localhost/api/webhooks/clerk", {
        method: "POST",
        body,
      })
    );

    expect(res.status).toBe(200);
    expect(mockPrisma.user.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { clerkId: "user_abc" },
        create: expect.objectContaining({
          clerkId: "user_abc",
          email: "aarav@example.com",
          fullName: "Aarav Mehta",
          role: "CLIENT",
          accountStatus: "ACTIVE",
          onboardingCompleted: false,
        }),
      })
    );
  });

  it("handles Clerk Dashboard example user.created payload with empty email_addresses", async () => {
    const body = JSON.stringify({
      type: "user.created",
      data: {
        id: "user_2g7np7Hrk0SN6kj5EDMLDaKNL0S",
        first_name: "John",
        last_name: "Doe",
        email_addresses: [],
        image_url: "https://img.clerk.com/xxxxxx",
      },
    });
    signPayload(TEST_SECRET, body);

    const { POST } = await import("@/app/api/webhooks/clerk/route");
    const res = await POST(
      new Request("http://localhost/api/webhooks/clerk", {
        method: "POST",
        body,
      })
    );

    expect(res.status).toBe(200);
    expect(mockPrisma.user.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { clerkId: "user_2g7np7Hrk0SN6kj5EDMLDaKNL0S" },
        create: expect.objectContaining({
          clerkId: "user_2g7np7Hrk0SN6kj5EDMLDaKNL0S",
          email: "user_2g7np7Hrk0SN6kj5EDMLDaKNL0S@placeholder.clerk.local",
          fullName: "John Doe",
          role: "CLIENT",
          accountStatus: "ACTIVE",
        }),
      })
    );
  });

  it("handles user.updated without overwriting existing role or onboarding status", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "db_u1",
      clerkId: "user_adv",
      email: "old@example.com",
      fullName: "Adv. Priya Rao",
      imageUrl: null,
      role: "ADVOCATE",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
    });

    const body = JSON.stringify({
      type: "user.updated",
      data: {
        id: "user_adv",
        primary_email_address_id: "em_1",
        email_addresses: [{ id: "em_1", email_address: "new@example.com" }],
        image_url: "https://img.example/new.png",
      },
    });
    signPayload(TEST_SECRET, body);

    const { POST } = await import("@/app/api/webhooks/clerk/route");
    const res = await POST(
      new Request("http://localhost/api/webhooks/clerk", {
        method: "POST",
        body,
      })
    );

    expect(res.status).toBe(200);
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: "db_u1" },
      data: {
        email: "new@example.com",
        fullName: "Adv. Priya Rao",
        imageUrl: "https://img.example/new.png",
      },
    });
  });

  it("deactivates user on user.deleted and ignores duplicate delivery", async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({
        id: "db_u2",
        clerkId: "user_del",
        accountStatus: "ACTIVE",
      })
      .mockResolvedValueOnce({
        id: "db_u2",
        clerkId: "user_del",
        accountStatus: "DEACTIVATED",
      });

    const body = JSON.stringify({
      type: "user.deleted",
      data: { id: "user_del" },
    });

    const { POST } = await import("@/app/api/webhooks/clerk/route");

    signPayload(TEST_SECRET, body);
    const res1 = await POST(
      new Request("http://localhost/api/webhooks/clerk", {
        method: "POST",
        body,
      })
    );
    expect(res1.status).toBe(200);
    expect(mockPrisma.user.update).toHaveBeenCalledTimes(1);
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: "db_u2" },
      data: { accountStatus: "DEACTIVATED" },
    });

    signPayload(TEST_SECRET, body);
    const res2 = await POST(
      new Request("http://localhost/api/webhooks/clerk", {
        method: "POST",
        body,
      })
    );
    expect(res2.status).toBe(200);
    expect(mockPrisma.user.update).toHaveBeenCalledTimes(1);
  });
});
