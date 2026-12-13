import { get } from "@vercel/blob";
import { MAX_UPLOAD_SIZE_BYTES } from "./config";

export function privateBlobToken(): string {
  const token = process.env.LOAN_BLOB_READ_WRITE_TOKEN;
  if (!token || token === process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Store privat dokumen belum dikonfigurasi.");
  }
  return token;
}

export async function readPrivateBlob(key: string, contentType: string) {
  const result = await get(key, {
    access: "private",
    token: privateBlobToken(),
  });
  if (!result || result.statusCode !== 200) return null;
  if (
    result.blob.contentType !== contentType ||
    result.blob.size <= 0 ||
    result.blob.size > MAX_UPLOAD_SIZE_BYTES
  ) {
    await result.stream.cancel();
    return null;
  }
  return result.stream;
}
