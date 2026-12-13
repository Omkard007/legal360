import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { processDueReminders } from "@/services/notifications/notification.service";
import { listUserReminders } from "@/services/tracking/reminder.service";
import { PageHeader } from "@/components/shared/page-header";
import { RemindersManager } from "@/components/tracking/reminders-manager";

export const dynamic = "force-dynamic";

export default async function AdvocateRemindersPage() {
  const user = await requirePortalPageUser("ADVOCATE");
  await processDueReminders(user.id);

  const [reminders, cases] = await Promise.all([
    listUserReminders(user.id),
    prisma.case.findMany({
      where: { advocateId: user.id },
      select: { id: true, caseCode: true, title: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Deadlines"
        title="Reminders & Follow-Ups"
        description="Configure deadline alerts with same-day, 1-day, 3-day, or 7-day notification offsets in IST."
      />
      <RemindersManager reminders={reminders} cases={cases} />
    </div>
  );
}
