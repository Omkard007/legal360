import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { prisma } from "@/lib/db/prisma";
import { recordAuditLog } from "@/lib/auth/audit";

interface ClerkWebhookEmail {
  id: string;
  email_address: string;
}

interface ClerkWebhookUserEvent {
  type: "user.created" | "user.updated" | "user.deleted";
  data: {
    id: string;
    email_addresses?: ClerkWebhookEmail[];
    primary_email_address_id?: string | null;
    first_name?: string | null;
    last_name?: string | null;
    image_url?: string | null;
  };
}

/**
 * Verified Clerk webhook endpoint using Svix signature validation against raw request body.
 * Operations are idempotent and never overwrite existing roles or advocate approval status.
 */
export async function POST(req: Request) {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET?.trim();
  if (!signingSecret) {
    return NextResponse.json(
      { error: "Webhook signing secret is not configured." },
      { status: 503 }
    );
  }

  const headerStore = await headers();
  const svixId = headerStore.get("svix-id");
  const svixTimestamp = headerStore.get("svix-timestamp");
  const svixSignature = headerStore.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing Svix verification headers." },
      { status: 400 }
    );
  }

  const rawBody = await req.text();
  const wh = new Webhook(signingSecret);

  let event: ClerkWebhookUserEvent;
  try {
    event = wh.verify(rawBody, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkWebhookUserEvent;
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  try {
    if (event.type === "user.created" || event.type === "user.updated") {
      const clerkId = event.data.id;
      const emails = event.data.email_addresses ?? [];
      const primaryEmail =
        emails.find((e) => e.id === event.data.primary_email_address_id)
          ?.email_address ?? emails[0]?.email_address;

      if (!primaryEmail) {
        return NextResponse.json({ received: true });
      }

      const normalizedEmail = primaryEmail.toLowerCase();
      const fullName =
        [event.data.first_name, event.data.last_name]
          .filter(Boolean)
          .join(" ")
          .trim() ||
        normalizedEmail.split("@")[0] ||
        "Legal360 User";

      const existing = await prisma.user.findUnique({
        where: { clerkId },
      });

      if (existing) {
        // Update profile fields only; NEVER overwrite role, accountStatus, or approvalStatus
        await prisma.user.update({
          where: { id: existing.id },
          data: {
            email: normalizedEmail,
            fullName: existing.onboardingCompleted ? existing.fullName : fullName,
            imageUrl: event.data.image_url ?? existing.imageUrl,
          },
        });
      } else {
        await prisma.user.upsert({
          where: { clerkId },
          update: {},
          create: {
            clerkId,
            email: normalizedEmail,
            fullName,
            imageUrl: event.data.image_url ?? null,
            role: "CLIENT",
            accountStatus: "ACTIVE",
            onboardingCompleted: false,
          },
        });
      }
    } else if (event.type === "user.deleted") {
      const clerkId = event.data.id;
      const existing = await prisma.user.findUnique({ where: { clerkId } });
      if (existing) {
        await prisma.user.update({
          where: { id: existing.id },
          data: { accountStatus: "DEACTIVATED" },
        });
        await recordAuditLog({
          actorId: existing.id,
          action: "USER_DEACTIVATED_VIA_WEBHOOK",
          resourceType: "User",
          resourceId: existing.id,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error(
      "[Legal360 Webhook Error]",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Failed to process webhook." },
      { status: 500 }
    );
  }
}
