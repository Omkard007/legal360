import { requireDocumentAccess } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/auth/audit";
import { createSignedDocumentUrl } from "@/lib/storage/supabase";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

/**
 * Generates a short-lived signed storage URL strictly after verifying ownership or active DocumentShare.
 */
export async function GET(req: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;
    const access = await requireDocumentAccess(documentId);

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") === "download" ? "download" : "preview";

    if (
      access.accessMode === "CLIENT" &&
      mode === "download" &&
      !access.share?.canDownload
    ) {
      throw new AppError(
        "Download permission has not been granted for this document.",
        403,
        "DOWNLOAD_NOT_PERMITTED"
      );
    }

    const signedUrl = await createSignedDocumentUrl(
      access.document.storagePath,
      120,
      mode === "download" ? access.document.originalFileName : undefined
    );

    await recordAuditLog({
      actorId: access.user.id,
      action: mode === "download" ? "DOCUMENT_DOWNLOADED" : "DOCUMENT_PREVIEWED",
      resourceType: "Document",
      resourceId: access.document.id,
    });

    return ok({
      signedUrl,
      expiresInSeconds: 120,
      mimeType: access.document.mimeType,
      fileName: access.document.originalFileName,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
