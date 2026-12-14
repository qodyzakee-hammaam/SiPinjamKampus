"use client";

import {
  MAX_UPLOAD_SIZE_BYTES,
  type UploadScope,
  UPLOAD_POLICIES,
} from "@/lib/storage/config";

export async function uploadStorageFile(
  file: File,
  scope: UploadScope,
): Promise<string> {
  const policy = UPLOAD_POLICIES[scope];
  if (!policy.allowedMimeTypes.includes(file.type)) {
    throw new Error("Format berkas tidak didukung untuk unggahan ini.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new Error("Ukuran berkas harus antara 1 byte hingga 4 MB.");
  }

  const formData = new FormData();
  formData.set("scope", scope);
  formData.set("file", file);

  const response = await fetch("/api/blob", {
    method: "POST",
    body: formData,
  });
  const payload = (await response.json().catch(() => null)) as {
    url?: string;
    error?: string;
  } | null;
  if (!response.ok || !payload?.url) {
    throw new Error(payload?.error ?? "Gagal mengunggah berkas.");
  }
  return payload.url;
}
