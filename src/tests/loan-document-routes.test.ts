import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { requireApiRole } from "@/lib/auth/session";
import { AuthorizationError } from "@/lib/auth/rbac";
import { POST as uploadEndpoint } from "@/app/api/blob/route";
import { GET as download } from "@/app/api/uploads/[...key]/route";
import { isLoanDocumentForUser } from "@/lib/storage/loan-document";

const findLoan = vi.hoisted(() => vi.fn());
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
    loan: { findFirst: findLoan },
    storedFile: { create: createStoredFile, findUnique: findStoredFile },
  },
}));
vi.mock("@/lib/auth/session", () => ({ requireApiRole: vi.fn() }));

beforeEach(() => {
  storedFiles.clear();
  vi.stubEnv("AUTH_SECRET", "test-signature-secret");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("AWS_ENDPOINT_URL_S3", "");
  vi.stubEnv("AWS_ACCESS_KEY_ID", "");
  vi.stubEnv("AWS_SECRET_ACCESS_KEY", "");
  vi.mocked(requireApiRole).mockResolvedValue({
    id: "alice",
    role: "BORROWER",
  });
});

afterEach(() => {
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
  return uploadEndpoint(
    new Request("http://localhost/api/blob", {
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

it("stores PDFs in Neon StoredFile and serves them to the owner and to staff only after attachment", async () => {
  const contents = "%PDF-1.4\n";
  expect((await uploadFile("not a PDF")).status).toBe(400);
  const uploaded = await uploadFile(contents);
  expect(uploaded.status).toBe(201);
  expect(createStoredFile).toHaveBeenCalledTimes(1);

  const { url } = await uploaded.json();
  expect(isLoanDocumentForUser(url, "alice")).toBe(true);
  const own = await downloadFile(url);
  expect(await own.text()).toBe(contents);
  expect(own.headers.get("cache-control")).toContain("no-store");

  vi.mocked(requireApiRole).mockResolvedValue({ id: "bob", role: "BORROWER" });
  expect((await downloadFile(url)).status).toBe(403);

  vi.mocked(requireApiRole).mockResolvedValue({
    id: "staff",
    role: "OFFICER",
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
