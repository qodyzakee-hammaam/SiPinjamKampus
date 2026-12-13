import { randomUUID } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { loanDocumentReference } from "@/lib/storage/loan-document";
import { handoverPhotoReference } from "./handover-photo";
import {
  getMimeTypeFromKey,
  getStorageDriver,
  sanitizeFilename,
  type UploadScope,
  UPLOAD_POLICIES,
} from "@/lib/storage/config";

export interface StoredObject {
  key: string;
  url: string;
  contentType: string;
  size: number;
}

function getLocalUploadRoot(): string {
  const dir = process.env.UPLOAD_DIR ?? "./uploads";
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), dir);
}

function resolveLocalKey(key: string): string {
  const root = getLocalUploadRoot();
  const normalized = key.replace(/^\/+/, "");
  const fullPath = path.resolve(/* turbopackIgnore: true */ root, normalized);
  if (fullPath !== root && !fullPath.startsWith(`${root}${path.sep}`)) {
    throw new Error("Path berkas tidak valid.");
  }
  return fullPath;
}

export async function saveLocalUpload(
  scope: UploadScope,
  originalName: string,
  contentType: string,
  data: Buffer,
  userId: string,
): Promise<StoredObject> {
  if (getStorageDriver() !== "local") {
    throw new Error("Penyimpanan lokal hanya aktif saat STORAGE_DRIVER=local.");
  }
  const policy = UPLOAD_POLICIES[scope];
  const safeName = sanitizeFilename(originalName);
  const extension = contentType.split("/")[1];
  let key: string;
  let url: string;
  if (scope === "item-photo") {
    key = `${policy.folder}/${randomUUID()}-${safeName}.${extension}`;
    url = `/api/uploads/${key}`;
  } else {
    key = `${policy.folder}/${userId}/${randomUUID()}.${extension}`;
    url =
      scope === "loan-document"
        ? loanDocumentReference(key)
        : handoverPhotoReference(key);
  }
  const target = resolveLocalKey(key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
  return {
    key,
    url,
    contentType,
    size: data.byteLength,
  };
}

export async function readLocalUpload(
  keySegments: string[],
): Promise<{ data: Buffer; contentType: string } | null> {
  if (getStorageDriver() !== "local") {
    return null;
  }
  const key = keySegments.join("/");
  if (!key || keySegments.some((seg) => seg === ".." || seg === ".")) {
    return null;
  }
  const target = resolveLocalKey(key);
  try {
    const info = await stat(target);
    if (!info.isFile()) return null;
    const data = await readFile(target);
    return { data, contentType: getMimeTypeFromKey(key) };
  } catch {
    return null;
  }
}
