import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requirePortalPageUser } from "@/lib/auth/page-guard";
import { getAdvocateCaseDetail } from "@/services/cases/case.service";
import { findRelevantAuthorizedCases } from "@/services/search/search.service";
import { CaseDetailWorkspace } from "@/components/cases/case-detail-workspace";

export const dynamic = "force-dynamic";

export default async function AdvocateCaseDetailPage({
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

  const [registeredClients, similarCases] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: "CLIENT",
        accountStatus: "ACTIVE",
        onboardingCompleted: true,
      },
      select: { id: true, fullName: true, email: true },
      orderBy: { fullName: "asc" },
      take: 100,
    }),
    findRelevantAuthorizedCases(user.id, caseId).catch(() => []),
  ]);

  return (
    <CaseDetailWorkspace
      detail={detail}
      availableClients={registeredClients}
      similarCases={similarCases}
    />
  );
}
