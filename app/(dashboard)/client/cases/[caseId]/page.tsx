import { notFound } from "next/navigation";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { getClientCaseDetail } from "@/services/cases/case.service";
import { PageHeader } from "@/components/shared/page-header";
import {
  CaseStatusBadge,
  HearingStatusBadge,
} from "@/components/shared/status-badge";
import { ClientDocumentsList } from "@/components/clients/client-documents-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateIST } from "@/lib/utils/date";
import { CASE_TYPE_LABELS } from "@/types";

export const dynamic = "force-dynamic";

export default async function ClientCaseDetailPage({
  params,
}: {
  params: Promise<{ caseId: string }>;
}) {
  const user = await requirePortalPageUser("CLIENT");
  const { caseId } = await params;

  let data;
  try {
    data = await getClientCaseDetail(caseId, user.id);
  } catch {
    notFound();
  }

  const { caseRecord, permittedDocuments } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Matter · ${caseRecord.caseCode}`}
        title={caseRecord.title}
        description={`${CASE_TYPE_LABELS[caseRecord.caseType]} · ${caseRecord.courtName}`}
        actions={<CaseStatusBadge status={caseRecord.status} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Case Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-ink-soft leading-relaxed">
              {caseRecord.description}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-line">
              <div>
                <p className="text-xs font-mono text-ink-muted">ADVOCATE</p>
                <p className="font-semibold text-ink">
                  {caseRecord.advocate.fullName}
                </p>
              </div>
              <div>
                <p className="text-xs font-mono text-ink-muted">FILING DATE</p>
                <p className="font-semibold text-ink">
                  {formatDateIST(caseRecord.filingDate)}
                </p>
              </div>
              <div>
                <p className="text-xs font-mono text-ink-muted">
                  OFFICIAL CASE NO.
                </p>
                <p className="font-mono text-ink">
                  {caseRecord.officialCaseNumber || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-mono text-ink-muted">JURISDICTION</p>
                <p className="text-ink">{caseRecord.jurisdiction || "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">
              Hearings ({caseRecord.hearings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {caseRecord.hearings.length === 0 ? (
              <p className="text-sm text-ink-soft">
                No upcoming hearings published.
              </p>
            ) : (
              <div className="space-y-3">
                {caseRecord.hearings.map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-[10px] border border-line bg-paper/60 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-coral-ink">
                        {formatDateIST(h.hearingDate)}
                        {h.hearingTime ? ` · ${h.hearingTime} IST` : ""}
                      </span>
                      <HearingStatusBadge status={h.status} />
                    </div>
                    <p className="font-semibold text-sm text-ink">{h.purpose}</p>
                    <p className="text-xs text-ink-muted">{h.courtName}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Shared Documents</h2>
        <ClientDocumentsList
          documents={permittedDocuments.map((p) => ({
            ...p.document,
            canDownload: p.canDownload,
          }))}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Verified Case Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          {caseRecord.timelineEvents.length === 0 ? (
            <p className="text-sm text-ink-soft">
              No timeline events have been published to your view yet.
            </p>
          ) : (
            <div className="relative pl-6 border-l-2 border-line space-y-5">
              {caseRecord.timelineEvents.map((ev) => (
                <div key={ev.id} className="relative">
                  <span className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-coral border-2 border-card" />
                  <p className="font-mono text-xs font-bold text-coral-ink">
                    {formatDateIST(ev.eventDate)} · {ev.category}
                  </p>
                  <p className="font-bold text-sm text-ink mt-0.5">
                    {ev.title}
                  </p>
                  <p className="text-sm text-ink-soft">{ev.description}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
