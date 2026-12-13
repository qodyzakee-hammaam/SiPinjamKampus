import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { db } from "@/lib/db";

afterEach(() => vi.restoreAllMocks());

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
