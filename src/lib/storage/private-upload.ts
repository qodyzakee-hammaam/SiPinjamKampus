import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { AuthorizationError } from "@/lib/auth/rbac";
import { requireApiRole } from "@/lib/auth/session";
import { isRateLimited, RateLimitUnavailableError } from "@/lib/rate-limit";
import {
  getStorageDriver,
  getMimeTypeFromKey,
  UPLOAD_POLICIES,
  MAX_UPLOAD_SIZE_BYTES,
  verifyFileSignature,
} from "@/lib/storage/config";
import {
  loanDocumentOwner,
  loanDocumentReference,
} from "@/lib/storage/loan-document";
import { privateBlobToken, readPrivateBlob } from "@/lib/storage/private-blob";
import { handoverPhotoOwner, handoverPhotoReference } from "./handover-photo";

export async function handlePrivateUpload(
  request: Request,
  scope: "loan-document" | "handover-photo",
) {
  try {
    const user = await requireApiRole(...UPLOAD_POLICIES[scope].allowedRoles);
    const owner =
      scope === "loan-document" ? loanDocumentOwner : handoverPhotoOwner;
    const sign =
      scope === "loan-document"
        ? loanDocumentReference
        : handoverPhotoReference;
    if (getStorageDriver() !== "vercel-blob")
      return new Response(null, { status: 404 });
    const body: HandleUploadBody | { type: "verify"; pathname: string } =
      await request.json();
    const verify = body.type === "verify";
    if (!verify && body.type !== "blob.generate-client-token") {
      return new Response(null, { status: 400 });
    }
    if (
      await isRateLimited(verify ? "blob-verify" : "blob-upload", user.id, 20)
    ) {
      return Response.json(
        { error: "Terlalu banyak unggahan. Coba lagi dalam satu menit." },
        { status: 429 },
      );
    }
    if (verify) {
      if (owner(body.pathname) !== user.id)
        return new Response(null, { status: 403 });
      const contentType = getMimeTypeFromKey(body.pathname);
      const stream = await readPrivateBlob(body.pathname, contentType);
      if (!stream) return new Response(null, { status: 404 });
      const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      if (
        bytes.byteLength > MAX_UPLOAD_SIZE_BYTES ||
        !verifyFileSignature(bytes, contentType)
      )
        return new Response(null, { status: 422 });
      return Response.json({ url: sign(body.pathname) });
    }
    return Response.json(
      await handleUpload({
        request,
        body,
        token: privateBlobToken(),
        onBeforeGenerateToken: async (pathname) => {
          if (owner(pathname) !== user.id) {
            throw new AuthorizationError(403, "Lokasi berkas tidak diizinkan.");
          }
          return {
            allowedContentTypes: [getMimeTypeFromKey(pathname)],
            maximumSizeInBytes: MAX_UPLOAD_SIZE_BYTES,
            addRandomSuffix: false,
            allowOverwrite: false,
          };
        },
      }),
    );
  } catch (error) {
    if (error instanceof RateLimitUnavailableError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    return Response.json(
      { error: "Gagal memproses berkas." },
      { status: error instanceof AuthorizationError ? error.status : 400 },
    );
  }
}
