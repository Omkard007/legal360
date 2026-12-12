import { requireDocumentSharePermission } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { documentShareSchema } from "@/lib/validation/document";
import { shareDocumentWithClient } from "@/services/documents/document.service";

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;
    const body = await req.json();
    const input = documentShareSchema.parse(body);

    const { advocate } = await requireDocumentSharePermission(
      documentId,
      input.clientUserId
    );

    const share = await shareDocumentWithClient({
      documentId,
      advocateId: advocate.id,
      clientUserId: input.clientUserId,
      canDownload: input.canDownload,
      shareSummary: input.shareSummary,
      revoke: input.revoke,
    });

    return ok({ share, revoked: Boolean(input.revoke) });
  } catch (error) {
    return handleApiError(error);
  }
}
