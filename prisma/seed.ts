import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Optional development-only seed script using realistic fictional Indian legal cases.
 * Associates seeded records strictly with explicitly configured development Clerk IDs
 * or creates isolated demo identities prefixed with "seed_dev_".
 * Never run against production databases.
 */
async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seed script must not be executed in production.");
  }

  const advocateClerkId =
    process.env.DEV_SEED_ADVOCATE_CLERK_ID?.trim() || "seed_dev_advocate_01";
  const clientClerkId =
    process.env.DEV_SEED_CLIENT_CLERK_ID?.trim() || "seed_dev_client_01";

  const advocate = await prisma.user.upsert({
    where: { clerkId: advocateClerkId },
    update: {},
    create: {
      clerkId: advocateClerkId,
      email: "adv.mehta.demo@legal360.local",
      fullName: "Adv. Rajeshwar Mehta",
      role: "ADVOCATE",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      advocateProfile: {
        create: {
          barCouncilNumber: "DEMO/MAH/1042/2016",
          practiceArea: "Civil, Property & Commercial Disputes",
          experience: 10,
          contactInformation: "+91 98000 11223",
          officeAddress: "Chambers 402, Fort Law Complex, Mumbai",
          approvalStatus: "APPROVED",
          approvedAt: new Date(),
        },
      },
    },
  });

  const client = await prisma.user.upsert({
    where: { clerkId: clientClerkId },
    update: {},
    create: {
      clerkId: clientClerkId,
      email: "client.kulkarni.demo@legal360.local",
      fullName: "Ananya Kulkarni",
      role: "CLIENT",
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      clientProfile: {
        create: {
          contactInformation: "+91 98000 44556",
          address: "Shivajinagar, Pune 411005",
        },
      },
    },
  });

  const demoCases = [
    {
      caseCode: "L360-2026-DEMO01",
      officialCaseNumber: "CS(COMM) 218/2026",
      title: "Kulkarni Logistics Pvt. Ltd. v. Western Freight Carriers",
      caseType: "CORPORATE" as const,
      description:
        "Commercial breach of contract dispute concerning delayed interstate freight deliveries and liquidated damages.",
      courtName: "High Court of Bombay",
      jurisdiction: "Commercial Division, Mumbai",
      filingDate: new Date("2026-07-14T00:00:00.000Z"),
      status: "ACTIVE" as const,
      priority: "HIGH" as const,
      opposingParty: "Western Freight Carriers LLP",
    },
    {
      caseCode: "L360-2026-DEMO02",
      officialCaseNumber: "R.C.S. 409/2026",
      title: "Ananya Kulkarni v. Greenview Co-operative Housing Society",
      caseType: "PROPERTY" as const,
      description:
        "Civil suit seeking declaration of title and permanent injunction against unauthorized structural alteration.",
      courtName: "Civil Judge Senior Division, Pune",
      jurisdiction: "Pune Civil Jurisdiction",
      filingDate: new Date("2026-09-02T00:00:00.000Z"),
      status: "PENDING" as const,
      priority: "MEDIUM" as const,
      opposingParty: "Greenview Co-operative Housing Society",
    },
    {
      caseCode: "L360-2026-DEMO03",
      officialCaseNumber: "CC/112/2026",
      title: "Desai v. Zenith Home Appliances Ltd.",
      caseType: "CONSUMER" as const,
      description:
        "Consumer complaint alleging deficiency in warranty service and seeking replacement with compensation.",
      courtName: "District Consumer Disputes Redressal Commission, Mumbai",
      jurisdiction: "Consumer Protection Act, 2019",
      filingDate: new Date("2026-05-19T00:00:00.000Z"),
      status: "CLOSED" as const,
      priority: "LOW" as const,
      opposingParty: "Zenith Home Appliances Ltd.",
    },
  ];

  for (const item of demoCases) {
    const c = await prisma.case.upsert({
      where: { caseCode: item.caseCode },
      update: {},
      create: {
        ...item,
        advocateId: advocate.id,
      },
    });

    const existingIndex = await prisma.caseSearchIndex.findFirst({
      where: { caseId: c.id, documentId: null },
    });
    if (!existingIndex) {
      await prisma.caseSearchIndex.create({
        data: {
          caseId: c.id,
          advocateId: advocate.id,
          title: c.title,
          caseNumber: c.officialCaseNumber ?? c.caseCode,
          courtName: c.courtName,
          caseType: c.caseType,
          caseStatus: c.status,
          searchableContent: c.description,
        },
      });
    }
  }

  const primaryCase = await prisma.case.findUnique({
    where: { caseCode: "L360-2026-DEMO01" },
  });

  if (primaryCase) {
    await prisma.caseClient.upsert({
      where: {
        caseId_clientUserId: {
          caseId: primaryCase.id,
          clientUserId: client.id,
        },
      },
      update: {},
      create: {
        caseId: primaryCase.id,
        clientUserId: client.id,
        assignedBy: advocate.id,
      },
    });

    const existingHearing = await prisma.hearing.findFirst({
      where: { caseId: primaryCase.id },
    });
    if (!existingHearing) {
      await prisma.hearing.create({
        data: {
          caseId: primaryCase.id,
          createdBy: advocate.id,
          courtName: primaryCase.courtName,
          hearingDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
          hearingTime: "11:00",
          purpose: "Hearing on Interim Application for Disclosure",
          status: "SCHEDULED",
          visibleToClient: true,
        },
      });
    }

    await prisma.notification.create({
      data: {
        recipientId: advocate.id,
        type: "HEARING_REMINDER",
        title: `[${primaryCase.caseCode}] Upcoming Hearing`,
        message: "Hearing on Interim Application scheduled in 5 days.",
        targetUrl: `/advocate/cases/${primaryCase.id}`,
      },
    });
  }

  console.log("Development demo records seeded successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
