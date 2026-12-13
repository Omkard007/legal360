import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { listAdvocateTimelineEvents } from "@/services/tracking/timeline.service";
import { PageHeader } from "@/components/shared/page-header";
import { TimelineManager } from "@/components/tracking/timeline-manager";

export const dynamic = "force-dynamic";

export default async function AdvocateTimelinePage() {
  const user = await requirePortalPageUser("ADVOCATE");
  const [events, cases] = await Promise.all([
    listAdvocateTimelineEvents(user.id),
    prisma.case.findMany({
      where: { advocateId: user.id },
      select: { id: true, caseCode: true, title: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Chronology"
        title="Case Timeline"
        description="Verified chronological milestones across your active cases. Unverified AI suggestions never appear here automatically."
      />
      <TimelineManager events={events} cases={cases} />
    </div>
  );
}
