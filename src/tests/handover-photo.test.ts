import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { POST as localUpload } from "@/app/api/blob/local/route";
import { GET } from "@/app/api/uploads/[...key]/route";
import { requireApiRole } from "@/lib/auth/session";
import { checkRoleAccess } from "@/lib/auth/rbac";
import { get } from "@vercel/blob";
import { getPayloadFromClientToken } from "@vercel/blob/client";
import { POST as privateUpload } from "@/app/api/blob/handover-photo/route";
import { POST as documentUpload } from "@/app/api/blob/document/route";
import { isHandoverPhotoForOfficer } from "@/lib/storage/handover-photo";
import * as rateLimit from "@/lib/rate-limit";

const findHandover = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ db: { handover: { findFirst: findHandover } } }));
vi.mock("@/lib/auth/session", () => ({ requireApiRole: vi.fn() }));
vi.mock("@vercel/blob", () => ({ get: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

it("checks photo contents, signs the upload for the officer, and restricts downloads to participants", async () => {
  const dir = await mkdtemp(join(tmpdir(), "handover-photo-"));
  vi.stubEnv("UPLOAD_DIR", dir);
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.stubEnv("STORAGE_DRIVER", "local");
  const upload = (bytes: number[]) => {
    const form = new FormData();
    form.set("scope", "handover-photo");
    form.set(
      "file",
      new File([new Uint8Array(bytes)], "photo.jpg", { type: "image/jpeg" }),
    );
    return localUpload(
      new Request("http://localhost", { method: "POST", body: form }),
    );
  };
  const bytes = [255, 216, 255, 217];
  try {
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
      role: "APPROVER",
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
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("issues a private, immutable, size-limited token and signs only verified photo bytes", async () => {
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.stubEnv("STORAGE_DRIVER", "vercel-blob");
  const token = "vercel_blob_rw_private_test";
  vi.stubEnv("LOAN_BLOB_READ_WRITE_TOKEN", token);
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_public_test");
  const pathname = `handovers/staff/${crypto.randomUUID()}.png`;
  const post = (body: object) =>
    privateUpload(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    );
  const requestToken = {
    type: "blob.generate-client-token",
    payload: { pathname, multipart: false },
  };
  vi.mocked(requireApiRole).mockImplementation(async (...roles) =>
    checkRoleAccess({ role: "BORROWER", id: "staff" }, roles),
  );
  expect((await post(requestToken)).status).toBe(403);
  vi.mocked(requireApiRole).mockResolvedValue({ role: "ADMIN", id: "staff" });
  const issued = await post(requestToken);
  expect(issued.status).toBe(200);
  expect(
    getPayloadFromClientToken((await issued.json()).clientToken),
  ).toMatchObject({
    pathname,
    allowedContentTypes: ["image/png"],
    maximumSizeInBytes: 5 * 1024 * 1024,
    allowOverwrite: false,
    addRandomSuffix: false,
  });
  const verify = (path: string) => post({ type: "verify", pathname: path });
  expect((await verify(pathname.replace("staff", "another"))).status).toBe(403);
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  for (const [bytes, contentType, size, status] of [
    [signature, "image/jpeg", signature.length, 404],
    [signature, "image/png", 5 * 1024 * 1024 + 1, 404],
    [new Uint8Array([42]), "image/png", 1, 422],
    [signature, "image/png", signature.length, 200],
  ] as const) {
    vi.mocked(get).mockResolvedValue({
      statusCode: 200,
      headers: new Headers(),
      stream: new Blob([bytes]).stream(),
      blob: {
        pathname,
        contentType,
        size,
        url: "",
        downloadUrl: "",
        etag: "",
        contentDisposition: "",
        cacheControl: "",
        uploadedAt: new Date(),
      },
    });
    const response = await verify(pathname);
    expect(response.status).toBe(status);
    expect(get).toHaveBeenCalledWith(pathname, { access: "private", token });
    if (status === 200)
      expect(
        isHandoverPhotoForOfficer((await response.json()).url, "staff"),
      ).toBe(true);
  }
});

it.each([
  [documentUpload, `documents/staff/${crypto.randomUUID()}.pdf`],
  [privateUpload, `handovers/staff/${crypto.randomUUID()}.png`],
])(
  "rate limits private token issuance and verification before accessing Blob",
  async (upload, pathname) => {
    vi.stubEnv("STORAGE_DRIVER", "vercel-blob");
    vi.stubEnv("LOAN_BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_private_test");
    vi.mocked(requireApiRole).mockResolvedValue({
      role: "OFFICER",
      id: "staff",
    });
    vi.spyOn(rateLimit, "isRateLimited").mockResolvedValue(true);
    for (const body of [
      {
        type: "blob.generate-client-token",
        payload: { pathname, multipart: false },
      },
      { type: "verify", pathname },
    ]) {
      const response = await upload(
        new Request("http://localhost", {
          method: "POST",
          body: JSON.stringify(body),
        }),
      );
      expect(response.status).toBe(429);
    }
    expect(get).not.toHaveBeenCalled();
  },
);
