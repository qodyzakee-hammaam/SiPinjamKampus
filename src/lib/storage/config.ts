import type { Role } from "@/generated/prisma/enums";

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type UploadScope = "item-photo" | "loan-document" | "handover-photo";

export interface UploadPolicy {
  allowedRoles: readonly Role[];
  allowedMimeTypes: readonly string[];
  maxSizeBytes: number;
  folder: string;
}

const imageMimeTypes: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
export const UPLOAD_POLICIES: Record<UploadScope, UploadPolicy> = {
  "handover-photo": {
    allowedRoles: ["OFFICER", "ADMIN"],
    allowedMimeTypes: imageMimeTypes,
    maxSizeBytes: MAX_UPLOAD_SIZE_BYTES,
    folder: "handovers",
  },
  "item-photo": {
    allowedRoles: ["OFFICER", "ADMIN"],
    allowedMimeTypes: imageMimeTypes,
    maxSizeBytes: MAX_UPLOAD_SIZE_BYTES,
    folder: "items",
  },
  "loan-document": {
    allowedRoles: ["BORROWER", "APPROVER", "OFFICER", "ADMIN"],
    allowedMimeTypes: ["application/pdf"],
    maxSizeBytes: MAX_UPLOAD_SIZE_BYTES,
    folder: "documents",
  },
};

export function isUploadScope(value: unknown): value is UploadScope {
  return (
    value === "item-photo" ||
    value === "loan-document" ||
    value === "handover-photo"
  );
}

export function getStorageDriver(): "local" | "vercel-blob" {
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "vercel-blob") return "vercel-blob";
  if (process.env.VERCEL === "1") {
    throw new Error(
      "STORAGE_DRIVER=local tidak diizinkan pada lingkungan serverless Vercel.",
    );
  }
  return "local";
}

export function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(0, 80) || "berkas";
}

export function verifyFileSignature(
  buffer: Uint8Array,
  mimeType: string,
): boolean {
  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    );
  }
  if (mimeType === "application/pdf") {
    return (
      buffer.length >= 5 &&
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46 &&
      buffer[4] === 0x2d
    );
  }
  return false;
}

export function getMimeTypeFromKey(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".pdf")) return "application/pdf";
  return "application/octet-stream";
}
