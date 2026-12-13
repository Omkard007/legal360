import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { getAdvocateClientDetail } from "@/services/clients/client.service";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CaseStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDateIST } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export default async function AdvocateClientDetailPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const user = await requirePortalPageUser("ADVOCATE");
  const { clientId } = await params;

  let detail;
  try {
    detail = await getAdvocateClientDetail(user.id, clientId);
  } catch {
    notFound();
  }

  const displayName =
    detail.contact?.fullName ??
    detail.contact?.linkedUser?.fullName ??
    "Client Record";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Client Profile"
        title={displayName}
        description={detail.contact?.email ?? ""}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-mono text-ink-muted">ACCOUNT STATUS</p>
              <div className="mt-1">
                {detail.contact?.linkedUser ? (
                  <Badge variant="success">Registered Client Account</Badge>
                ) : (
                  <Badge variant="default">Contact Record Only</Badge>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">PHONE</p>
              <p className="text-ink">{detail.contact?.phone || "—"}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">ADDRESS</p>
              <p className="text-ink">{detail.contact?.address || "—"}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-ink-muted">NOTES</p>
              <p className="text-ink-soft">{detail.contact?.notes || "—"}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">
              Assigned Cases ({detail.assignedCases.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {detail.assignedCases.length === 0 ? (
              <p className="text-sm text-ink-soft">
                This client is not currently assigned to any case.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {detail.assignedCases.map((a) => (
                  <div
                    key={a.case.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <Link
                        href={`/advocate/cases/${a.case.id}`}
                        className="font-bold text-sm text-ink hover:text-coral-ink"
                      >
                        {a.case.title}
                      </Link>
                      <p className="text-xs font-mono text-ink-muted">
                        {a.case.caseCode} · {a.case.courtName} · Updated{" "}
                        {formatDateIST(a.case.updatedAt)}
                      </p>
                    </div>
                    <CaseStatusBadge status={a.case.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
