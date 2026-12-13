import { afterEach, expect, it, vi } from "vitest";
import { clientIdentifier, isRateLimited } from "@/lib/rate-limit";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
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
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  expect(await isRateLimited("login", "user", 1)).toBe(false);
});
