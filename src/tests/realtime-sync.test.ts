import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthorizationError } from "@/lib/auth/rbac";

const redisIncr = vi.hoisted(() => vi.fn());
const redisMget = vi.hoisted(() => vi.fn());
const auditFindFirst = vi.hoisted(() => vi.fn());
const auditCount = vi.hoisted(() => vi.fn());
const requireApiRole = vi.hoisted(() => vi.fn());

vi.mock("@upstash/redis", () => ({
  Redis: vi.fn(function () {
    return {
      incr: redisIncr,
      mget: redisMget,
    };
  }),
}));

vi.mock("@/lib/db", () => ({
  db: {
    auditLog: {
      findFirst: auditFindFirst,
      count: auditCount,
    },
  },
}));

vi.mock("@/lib/auth/session", () => ({
  requireApiRole,
}));

import { GET } from "@/app/api/sync/route";
import {
  bumpSyncVersion,
  parseSyncChannels,
  readSyncVersion,
} from "@/lib/realtime-sync";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("realtime sync", () => {
  it("parses valid channels and falls back to all channels", () => {
    expect(parseSyncChannels("inventory,loans,unknown")).toEqual([
      "inventory",
      "loans",
    ]);
    expect(parseSyncChannels("invalid")).toEqual([
      "inventory",
      "loans",
      "admin",
    ]);
    expect(parseSyncChannels(null)).toEqual(["inventory", "loans", "admin"]);
  });

  it("increments and reads channel versions from Upstash Redis when configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "sync-token-1");
    redisIncr.mockResolvedValue(4);
    redisMget.mockResolvedValue([4, 7]);

    await bumpSyncVersion("inventory", "loans", "inventory");
    expect(redisIncr).toHaveBeenCalledTimes(2);
    expect(redisIncr).toHaveBeenCalledWith("sync:v:inventory");
    expect(redisIncr).toHaveBeenCalledWith("sync:v:loans");

    const version = await readSyncVersion(["loans", "inventory"]);
    expect(redisMget).toHaveBeenCalledWith("sync:v:inventory", "sync:v:loans");
    expect(version).toBe("r:4:7");
    expect(auditFindFirst).not.toHaveBeenCalled();
  });

  it("falls back to Neon PostgreSQL audit log state when Redis is unconfigured or unreachable", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    const createdAt = new Date("2026-12-14T12:00:00.000Z");
    auditFindFirst.mockResolvedValue({ id: "log-99", createdAt });
    auditCount.mockResolvedValue(15);

    const version = await readSyncVersion(["loans"]);
    expect(version).toBe(`db:15:log-99:${createdAt.getTime()}`);

    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "sync-token-2");
    redisMget.mockRejectedValue(new Error("Redis timeout"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fallbackVersion = await readSyncVersion(["loans"]);
    expect(fallbackVersion).toBe(`db:15:log-99:${createdAt.getTime()}`);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("serves GET /api/sync only to authenticated users with no-store headers", async () => {
    requireApiRole.mockRejectedValueOnce(
      new AuthorizationError(401, "Sesi tidak ditemukan."),
    );
    const unauth = await GET(new Request("http://localhost/api/sync"));
    expect(unauth.status).toBe(401);

    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    requireApiRole.mockResolvedValueOnce({ id: "u1", role: "BORROWER" });
    auditFindFirst.mockResolvedValue(null);
    auditCount.mockResolvedValue(0);

    const ok = await GET(
      new Request("http://localhost/api/sync?channels=inventory,loans"),
    );
    expect(ok.status).toBe(200);
    expect(ok.headers.get("cache-control")).toContain("no-store");
    expect(await ok.json()).toEqual({ version: "db:0:none:0" });
  });
});
