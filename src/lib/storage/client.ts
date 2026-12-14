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
  const { driver, userId } = (await modeResponse.json()) as {
    driver: "local" | "vercel-blob";
    userId: string;
  };

  if (driver === "vercel-blob") {
    if (scope !== "item-photo") {
      const pathname = `${policy.folder}/${userId}/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
      const endpoint =
        scope === "loan-document"
          ? "/api/blob/document"
          : "/api/blob/handover-photo";
      await upload(pathname, file, {
        access: "private",
        handleUploadUrl: endpoint,
      });
      const verified = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "verify", pathname }),
      });
      if (!verified.ok) {
        const payload = (await verified.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(payload?.error ?? "Verifikasi berkas gagal.");
      }
      return (await verified.json()).url;
    }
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
  const payload = (await response.json().catch(() => null)) as {
    url?: string;
    error?: string;
  } | null;
  if (!response.ok || !payload?.url) {
    throw new Error(payload?.error ?? "Gagal mengunggah berkas.");
  }
  return payload.url;
}
