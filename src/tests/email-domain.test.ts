import { afterEach, describe, expect, it, vi } from "vitest";
import { isAllowedEmailDomain } from "@/lib/auth/email-domain";

afterEach(() => vi.unstubAllEnvs());

describe("campus email domain", () => {
  it("accepts the root domain and any subdomain", () => {
    vi.stubEnv("ALLOWED_EMAIL_DOMAINS", "paramadina.ac.id");
    expect(isAllowedEmailDomain("dosen@paramadina.ac.id")).toBe(true);
    expect(isAllowedEmailDomain("mhs@students.paramadina.ac.id")).toBe(true);
    expect(isAllowedEmailDomain("MHS@STUDENTS.PARAMADINA.AC.ID")).toBe(true);
  });

  it("rejects unrelated domains and lookalikes", () => {
    vi.stubEnv("ALLOWED_EMAIL_DOMAINS", "paramadina.ac.id");
    expect(isAllowedEmailDomain("orang@gmail.com")).toBe(false);
    expect(isAllowedEmailDomain("mhs@kampus.ac.id")).toBe(false);
    expect(isAllowedEmailDomain("mhs@paramadina.ac.id.evil.com")).toBe(false);
    expect(isAllowedEmailDomain("mhs@notparamadina.ac.id")).toBe(false);
  });

  it("accepts a bare @ entry and disables the restriction when empty", () => {
    vi.stubEnv("ALLOWED_EMAIL_DOMAINS", "@paramadina.ac.id");
    expect(isAllowedEmailDomain("mhs@students.paramadina.ac.id")).toBe(true);
    vi.stubEnv("ALLOWED_EMAIL_DOMAINS", "");
    expect(isAllowedEmailDomain("orang@gmail.com")).toBe(true);
  });
});
