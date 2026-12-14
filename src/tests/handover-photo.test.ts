import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET as blobMode, POST as uploadEndpoint } from "@/app/api/blob/route";
import { GET } from "@/app/api/uploads/[...key]/route";
import { requireApiRole } from "@/lib/auth/session";
import { isHandoverPhotoForOfficer } from "@/lib/storage/handover-photo";
import * as rateLimit from "@/lib/rate-limit";

const findHandover = vi.hoisted(() => vi.fn());
const storedFiles = vi.hoisted(
  () => new Map<string, { data: Uint8Array; contentType: string }>(),
);
const createStoredFile = vi.hoisted(() =>
  vi.fn(
    async ({
      data,
    }: {
      data: { key: string; data: Uint8Array; contentType: string };
    }) => {
      storedFiles.set(data.key, {
        data: new Uint8Array(data.data),
        contentType: data.contentType,
      });
      return data;
    },
  ),
);
const findStoredFile = vi.hoisted(() =>
  vi.fn(async ({ where }: { where: { key: string } }) => {
    return storedFiles.get(where.key) ?? null;
  }),
);

vi.mock("@/lib/db", () => ({
  db: {
    handover: { findFirst: findHandover },
    storedFile: { create: createStoredFile, findUnique: findStoredFile },
  },
}));
vi.mock("@/lib/auth/session", () => ({ requireApiRole: vi.fn() }));

beforeEach(() => {
  storedFiles.clear();
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("AWS_ENDPOINT_URL_S3", "");
  vi.stubEnv("AWS_ACCESS_KEY_ID", "");
  vi.stubEnv("AWS_SECRET_ACCESS_KEY", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

it("stores handover photos in Neon StoredFile, signs them, and restricts downloads to participants", async () => {
  const upload = (bytes: number[]) => {
    const form = new FormData();
    form.set("scope", "handover-photo");
    form.set(
      "file",
      new File([new Uint8Array(bytes)], "photo.jpg", { type: "image/jpeg" }),
    );
    return uploadEndpoint(
      new Request("http://localhost/api/blob", { method: "POST", body: form }),
    );
  };
  const bytes = [255, 216, 255, 217];

  vi.mocked(requireApiRole).mockResolvedValue({
    role: "BORROWER",
    id: "alice",
  });
  expect((await upload(bytes)).status).toBe(403);

  vi.mocked(requireApiRole).mockResolvedValue({
    role: "OFFICER",
    id: "staff",
  });
  expect((await upload([1, 2, 3])).status).toBe(400);

  const response = await upload(bytes);
  expect(response.status).toBe(201);
  expect(createStoredFile).toHaveBeenCalledTimes(1);
  const { url } = await response.json();
  expect(isHandoverPhotoForOfficer(url, "staff")).toBe(true);
  expect(isHandoverPhotoForOfficer(url, "other")).toBe(false);
  expect(isHandoverPhotoForOfficer(url.slice(0, -1), "staff")).toBe(false);

  const download = () =>
    GET(new Request("http://localhost"), {
      params: Promise.resolve({
        key: url.slice("/api/uploads/".length).split("/"),
      }),
    });
  expect((await download()).status).toBe(200);

  vi.mocked(requireApiRole).mockResolvedValue({
    role: "BORROWER",
    id: "alice",
  });
  expect((await download()).status).toBe(404);
  expect(findHandover).toHaveBeenCalledWith({
    where: {
      officerId: "staff",
      photoUrls: { has: url },
      loan: { borrowerId: "alice" },
    },
    select: { id: true },
  });

  findHandover.mockResolvedValue({ id: "attached" });
  const attached = await download();
  expect(attached.headers.get("cache-control")).toContain("no-store");
  expect(Array.from(new Uint8Array(await attached.arrayBuffer()))).toEqual(
    bytes,
  );
});

it("rate limits uploads before writing to Neon StoredFile", async () => {
  vi.mocked(requireApiRole).mockResolvedValue({
    role: "OFFICER",
    id: "staff",
  });
  vi.spyOn(rateLimit, "isRateLimited").mockResolvedValue(true);

  const form = new FormData();
  form.set("scope", "handover-photo");
  form.set(
    "file",
    new File([new Uint8Array([255, 216, 255, 217])], "photo.jpg", {
      type: "image/jpeg",
    }),
  );
  const response = await uploadEndpoint(
    new Request("http://localhost/api/blob", { method: "POST", body: form }),
  );
  expect(response.status).toBe(429);
  expect(createStoredFile).not.toHaveBeenCalled();
});

it("checks scope permissions early on GET /api/blob and reports neon-db driver", async () => {
  vi.mocked(requireApiRole).mockResolvedValue({
    role: "BORROWER",
    id: "alice",
  });

  const denied = await blobMode(
    new Request("http://localhost/api/blob?scope=item-photo"),
  );
  expect(denied.status).toBe(403);
  expect((await denied.json()).error).toContain("Peminjam");

  const allowedDoc = await blobMode(
    new Request("http://localhost/api/blob?scope=loan-document"),
  );
  expect(allowedDoc.status).toBe(200);
  expect(await allowedDoc.json()).toMatchObject({ driver: "neon-db" });

  vi.mocked(requireApiRole).mockResolvedValue({
    role: "ADMIN",
    id: "admin-1",
  });
  const allowedItem = await blobMode(
    new Request("http://localhost/api/blob?scope=item-photo"),
  );
  expect(allowedItem.status).toBe(200);
});
