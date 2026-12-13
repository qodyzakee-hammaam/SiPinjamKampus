import { createHmac, timingSafeEqual } from "node:crypto";

export function privateReference(keyPattern: RegExp) {
  const prefix = "/api/uploads/";
  function owner(key: string) {
    return typeof key === "string" ? keyPattern.exec(key)?.[1] : undefined;
  }
  function sign(key: string) {
    if (!owner(key)) throw new Error("Lokasi berkas tidak valid.");
    const secret = process.env.AUTH_SECRET;
    if (!secret) throw new Error("Konfigurasi tanda tangan belum tersedia.");
    return `${prefix}${key}/${createHmac("sha256", secret).update(key).digest("hex")}`;
  }
  function matches(value: string, actorId: string) {
    if (typeof value !== "string" || !value.startsWith(prefix)) return false;
    const key = value.slice(prefix.length, value.lastIndexOf("/"));
    if (!actorId || owner(key) !== actorId) return false;
    const expected = Buffer.from(sign(key));
    const actual = Buffer.from(value);
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  }
  return { owner, sign, matches };
}
