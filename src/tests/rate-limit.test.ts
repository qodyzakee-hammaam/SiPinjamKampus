import { afterEach, expect, it, vi } from "vitest";
import { clientIdentifier, isRateLimited } from "@/lib/rate-limit";

const limit = vi.hoisted(() => vi.fn());
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow() {}
    limit = limit;
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  limit.mockReset();
});

it("takes the first forwarded address and falls back when the header is absent", () => {
  expect(
    clientIdentifier(
      new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }),
      "fallback",
    ),
  ).toBe("203.0.113.7");
  expect(
    clientIdentifier(new Headers({ "x-real-ip": "198.51.100.9" }), "fallback"),
  ).toBe("198.51.100.9");
  expect(clientIdentifier(new Headers(), "fallback")).toBe("fallback");
});

it("allows every request when Upstash is not configured", async () => {
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  expect(await isRateLimited("login", "user", 1)).toBe(false);
});

it("requires Upstash configuration on Vercel Production", async () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  await expect(isRateLimited("login", "user", 1)).rejects.toBeInstanceOf(Error);
});

it("distinguishes an exhausted quota from an unavailable Redis provider", async () => {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.test");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
  limit.mockResolvedValueOnce({ success: false });
  expect(await isRateLimited("login", "user", 1)).toBe(true);
  limit.mockResolvedValueOnce({ success: true, reason: "timeout" });
  await expect(isRateLimited("login", "user", 1)).rejects.toBeInstanceOf(Error);
  limit.mockRejectedValueOnce(new Error("Private provider error"));
  await expect(isRateLimited("login", "user", 1)).rejects.not.toThrow(
    "Private provider error",
  );
});
