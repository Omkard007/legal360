import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/utils/api-response";
import { isSupabaseConfigured } from "@/lib/utils/env";

function getSupabaseAdminClient(): {
  client: SupabaseClient;
  bucket: string;
} {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "Private document storage is not configured. Please set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_STORAGE_BUCKET.",
      503,
      "STORAGE_NOT_CONFIGURED"
    );
  }

  const rawUrl = process.env.SUPABASE_URL!.trim().replace(/^["']|["']$/g, "");
  let normalizedUrl = rawUrl;
  try {
    normalizedUrl = new URL(rawUrl).origin;
  } catch {
    throw new AppError(
      "SUPABASE_URL is invalid. Use your Supabase Project URL (https://<project-ref>.supabase.co).",
      503,
      "STORAGE_INVALID_URL"
    );
  }

  const client = createClient(
    normalizedUrl,
    process.env.SUPABASE_SERVICE_ROLE_KEY!.trim().replace(/^["']|["']$/g, ""),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  return {
    client,
    bucket: process.env.SUPABASE_STORAGE_BUCKET!.trim().replace(/^["']|["']$/g, ""),
  };
}

/**
 * Uploads a validated document buffer into the private Supabase Storage bucket.
 */
export async function uploadPrivateDocument(params: {
  storagePath: string;
  fileBuffer: Buffer;
  mimeType: string;
}): Promise<void> {
  const { client, bucket } = getSupabaseAdminClient();

  const { error } = await client.storage
    .from(bucket)
    .upload(params.storagePath, params.fileBuffer, {
      contentType: params.mimeType,
      upsert: false,
    });

  if (error) {
    console.error("[Legal360 Storage Upload Error]", error.message);
    throw new AppError(
      `Failed to store document in private storage: ${error.message}`,
      502,
      "STORAGE_UPLOAD_FAILED"
    );
  }
}

/**
 * Generates a short-lived signed download URL (default 120 seconds) after authorization.
 */
export async function createSignedDocumentUrl(
  storagePath: string,
  expiresInSeconds = 120,
  downloadFileName?: string
): Promise<string> {
  const { client, bucket } = getSupabaseAdminClient();

  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUrl(storagePath, expiresInSeconds, {
      ...(downloadFileName ? { download: downloadFileName } : {}),
    });

  if (error || !data?.signedUrl) {
    console.error("[Legal360 Signed URL Error]", error?.message ?? "No URL returned");
    throw new AppError(
      "Unable to generate secure download link.",
      502,
      "STORAGE_SIGNED_URL_FAILED"
    );
  }

  return data.signedUrl;
}

/**
 * Downloads raw document bytes on the server for authorized server-side PDF extraction.
 */
export async function downloadPrivateDocumentBytes(
  storagePath: string
): Promise<Uint8Array> {
  const { client, bucket } = getSupabaseAdminClient();

  const { data, error } = await client.storage
    .from(bucket)
    .download(storagePath);

  if (error || !data) {
    console.error("[Legal360 Storage Download Error]", error?.message ?? "No data");
    throw new AppError(
      "Unable to retrieve document from private storage.",
      502,
      "STORAGE_DOWNLOAD_FAILED"
    );
  }

  const arrayBuffer = await data.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Deletes a file object from the private Supabase Storage bucket.
 */
export async function deletePrivateDocumentObject(
  storagePath: string
): Promise<void> {
  const { client, bucket } = getSupabaseAdminClient();

  const { error } = await client.storage.from(bucket).remove([storagePath]);
  if (error) {
    console.error("[Legal360 Storage Delete Error]", error.message);
    throw new AppError(
      "Failed to delete file from private storage.",
      502,
      "STORAGE_DELETE_FAILED"
    );
  }
}
