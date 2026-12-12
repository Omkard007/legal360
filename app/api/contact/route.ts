import { prisma } from "@/lib/db/prisma";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { contactFormSchema } from "@/lib/validation/tracking";
import { isDatabaseConfigured } from "@/lib/utils/env";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "anonymous";
    const limit = checkRateLimit(`contact:${ip}`, 5, 60 * 60 * 1000);
    if (!limit.allowed) {
      throw new AppError(
        "Too many inquiries submitted. Please try again later.",
        429,
        "RATE_LIMITED"
      );
    }

    const body = await req.json();
    const input = contactFormSchema.parse(body);

    if (isDatabaseConfigured()) {
      await prisma.auditLog.create({
        data: {
          action: "PUBLIC_CONTACT_INQUIRY",
          resourceType: "ContactInquiry",
          metadata: {
            roleInterest: input.roleInterest,
            organization: input.organization || null,
          },
        },
      });
    }

    return ok(
      {
        received: true,
        message:
          "Thank you for contacting Legal360. Your inquiry has been recorded.",
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
