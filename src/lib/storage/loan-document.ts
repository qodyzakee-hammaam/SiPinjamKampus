import { createHmac, timingSafeEqual } from "node:crypto";

const keyPattern =
  /^documents\/([A-Za-z0-9_-]+)\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.pdf$/;
const prefix = "/api/uploads/";

export function loanDocumentOwner(key: string): string | undefined {
  return typeof key === "string" ? keyPattern.exec(key)?.[1] : undefined;
}

export function loanDocumentReference(key: string): string {
  if (!loanDocumentOwner(key)) throw new Error("Lokasi dokumen tidak valid.");
  const secret = process.env.AUTH_SECRET;
  if (!secret)
    throw new Error("Konfigurasi tanda tangan dokumen belum tersedia.");
  const signature = createHmac("sha256", secret).update(key).digest("hex");
  return `${prefix}${key}/${signature}`;
}

export function isLoanDocumentForUser(value: string, userId: string): boolean {
  if (!value.startsWith(prefix)) return false;
  const key = value.slice(prefix.length, value.lastIndexOf("/"));
  if (!userId || loanDocumentOwner(key) !== userId) return false;
  const expected = Buffer.from(loanDocumentReference(key));
  const actual = Buffer.from(value);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
