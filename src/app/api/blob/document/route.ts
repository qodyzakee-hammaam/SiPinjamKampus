import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { AuthorizationError } from "@/lib/auth/rbac";
import { requireApiRole } from "@/lib/auth/session";
import {
  getStorageDriver,
  MAX_UPLOAD_SIZE_BYTES,
  verifyFileSignature,
} from "@/lib/storage/config";
import {
  loanDocumentOwner,
  loanDocumentReference,
} from "@/lib/storage/loan-document";
import { privateBlobToken, readPrivatePdf } from "@/lib/storage/private-blob";

export async function POST(request: Request) {
  try {
    const user = await requireApiRole();
    if (getStorageDriver() !== "vercel-blob")
      return new Response(null, { status: 404 });
    const body: HandleUploadBody | { type: "verify"; pathname: string } =
      await request.json();
    if (body.type === "verify") {
      if (loanDocumentOwner(body.pathname) !== user.id)
        return new Response(null, { status: 403 });
      const stream = await readPrivatePdf(body.pathname);
      if (!stream) return new Response(null, { status: 404 });
      const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      if (!verifyFileSignature(bytes, "application/pdf"))
        return new Response(null, { status: 422 });
      return Response.json({ url: loanDocumentReference(body.pathname) });
    }
    if (body.type !== "blob.generate-client-token")
      return new Response(null, { status: 400 });
    return Response.json(
      await handleUpload({
        request,
        body,
        token: privateBlobToken(),
        onBeforeGenerateToken: async (pathname) => {
          if (loanDocumentOwner(pathname) !== user.id) {
            throw new AuthorizationError(
              403,
              "Lokasi dokumen tidak diizinkan.",
            );
          }
          return {
            allowedContentTypes: ["application/pdf"],
            maximumSizeInBytes: MAX_UPLOAD_SIZE_BYTES,
            addRandomSuffix: false,
            allowOverwrite: false,
          };
        },
      }),
    );
  } catch (error) {
    return Response.json(
      { error: "Gagal memproses dokumen." },
      { status: error instanceof AuthorizationError ? error.status : 400 },
    );
  }
}
