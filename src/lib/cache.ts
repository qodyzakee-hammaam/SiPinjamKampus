import { Redis } from "@upstash/redis";
import { wibMinute } from "@/lib/catalog-dates";

const CACHE_TIMEOUT_MS = 1500;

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
      reject(new Error("Redis cache timeout"));
    }, CACHE_TIMEOUT_MS);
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

export const CACHE_KEYS = {
  categoriesList: "cache:categories:list",
  bookableItems: "cache:items:bookable",
  managementItems: "cache:items:management",
  dashboardDay: (wibDate: string) => `cache:dashboard:${wibDate}`,
} as const;

/**
 * Read-through cache backed by Upstash Redis. Fails open to the database loader
 * when Redis is unconfigured or temporarily unreachable, and never caches
 * transactional stock-lock reads.
 */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  const redis = getRedisClient();
  if (!redis) return loader();

  try {
    const hit = await withTimeout(redis.get<T>(key));
    if (hit !== null && hit !== undefined) return hit;
  } catch {
    console.warn("Cache read skipped", { key });
  }

  const fresh = await loader();

  try {
    await withTimeout(redis.set(key, fresh, { ex: ttlSeconds }));
  } catch {
    console.warn("Cache write skipped", { key });
  }

  return fresh;
}

export async function invalidateCache(...keys: string[]): Promise<void> {
  const redis = getRedisClient();
  if (!redis || keys.length === 0) return;

  try {
    await withTimeout(redis.del(...keys));
  } catch {
    console.warn("Cache invalidation skipped", { keys });
  }
}

export async function invalidateDashboardCache(
  now = new Date(),
): Promise<void> {
  await invalidateCache(CACHE_KEYS.dashboardDay(wibMinute(now).slice(0, 10)));
}
