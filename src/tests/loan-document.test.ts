import { expect, it, vi } from "vitest";
import {
  isLoanDocumentForUser,
  loanDocumentReference,
} from "@/lib/storage/loan-document";

it("accepts only a verified private reference for the uploading user", () => {
  vi.stubEnv("AUTH_SECRET", "test-secret");
  try {
    const key = `documents/student1/${crypto.randomUUID()}.pdf`;
    const url = loanDocumentReference(key);
    expect(isLoanDocumentForUser(url, "student1")).toBe(true);
    for (const invalid of [
      `https://elsewhere.invalid${url}`,
      url.replace("student1", "student2"),
      url.slice(0, -1),
      `${url}?other=true`,
      url.replace(".pdf", ".png"),
    ]) {
      expect(isLoanDocumentForUser(invalid, "student1")).toBe(false);
    }
    expect(isLoanDocumentForUser(url, "student2")).toBe(false);
    expect(() => loanDocumentReference("documents/student1/../x")).toThrow();
  } finally {
    vi.unstubAllEnvs();
  }
});
