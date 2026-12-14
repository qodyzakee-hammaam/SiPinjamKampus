import { NextResponse } from "next/server";
import { AuthorizationError, isRoleAllowed, roleNames } from "@/lib/auth/rbac";
import { requireApiRole } from "@/lib/auth/session";
import { isRateLimited, RateLimitUnavailableError } from "@/lib/rate-limit";
import {
  getStorageDriver,
  isUploadScope,
  UPLOAD_POLICIES,
  verifyFileSignature,
} from "@/lib/storage/config";
import { saveStoredFile } from "@/lib/storage/provider";

export async function GET(request: Request) {
  try {
    const user = await requireApiRole();
    const scopeParam = new URL(request.url).searchParams.get("scope");
    if (scopeParam !== null) {
      if (!isUploadScope(scopeParam)) {
        return NextResponse.json(
          { error: "Cakupan unggahan tidak valid." },
          { status: 400 },
        );
      }
      const policy = UPLOAD_POLICIES[scopeParam];
      if (!isRoleAllowed(user.role, policy.allowedRoles)) {
        return NextResponse.json(
          {
            error: `Sesi aktif Anda saat ini berperan ${roleNames[user.role]} dan tidak berwenang mengunggah jenis berkas ini. Muat ulang halaman atau masuk kembali dengan akun yang sesuai.`,
          },
          { status: 403 },
        );
      }
    }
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
  try {
    const user = await requireApiRole();
    if (await isRateLimited("blob-upload", user.id, 20)) {
      return NextResponse.json(
        { error: "Terlalu banyak unggahan. Coba lagi dalam satu menit." },
        { status: 429 },
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Payload unggahan harus berupa multipart/form-data." },
        { status: 400 },
      );
    }

    const scope = formData.get("scope");
    const file = formData.get("file");

    if (!isUploadScope(scope)) {
      return NextResponse.json(
        { error: "Cakupan unggahan tidak valid." },
        { status: 400 },
      );
    }

    const policy = UPLOAD_POLICIES[scope];
    if (!isRoleAllowed(user.role, policy.allowedRoles)) {
      return NextResponse.json(
        {
          error: `Sesi aktif Anda saat ini berperan ${roleNames[user.role]} dan tidak berwenang mengunggah jenis berkas ini. Muat ulang halaman atau masuk kembali dengan akun yang sesuai.`,
        },
        { status: 403 },
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Berkas wajib disertakan." },
        { status: 400 },
      );
    }

    if (!policy.allowedMimeTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Tipe berkas tidak didukung." },
        { status: 400 },
      );
    }

    if (file.size <= 0 || file.size > policy.maxSizeBytes) {
      return NextResponse.json(
        { error: "Ukuran berkas harus antara 1 byte hingga 4 MB." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!verifyFileSignature(buffer, file.type)) {
      return NextResponse.json(
        { error: "Isi berkas tidak sesuai dengan format yang diizinkan." },
        { status: 400 },
      );
    }

    const stored = await saveStoredFile(
      scope,
      file.name,
      file.type,
      buffer,
      user.id,
    );
    return NextResponse.json(stored, { status: 201 });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    if (error instanceof RateLimitUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Gagal menyimpan berkas unggahan." },
      { status: 500 },
    );
  }
}
