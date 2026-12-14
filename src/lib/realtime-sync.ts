import { Redis } from "@upstash/redis";
import { db } from "@/lib/db";

export type SyncChannel = "inventory" | "loans" | "admin";

export const ALL_SYNC_CHANNELS: readonly SyncChannel[] = [
  "inventory",
  "loans",
  "admin",
];

const SYNC_TIMEOUT_MS = 1500;

let cachedClient: { key: string; redis: Redis } | null = null;

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const key = `${url}:${token}`;
  if (!cachedClient || cachedClient.key !== key) {
    cachedClient = { key, redis: new Redis({ url, token }) };
  }
  return cachedClient.redis;
}

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Redis sync timeout"));
    }, SYNC_TIMEOUT_MS);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function parseSyncChannels(raw: string | null): SyncChannel[] {
  if (!raw) return [...ALL_SYNC_CHANNELS];
  const valid = new Set<SyncChannel>();
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (trimmed === "inventory" || trimmed === "loans" || trimmed === "admin") {
      valid.add(trimmed);
    }
  }
  return valid.size > 0 ? [...valid] : [...ALL_SYNC_CHANNELS];
}

function channelKey(channel: SyncChannel): string {
  return `sync:v:${channel}`;
}

/**
 * Increments lightweight version counters in Upstash Redis when data changes.
 * Fails open so a temporary Redis issue never interrupts a committed write.
 */
export async function bumpSyncVersion(
  ...channels: SyncChannel[]
): Promise<void> {
  const redis = getRedisClient();
  if (!redis || channels.length === 0) return;

  const unique = [...new Set(channels)];
  try {
    await withTimeout(
      Promise.all(unique.map((channel) => redis.incr(channelKey(channel)))),
    );
  } catch {
    console.warn("Realtime sync bump skipped", { channels: unique });
  }
}

async function readDbFallbackVersion(): Promise<string> {
  const [latest, total] = await Promise.all([
    db.auditLog.findFirst({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, createdAt: true },
    }),
    db.auditLog.count(),
  ]);
  return `db:${total}:${latest?.id ?? "none"}:${latest?.createdAt.getTime() ?? 0}`;
}

/**
 * Reads a compact version token for the requested channels.
 * Uses Upstash Redis MGET (zero DB load) when configured, falling back to
 * Neon PostgreSQL audit log state when Redis is unavailable.
 */
export async function readSyncVersion(
  channels: SyncChannel[] = [...ALL_SYNC_CHANNELS],
): Promise<string> {
  const unique = [...new Set(channels)].sort();
  const redis = getRedisClient();
  if (redis) {
    try {
      const keys = unique.map(channelKey);
      const values = await withTimeout(
        redis.mget<(number | string | null)[]>(...keys),
      );
      return `r:${values.map((v) => v ?? 0).join(":")}`;
    } catch {
      console.warn("Realtime sync read fell back to DB");
    }
  }
  return readDbFallbackVersion();
}
