import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { listAdvocateHearings } from "@/services/tracking/hearing.service";
import { PageHeader } from "@/components/shared/page-header";
import { HearingsCalendar } from "@/components/tracking/hearings-calendar";

export const dynamic = "force-dynamic";

export default async function AdvocateHearingsPage() {
  const user = await requirePortalPageUser("ADVOCATE");
  const [hearings, cases] = await Promise.all([
    listAdvocateHearings(user.id),
    prisma.case.findMany({
      where: { advocateId: user.id },
      select: { id: true, caseCode: true, title: true, courtName: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Court Schedule"
        title="Hearings Calendar (IST)"
        description="Track court dates, hearing purposes, encrypted preparation notes, and automated reminders in Asia/Kolkata timezone."
      />
      <HearingsCalendar hearings={hearings} cases={cases} />
    </div>
  );
}
