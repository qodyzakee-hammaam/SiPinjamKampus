import { NextResponse } from "next/server";
import { AuthorizationError, isRoleAllowed } from "@/lib/auth/rbac";
import { requireApiRole } from "@/lib/auth/session";
import {
  getStorageDriver,
  isUploadScope,
  UPLOAD_POLICIES,
  verifyFileSignature,
} from "@/lib/storage/config";
import { saveLocalUpload } from "@/lib/storage/provider";

export async function POST(request: Request) {
  try {
    if (getStorageDriver() !== "local") {
      return NextResponse.json(
        { error: "Unggahan lokal tidak aktif di lingkungan produksi." },
        { status: 400 },
      );
    }

    const user = await requireApiRole();
    const formData = await request.formData();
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
        { error: "Anda tidak berwenang mengunggah jenis berkas ini." },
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
        { error: "Ukuran berkas harus antara 1 byte hingga 5 MB." },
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

    const stored = await saveLocalUpload(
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
    return NextResponse.json(
      { error: "Gagal menyimpan berkas unggahan." },
      { status: 500 },
    );
  }
}
