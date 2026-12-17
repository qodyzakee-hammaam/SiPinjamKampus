import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const LEGACY_SSL_MODES = new Set(["prefer", "require", "verify-ca"]);

/**
 * Upgrades legacy `sslmode` aliases (`prefer`, `require`, `verify-ca`) to
 * explicit `verify-full` so `pg-connection-string` keeps strict certificate
 * verification without emitting deprecation warnings.
 */
export function normalizePgConnectionString(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.searchParams.has("uselibpqcompat")) {
      return rawUrl;
    }
    const sslMode = parsed.searchParams.get("sslmode")?.toLowerCase();
    if (sslMode && LEGACY_SSL_MODES.has(sslMode)) {
      parsed.searchParams.set("sslmode", "verify-full");
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

const globalDb = globalThis as typeof globalThis & { prisma?: PrismaClient };
const rawConnectionString = process.env.DATABASE_URL;
if (!rawConnectionString) throw new Error("DATABASE_URL belum diatur.");

const connectionString = normalizePgConnectionString(rawConnectionString);

export const db =
  globalDb.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5000 }),
  });
if (process.env.NODE_ENV !== "production") globalDb.prisma = db;
