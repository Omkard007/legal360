import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { listClientHearings } from "@/services/tracking/hearing.service";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { HearingStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateIST } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export default async function ClientHearingsPage() {
  const user = await requirePortalPageUser("CLIENT");
  const hearings = await listClientHearings(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Court Schedule"
        title="Upcoming & Past Hearings (IST)"
        description="Hearings scheduled for your assigned legal matters."
      />

      {hearings.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No hearings scheduled"
          description="Hearings published to your client view will appear here."
        />
      ) : (
        <div className="space-y-3">
          {hearings.map((h) => (
            <Card key={h.id}>
              <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-coral-ink">
                      {formatDateIST(h.hearingDate)}
                      {h.hearingTime ? ` · ${h.hearingTime} IST` : ""}
                    </span>
                    <HearingStatusBadge status={h.status} />
                  </div>
                  <p className="font-bold text-sm text-ink">{h.purpose}</p>
                  <p className="text-xs text-ink-soft">
                    <Link
                      href={`/client/cases/${h.case.id}`}
                      className="font-mono underline underline-offset-2"
                    >
                      {h.case.caseCode}
                    </Link>{" "}
                    · {h.courtName}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
