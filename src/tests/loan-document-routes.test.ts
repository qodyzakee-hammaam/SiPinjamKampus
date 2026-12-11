import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { requireApiRole } from "@/lib/auth/session";
import { AuthorizationError } from "@/lib/auth/rbac";
import { get } from "@vercel/blob";
import { getPayloadFromClientToken } from "@vercel/blob/client";
import { POST as localUpload } from "@/app/api/blob/local/route";
import { POST as blobUpload } from "@/app/api/blob/document/route";
import { GET as download } from "@/app/api/uploads/[...key]/route";
import { isLoanDocumentForUser } from "@/lib/storage/loan-document";
import { POST as photoUpload } from "@/app/api/blob/route";

const findLoan = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ db: { loan: { findFirst: findLoan } } }));
vi.mock("@/lib/auth/session", () => ({ requireApiRole: vi.fn() }));
vi.mock("@vercel/blob", () => ({ get: vi.fn() }));

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "loan-upload-"));
  vi.stubEnv("AUTH_SECRET", "test-signature-secret");
  vi.stubEnv("UPLOAD_DIR", dir);
  vi.stubEnv("STORAGE_DRIVER", "local");
  vi.mocked(requireApiRole).mockResolvedValue({
    id: "alice",
    role: "BORROWER",
  });
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

function uploadFile(contents: string) {
  const form = new FormData();
  form.set("scope", "loan-document");
  form.set(
    "file",
    new File([contents], "surat.pdf", { type: "application/pdf" }),
  );
  return localUpload(
    new Request("http://localhost/api/blob/local", {
      method: "POST",
      body: form,
    }),
  );
}

function downloadFile(url: string) {
  return download(new Request(`http://localhost${url}`), {
    params: Promise.resolve({
      key: url.slice("/api/uploads/".length).split("/"),
    }),
  });
}

it("serves local PDFs to the owner and to staff only after attachment", async () => {
  const contents = "%PDF-1.4\n";
  expect((await uploadFile("not a PDF")).status).toBe(400);
  const uploaded = await uploadFile(contents);
  expect(uploaded.status).toBe(201);
  const { url } = await uploaded.json();
  expect(isLoanDocumentForUser(url, "alice")).toBe(true);
  const own = await downloadFile(url);
  expect(await own.text()).toBe(contents);
  expect(own.headers.get("cache-control")).toContain("no-store");

  vi.mocked(requireApiRole).mockResolvedValue({ id: "bob", role: "BORROWER" });
  expect((await downloadFile(url)).status).toBe(403);
  vi.mocked(requireApiRole).mockResolvedValue({
    id: "staff",
    role: "APPROVER",
  });
  findLoan.mockResolvedValue(null);
  expect((await downloadFile(url)).status).toBe(404);
  findLoan.mockResolvedValue({ id: "loan" });
  expect(await (await downloadFile(url)).text()).toBe(contents);
  expect(findLoan).toHaveBeenCalledWith({
    where: { borrowerId: "alice", documentUrl: url },
    select: { id: true },
  });
  vi.mocked(requireApiRole).mockRejectedValue(
    new AuthorizationError(401, "Masuk dahulu."),
  );
  expect((await downloadFile(url)).status).toBe(401);
});

it("verifies bytes from the private store before issuing a reference", async () => {
  vi.stubEnv("STORAGE_DRIVER", "vercel-blob");
  vi.stubEnv("LOAN_BLOB_READ_WRITE_TOKEN", "private-token");
  const key = `documents/alice/${crypto.randomUUID()}.pdf`;
  function verify(pathname: string) {
    return blobUpload(
      new Request("http://localhost/api/blob/document", {
        method: "POST",
        body: JSON.stringify({ type: "verify", pathname }),
      }),
    );
  }
  expect((await verify(key.replace("alice", "bob"))).status).toBe(403);
  expect(get).not.toHaveBeenCalled();
  for (const contents of ["invalid", "%PDF-1.4"]) {
    vi.mocked(get).mockResolvedValue({
      statusCode: 200,
      headers: new Headers(),
      stream: new Blob([contents]).stream(),
      blob: {
        size: contents.length,
        contentType: "application/pdf",
        pathname: key,
        url: "",
        downloadUrl: "",
        contentDisposition: "",
        cacheControl: "",
        uploadedAt: new Date(),
        etag: "",
      },
    });
    const response = await verify(key);
    expect(get).toHaveBeenCalledWith(key, {
      access: "private",
      token: "private-token",
    });
    if (contents === "invalid") expect(response.status).toBe(422);
    else
      expect(isLoanDocumentForUser((await response.json()).url, "alice")).toBe(
        true,
      );
  }
});

it("issues immutable, size-limited PDF tokens only for the session owner's private path", async () => {
  vi.stubEnv("STORAGE_DRIVER", "vercel-blob");
  vi.stubEnv("LOAN_BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_testprivate_test");
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_testpublic_test");
  const key = `documents/alice/${crypto.randomUUID()}.pdf`;
  function tokenRequest(pathname: string) {
    return new Request("http://localhost/api/blob/document", {
      method: "POST",
      body: JSON.stringify({
        type: "blob.generate-client-token",
        payload: {
          pathname,
          clientPayload: JSON.stringify({ scope: "loan-document" }),
          multipart: false,
        },
      }),
    });
  }
  const response = await blobUpload(tokenRequest(key));
  expect(response.status).toBe(200);
  expect(
    getPayloadFromClientToken((await response.json()).clientToken),
  ).toMatchObject({
    pathname: key,
    allowedContentTypes: ["application/pdf"],
    maximumSizeInBytes: 5 * 1024 * 1024,
    addRandomSuffix: false,
    allowOverwrite: false,
  });
  expect(
    (await blobUpload(tokenRequest(key.replace("alice", "bob")))).status,
  ).toBe(403);
  expect((await photoUpload(tokenRequest(key))).status).toBe(400);
  vi.stubEnv("LOAN_BLOB_READ_WRITE_TOKEN", "");
  expect((await blobUpload(tokenRequest(key))).status).toBe(400);
});
