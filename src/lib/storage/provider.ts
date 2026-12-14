import { randomUUID } from "node:crypto";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { db } from "@/lib/db";
import { loanDocumentReference } from "@/lib/storage/loan-document";
import { handoverPhotoReference } from "./handover-photo";
import {
  getMimeTypeFromKey,
  hasNeonObjectStorageConfig,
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

let cachedBucket: { key: string; files: Files } | null = null;

function getNeonBucket(): Files | null {
  if (!hasNeonObjectStorageConfig()) return null;
  const bucket = process.env.NEON_STORAGE_BUCKET ?? "uploads";
  const cacheKey = `${bucket}:${process.env.AWS_ENDPOINT_URL_S3}:${process.env.AWS_ACCESS_KEY_ID}`;
  if (!cachedBucket || cachedBucket.key !== cacheKey) {
    cachedBucket = {
      key: cacheKey,
      files: new Files({ adapter: neon({ bucket }) }),
    };
  }
  return cachedBucket.files;
}

/**
 * Persists uploaded files directly to the Neon Object Storage `uploads` bucket
 * via Files SDK when configured, falling back to Neon Postgres `StoredFile` in
 * offline test environments. Never writes to local `./uploads` or Vercel Blob.
 */
export async function saveStoredFile(
  scope: UploadScope,
  originalName: string,
  contentType: string,
  data: Buffer,
  userId: string,
): Promise<StoredObject> {
  const policy = UPLOAD_POLICIES[scope];
  const safeName = sanitizeFilename(originalName);
  const extension = contentType.split("/")[1];
  let key: string;
  let url: string;
  if (scope === "item-photo") {
    const baseName = safeName.replace(/\.[^.]+$/, "") || "berkas";
    key = `${policy.folder}/${randomUUID()}-${baseName}.${extension}`;
    url = `/api/uploads/${key}`;
  } else {
    key = `${policy.folder}/${userId}/${randomUUID()}.${extension}`;
    url =
      scope === "loan-document"
        ? loanDocumentReference(key)
        : handoverPhotoReference(key);
  }

  const bucket = getNeonBucket();
  if (bucket) {
    await bucket.upload(key, new Uint8Array(data), { contentType });
  } else {
    await db.storedFile.create({
      data: {
        key,
        scope,
        contentType,
        size: data.byteLength,
        data: new Uint8Array(data),
        ownerId: userId,
      },
    });
  }

  return {
    key,
    url,
    contentType,
    size: data.byteLength,
  };
}

export async function readStoredFile(
  keySegments: string[],
): Promise<{ data: Buffer; contentType: string } | null> {
  const key = keySegments.join("/");
  if (!key || keySegments.some((seg) => seg === ".." || seg === ".")) {
    return null;
  }

  const bucket = getNeonBucket();
  if (bucket) {
    try {
      const file = await bucket.download(key);
      const data = Buffer.from(await file.arrayBuffer());
      return {
        data,
        contentType: file.type || getMimeTypeFromKey(key),
      };
    } catch {
      // Fall through to check legacy StoredFile rows if any.
    }
  }

  const stored = await db.storedFile.findUnique({
    where: { key },
    select: { data: true, contentType: true },
  });
  if (!stored) return null;
  return {
    data: Buffer.from(stored.data),
    contentType: stored.contentType,
  };
}
