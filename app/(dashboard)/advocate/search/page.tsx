import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { PageHeader } from "@/components/shared/page-header";
import { LegalSearchWorkspace } from "@/components/search/legal-search-workspace";

export const dynamic = "force-dynamic";

export default async function AdvocateSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requirePortalPageUser("ADVOCATE");
  const params = await searchParams;

  const cases = await prisma.case.findMany({
    where: { advocateId: user.id },
    select: { id: true, caseCode: true, title: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Intelligent Search"
        title="Search Authorized Cases & Approved Documents"
        description="Keyword relevance search powered by MySQL FULLTEXT indexes across your authorized legal records."
      />
      <LegalSearchWorkspace initialQuery={params.q ?? ""} cases={cases} />
    </div>
  );
}
