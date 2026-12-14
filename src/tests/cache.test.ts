import { afterEach, describe, expect, it, vi } from "vitest";

const redisGet = vi.hoisted(() => vi.fn());
const redisSet = vi.hoisted(() => vi.fn());
const redisDel = vi.hoisted(() => vi.fn());

vi.mock("@upstash/redis", () => ({
  Redis: vi.fn(function () {
    return {
      get: redisGet,
      set: redisSet,
      del: redisDel,
    };
  }),
}));

import { cached, invalidateCache } from "@/lib/cache";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("Upstash Redis caching helper", () => {
  it("runs loader directly when Upstash env vars are not configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    const loader = vi.fn().mockResolvedValue(["a", "b"]);

    const value = await cached("cache:test:unconfigured", 60, loader);
    expect(value).toEqual(["a", "b"]);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(redisGet).not.toHaveBeenCalled();
  });

  it("returns cached value on hit without calling loader", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token-1");
    redisGet.mockResolvedValue([{ id: "cat-1" }]);
    const loader = vi.fn();

    const value = await cached("cache:categories:list", 120, loader);
    expect(value).toEqual([{ id: "cat-1" }]);
    expect(loader).not.toHaveBeenCalled();
    expect(redisSet).not.toHaveBeenCalled();
  });

  it("loads and populates Redis on cache miss, then invalidates keys", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token-2");
    redisGet.mockResolvedValue(null);
    redisSet.mockResolvedValue("OK");
    redisDel.mockResolvedValue(2);
    const loader = vi.fn().mockResolvedValue({ count: 3 });

    const value = await cached("cache:items:bookable", 120, loader);
    expect(value).toEqual({ count: 3 });
    expect(loader).toHaveBeenCalledTimes(1);
    expect(redisSet).toHaveBeenCalledWith(
      "cache:items:bookable",
      { count: 3 },
      { ex: 120 },
    );

    await invalidateCache("cache:items:bookable", "cache:categories:list");
    expect(redisDel).toHaveBeenCalledWith(
      "cache:items:bookable",
      "cache:categories:list",
    );
  });

  it("fails open to database loader when Redis errors", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token-3");
    redisGet.mockRejectedValue(new Error("Redis down"));
    redisSet.mockRejectedValue(new Error("Redis down"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const loader = vi.fn().mockResolvedValue("fresh-from-db");

    const value = await cached("cache:test:error", 30, loader);
    expect(value).toBe("fresh-from-db");
    expect(loader).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
