import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const limiters = new Map<string, Ratelimit>();

export class RateLimitUnavailableError extends Error {
  constructor() {
    super("Layanan sementara tidak tersedia. Silakan coba lagi.");
  }
}

export async function isRateLimited(
  scope: string,
  identifier: string,
  limit: number,
): Promise<boolean> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    if (process.env.VERCEL_ENV === "production") {
      throw new RateLimitUnavailableError();
    }
    return false;
  }

  try {
    let limiter = limiters.get(scope);
    if (!limiter) {
      limiter = new Ratelimit({
        redis: new Redis({ url, token }),
        limiter: Ratelimit.slidingWindow(limit, "1 m"),
        prefix: `ratelimit:${scope}`,
        timeout: 2000,
      });
      limiters.set(scope, limiter);
    }
    const { success, reason } = await limiter.limit(identifier);
    if (reason !== "timeout") return !success;
  } catch {
    // Redis errors can include raw request details.
  }
  console.warn("Rate limiter unavailable", { scope });
  throw new RateLimitUnavailableError();
}

/** Vercel sets `x-forwarded-for`; the last fallback keeps local development working. */
export function clientIdentifier(headers: Headers, fallback: string): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    fallback
  );
}
