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
  type: "user.created" | "user.updated" | "user.deleted" | string;
  data: {
    id?: string;
    email_addresses?: ClerkWebhookEmail[];
    primary_email_address_id?: string | null;
    first_name?: string | null;
    last_name?: string | null;
    image_url?: string | null;
  };
}

function extractPrimaryEmail(
  emails: ClerkWebhookEmail[] | undefined,
  primaryId: string | null | undefined
): string | null {
  if (!emails || emails.length === 0) return null;
  const matched = primaryId
    ? emails.find((e) => e.id === primaryId)?.email_address
    : undefined;
  return (matched ?? emails[0]?.email_address ?? null)?.toLowerCase() ?? null;
}

function deriveFullName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  email: string
): string {
  const combined = [firstName, lastName].filter(Boolean).join(" ").trim();
  return combined || email.split("@")[0] || "Legal360 User";
}

/**
 * Verified Clerk webhook endpoint using Svix signature validation against raw request body.
 * Operations are idempotent and never overwrite existing roles, permissions, or approval status.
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

  const clerkId = event.data?.id;
  if (!clerkId) {
    return NextResponse.json(
      { error: "Webhook payload missing user identifier." },
      { status: 400 }
    );
  }

  try {
    if (event.type === "user.created") {
      const resolvedEmail =
        extractPrimaryEmail(
          event.data.email_addresses,
          event.data.primary_email_address_id
        ) ?? `${clerkId}@placeholder.clerk.local`;

      const fullName = deriveFullName(
        event.data.first_name,
        event.data.last_name,
        resolvedEmail
      );

      // Idempotent upsert: preserves existing role, accountStatus, and approvalStatus
      await prisma.user.upsert({
        where: { clerkId },
        update: {
          email: resolvedEmail,
          imageUrl: event.data.image_url ?? undefined,
        },
        create: {
          clerkId,
          email: resolvedEmail,
          fullName,
          imageUrl: event.data.image_url ?? null,
          role: "CLIENT",
          accountStatus: "ACTIVE",
          onboardingCompleted: false,
        },
      });
    } else if (event.type === "user.updated") {
      const normalizedEmail = extractPrimaryEmail(
        event.data.email_addresses,
        event.data.primary_email_address_id
      );

      const existing = await prisma.user.findUnique({
        where: { clerkId },
      });

      if (existing) {
        const nextEmail = normalizedEmail ?? existing.email;
        const derivedName = deriveFullName(
          event.data.first_name,
          event.data.last_name,
          nextEmail
        );

        // Synchronize identity-related fields only; NEVER overwrite role or approval status
        await prisma.user.update({
          where: { id: existing.id },
          data: {
            email: nextEmail,
            fullName: existing.onboardingCompleted ? existing.fullName : derivedName,
            imageUrl:
              event.data.image_url !== undefined
                ? event.data.image_url
                : existing.imageUrl,
          },
        });
      } else {
        const fallbackEmail =
          normalizedEmail ?? `${clerkId}@placeholder.clerk.local`;
        await prisma.user.upsert({
          where: { clerkId },
          update: {},
          create: {
            clerkId,
            email: fallbackEmail,
            fullName: deriveFullName(
              event.data.first_name,
              event.data.last_name,
              fallbackEmail
            ),
            imageUrl: event.data.image_url ?? null,
            role: "CLIENT",
            accountStatus: "ACTIVE",
            onboardingCompleted: false,
          },
        });
      }
    } else if (event.type === "user.deleted") {
      const existing = await prisma.user.findUnique({ where: { clerkId } });
      if (existing && existing.accountStatus !== "DEACTIVATED") {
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
