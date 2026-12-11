"use client";

import { upload } from "@vercel/blob/client";
import {
  MAX_UPLOAD_SIZE_BYTES,
  sanitizeFilename,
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
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new Error("Ukuran berkas melebihi batas maksimum 5 MB.");
  }

  const modeResponse = await fetch("/api/blob", { method: "GET" });
  if (!modeResponse.ok) {
    throw new Error("Gagal memeriksa layanan penyimpanan berkas.");
  }
  const { driver } = (await modeResponse.json()) as {
    driver: "local" | "vercel-blob";
  };

  if (driver === "vercel-blob") {
    const pathname = `${policy.folder}/${sanitizeFilename(file.name)}`;
    const blob = await upload(pathname, file, {
      access: "public",
      handleUploadUrl: "/api/blob",
      clientPayload: JSON.stringify({ scope }),
    });
    return blob.url;
  }

  const formData = new FormData();
  formData.set("scope", scope);
  formData.set("file", file);

  const response = await fetch("/api/blob/local", {
    method: "POST",
    body: formData,
  });
  const payload = (await response.json().catch(() => null)) as
    | { url?: string; error?: string }
    | null;
  if (!response.ok || !payload?.url) {
    throw new Error(payload?.error ?? "Gagal mengunggah berkas.");
  }
  return payload.url;
}
