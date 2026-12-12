import { notFound } from "next/navigation";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { getAdvocateCaseDetail } from "@/services/cases/case.service";
import { toDateInputValueIST } from "@/lib/utils/date";
import { PageHeader } from "@/components/shared/page-header";
import { CaseForm } from "@/components/cases/case-form";

export const dynamic = "force-dynamic";

export default async function EditCasePage({
  params,
}: {
  params: Promise<{ caseId: string }>;
}) {
  const user = await requirePortalPageUser("ADVOCATE");
  const { caseId } = await params;

  let detail;
  try {
    detail = await getAdvocateCaseDetail(caseId, user.id);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        eyebrow={`Edit Matter · ${detail.caseCode}`}
        title={detail.title}
        description="Update case status, court metadata, or private encrypted notes."
      />
      <CaseForm
        mode="edit"
        initialValues={{
          id: detail.id,
          officialCaseNumber: detail.officialCaseNumber,
          title: detail.title,
          caseType: detail.caseType,
          description: detail.description,
          courtName: detail.courtName,
          jurisdiction: detail.jurisdiction,
          filingDate: toDateInputValueIST(detail.filingDate),
          status: detail.status,
          priority: detail.priority,
          opposingParty: detail.opposingParty,
          privateNotes: detail.privateNotes,
        }}
      />
    </div>
  );
}
