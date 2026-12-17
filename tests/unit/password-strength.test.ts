import { describe, expect, it } from "vitest";
import { loginSchema } from "@/lib/validators/auth";
import {
  evaluatePasswordStrength,
  strongPasswordSchema,
} from "@/lib/validators/password";
import {
  createUserSchema,
  registerSchema,
  updateUserSchema,
} from "@/lib/validators/user";

describe("password strength evaluator and strong password schema", () => {
  it("reports empty state for blank input", () => {
    const result = evaluatePasswordStrength("");
    expect(result.level).toBe("empty");
    expect(result.segments).toBe(0);
    expect(result.label).toBe("");
    expect(result.isValid).toBe(false);
  });

  it("classifies weak and fair passwords accurately and marks them invalid", () => {
    const weak = evaluatePasswordStrength("abc");
    expect(weak.level).toBe("weak");
    expect(weak.segments).toBe(1);
    expect(weak.label).toBe("Lemah");
    expect(weak.isValid).toBe(false);

    const fair = evaluatePasswordStrength("Password1"); // missing symbol
    expect(fair.level).toBe("fair");
    expect(fair.segments).toBe(2);
    expect(fair.label).toBe("Cukup");
    expect(fair.checks).toEqual({
      minLength: true,
      lowercase: true,
      uppercase: true,
      number: true,
      symbol: false,
    });
    expect(fair.isValid).toBe(false);
  });

  it("classifies strong (8-11 chars) and very strong (>=12 chars) passwords when all 5 rules pass", () => {
    const strong = evaluatePasswordStrength("Sandi!12");
    expect(strong.level).toBe("strong");
    expect(strong.segments).toBe(3);
    expect(strong.label).toBe("Kuat");
    expect(strong.isValid).toBe(true);

    const veryStrong = evaluatePasswordStrength("SandiKampus!2026");
    expect(veryStrong.level).toBe("very_strong");
    expect(veryStrong.segments).toBe(4);
    expect(veryStrong.label).toBe("Sangat kuat");
    expect(veryStrong.isValid).toBe(true);
  });

  it("rejects passwords missing lowercase, uppercase, number, symbol, or min length", () => {
    const cases = [
      { value: "Ab1!234", expected: "minimal 8 karakter" },
      { value: "Ab1!2345678901234", expected: "maksimal 16 karakter" },
      { value: "PASSWORD!123", expected: "huruf kecil" },
      { value: "password!123", expected: "huruf besar" },
      { value: "Password!abc", expected: "angka" },
      { value: "Password1234", expected: "simbol" },
    ];

    for (const testCase of cases) {
      const parsed = strongPasswordSchema.safeParse(testCase.value);
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.issues[0]?.message).toContain(testCase.expected);
      }
    }

    expect(strongPasswordSchema.safeParse("Password!123").success).toBe(true);
  });

  it("applies strong password policy to create, register, and optional update schemas", () => {
    expect(
      registerSchema.safeParse({
        name: "Budi Santoso",
        email: "budi@paramadina.ac.id",
        password: "password123",
        confirmPassword: "password123",
      }).success,
    ).toBe(false);

    expect(
      createUserSchema.safeParse({
        name: "Budi Santoso",
        email: "budi@paramadina.ac.id",
        password: "Password!123",
      }).success,
    ).toBe(true);

    // Empty password on update stays allowed (unchanged)
    expect(
      updateUserSchema.safeParse({
        name: "Budi Santoso",
        email: "budi@paramadina.ac.id",
        password: "",
        role: "BORROWER",
        isActive: true,
      }).success,
    ).toBe(true);

    // Non-empty weak password on update is rejected
    expect(
      updateUserSchema.safeParse({
        name: "Budi Santoso",
        email: "budi@paramadina.ac.id",
        password: "weakpassword",
        role: "BORROWER",
        isActive: true,
      }).success,
    ).toBe(false);
  });

  it("validates login email and password length without locking out legacy passwords", () => {
    const empty = loginSchema.safeParse({ email: "", password: "" });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      const fields = empty.error.flatten().fieldErrors;
      expect(fields.email?.[0]).toContain("wajib diisi");
      expect(fields.password?.[0]).toContain("wajib diisi");
    }

    const tooShort = loginSchema.safeParse({
      email: "user@paramadina.ac.id",
      password: "1234",
    });
    expect(tooShort.success).toBe(false);
    if (!tooShort.success) {
      expect(tooShort.error.flatten().fieldErrors.password?.[0]).toContain(
        "minimal 8 karakter",
      );
    }

    const tooLong = loginSchema.safeParse({
      email: "user@paramadina.ac.id",
      password: "a".repeat(1025),
    });
    expect(tooLong.success).toBe(false);
    if (!tooLong.success) {
      expect(tooLong.error.flatten().fieldErrors.password?.[0]).toContain(
        "maksimal 1024 karakter",
      );
    }

    const whitespaceOnly = loginSchema.safeParse({
      email: "user@paramadina.ac.id",
      password: "        ",
    });
    expect(whitespaceOnly.success).toBe(false);

    // Existing passwords remain accepted under the authentication service limit.
    expect(
      loginSchema.safeParse({
        email: "qody@students.paramadina.ac.id",
        password: "12345678",
      }).success,
    ).toBe(true);
    expect(
      loginSchema.safeParse({
        email: "peminjam1@paramadina.ac.id",
        password: "Password!2026",
      }).success,
    ).toBe(true);
    expect(
      loginSchema.safeParse({
        email: "peminjam2@paramadina.ac.id",
        password: "PasswordLebihPanjangDariBatasPendaftaran!2026",
      }).success,
    ).toBe(true);
  });
});
