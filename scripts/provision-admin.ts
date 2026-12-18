import { PrismaClient } from "@prisma/client";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const prisma = new PrismaClient();

function parseArg(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index !== -1 && process.argv[index + 1]) {
    return process.argv[index + 1].trim();
  }
  return undefined;
}

/**
 * Explicit CLI administrator provisioning script.
 * Requires a real Clerk user ID and email supplied via CLI flags or interactive prompt.
 * Never hardcodes administrator credentials.
 *
 * Usage:
 *   npm run admin:provision -- --clerk-id user_xxx --email admin@example.com --name "Platform Admin"
 */
async function main() {
  const rl = readline.createInterface({ input, output });

  try {
    const clerkId =
      parseArg("--clerk-id") ||
      process.env.ADMIN_PROVISION_CLERK_ID?.trim() ||
      (await rl.question("Enter Clerk User ID (user_...): ")).trim();

    const email =
      parseArg("--email") ||
      process.env.ADMIN_PROVISION_EMAIL?.trim() ||
      (await rl.question("Enter Administrator Email: ")).trim();

    const fullName =
      parseArg("--name") ||
      process.env.ADMIN_PROVISION_NAME?.trim() ||
      (await rl.question("Enter Administrator Full Name: ")).trim();

    if (!clerkId || !clerkId.startsWith("user_")) {
      throw new Error("A valid Clerk User ID starting with 'user_' is required.");
    }
    if (!email || !email.includes("@")) {
      throw new Error("A valid administrator email address is required.");
    }
    if (!fullName) {
      throw new Error("Administrator full name is required.");
    }

    const normalizedEmail = email.toLowerCase();

    const [existingByClerk, existingByEmail] = await Promise.all([
      prisma.user.findUnique({ where: { clerkId } }),
      prisma.user.findUnique({ where: { email: normalizedEmail } }),
    ]);

    if (existingByEmail && existingByEmail.clerkId !== clerkId) {
      throw new Error(
        `Email "${normalizedEmail}" is already associated with a different Clerk ID (${existingByEmail.clerkId}). Refusing to transfer account ownership.`
      );
    }

    if (existingByClerk && existingByClerk.email !== normalizedEmail) {
      throw new Error(
        `Clerk ID "${clerkId}" is already registered with a different email (${existingByClerk.email}). Supply the matching email to promote this account.`
      );
    }

    const user = await prisma.user.upsert({
      where: { clerkId },
      update: {
        email: normalizedEmail,
        fullName,
        role: "ADMIN",
        accountStatus: "ACTIVE",
        onboardingCompleted: true,
      },
      create: {
        clerkId,
        email: normalizedEmail,
        fullName,
        role: "ADMIN",
        accountStatus: "ACTIVE",
        onboardingCompleted: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "ADMIN_PROVISIONED_VIA_CLI",
        resourceType: "User",
        resourceId: user.id,
        metadata: { email: user.email },
      },
    });

    console.log(
      `Administrator provisioned successfully: ${user.fullName} (${user.email}) [ID: ${user.id}]`
    );
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Admin provisioning failed:", err.message);
  process.exit(1);
});
