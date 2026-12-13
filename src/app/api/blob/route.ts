import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { AuthorizationError, isRoleAllowed } from "@/lib/auth/rbac";
import { requireApiRole } from "@/lib/auth/session";
import { isRateLimited } from "@/lib/rate-limit";
import { getStorageDriver, UPLOAD_POLICIES } from "@/lib/storage/config";

export async function GET() {
  try {
    const user = await requireApiRole();
    return NextResponse.json(
      { driver: getStorageDriver(), userId: user.id },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Konfigurasi penyimpanan tidak valid." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json(
      { error: "Payload tidak valid." },
      { status: 400 },
    );
  }

  try {
    if (getStorageDriver() !== "vercel-blob") {
      return NextResponse.json(
        {
          error:
            "Endpoint Vercel Blob tidak aktif pada mode penyimpanan lokal.",
        },
        { status: 400 },
      );
    }

    const user =
      body.type === "blob.generate-client-token"
        ? await requireApiRole()
        : null;

    if (user && (await isRateLimited("blob-upload", user.id, 20))) {
      return NextResponse.json(
        { error: "Terlalu banyak unggahan. Coba lagi dalam satu menit." },
        { status: 429 },
      );
    }

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!user) {
          throw new AuthorizationError(401, "Sesi tidak valid.");
        }
        let scopeValue: unknown;
        try {
          scopeValue = clientPayload
            ? (JSON.parse(clientPayload) as { scope?: unknown }).scope
            : undefined;
        } catch {
          scopeValue = undefined;
        }
        if (scopeValue !== "item-photo") {
          throw new Error("Cakupan unggahan tidak valid.");
        }
        const policy = UPLOAD_POLICIES[scopeValue];
        if (!isRoleAllowed(user.role, policy.allowedRoles)) {
          throw new AuthorizationError(
            403,
            "Anda tidak berwenang mengunggah jenis berkas ini.",
          );
        }
        if (!/^items\/[a-z0-9._-]+$/.test(pathname))
          throw new Error("Lokasi foto tidak valid.");
        return {
          allowedContentTypes: [...policy.allowedMimeTypes],
          maximumSizeInBytes: policy.maxSizeBytes,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId: user.id, scope: scopeValue }),
        };
      },
      onUploadCompleted: async () => {
        // URL persistence is handled atomically inside entity service mutations.
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Gagal memproses unggahan.",
      },
      { status: 400 },
    );
  }
}
