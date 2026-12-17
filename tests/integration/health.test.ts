import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { db } from "@/lib/db";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("reports ok after a database round trip and no-store caching", async () => {
  vi.spyOn(db, "$queryRaw").mockResolvedValueOnce([{ ok: 1 }] as never);
  const response = await GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ status: "ok" });
});

it("reports unavailable without leaking connection details", async () => {
  vi.spyOn(db, "$queryRaw").mockRejectedValueOnce(new Error("private host"));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ status: "unavailable" });
});

it("returns a retryable response when the database doesn't answer in time", async () => {
  vi.useFakeTimers();
  vi.spyOn(db, "$queryRaw").mockReturnValueOnce(new Promise(() => {}) as never);
  const response = GET();
  await vi.advanceTimersByTimeAsync(3000);
  expect((await response).status).toBe(503);
}, 1000);
