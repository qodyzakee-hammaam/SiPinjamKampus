import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 16;

export const PASSWORD_HELPER_TEXT =
  "Gunakan huruf kecil, huruf besar, angka, dan simbol (8–16 karakter).";

export interface PasswordChecks {
  minLength: boolean;
  lowercase: boolean;
  uppercase: boolean;
  number: boolean;
  symbol: boolean;
}

export type PasswordStrengthLevel =
  "empty" | "weak" | "fair" | "strong" | "very_strong";

export interface PasswordRuleStatus {
  key: keyof PasswordChecks;
  label: string;
  met: boolean;
}

export interface PasswordStrengthResult {
  checks: PasswordChecks;
  rules: PasswordRuleStatus[];
  passedCount: number;
  isValid: boolean;
  level: PasswordStrengthLevel;
  /** 0 = empty, 1 = Lemah, 2 = Cukup, 3 = Kuat, 4 = Sangat kuat */
  segments: 0 | 1 | 2 | 3 | 4;
  label: string;
}

export function evaluatePasswordStrength(
  password: string,
): PasswordStrengthResult {
  const checks: PasswordChecks = {
    minLength:
      password.length >= PASSWORD_MIN_LENGTH &&
      password.length <= PASSWORD_MAX_LENGTH,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };

  const rules: PasswordRuleStatus[] = [
    { key: "lowercase", label: "Huruf kecil (a–z)", met: checks.lowercase },
    { key: "uppercase", label: "Huruf besar (A–Z)", met: checks.uppercase },
    { key: "number", label: "Angka (0–9)", met: checks.number },
    { key: "symbol", label: "Simbol (!@#$…)", met: checks.symbol },
    {
      key: "minLength",
      label: `${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} karakter`,
      met: checks.minLength,
    },
  ];

  const passedCount = Object.values(checks).filter(Boolean).length;
  const isValid = passedCount === 5 && password.length <= PASSWORD_MAX_LENGTH;

  if (password.length === 0) {
    return {
      checks,
      rules,
      passedCount,
      isValid: false,
      level: "empty",
      segments: 0,
      label: "",
    };
  }

  if (isValid && password.length >= 12) {
    return {
      checks,
      rules,
      passedCount,
      isValid: true,
      level: "very_strong",
      segments: 4,
      label: "Sangat kuat",
    };
  }

  if (isValid) {
    return {
      checks,
      rules,
      passedCount,
      isValid: true,
      level: "strong",
      segments: 3,
      label: "Kuat",
    };
  }

  if (passedCount >= 3) {
    return {
      checks,
      rules,
      passedCount,
      isValid: false,
      level: "fair",
      segments: 2,
      label: "Cukup",
    };
  }

  return {
    checks,
    rules,
    passedCount,
    isValid: false,
    level: "weak",
    segments: 1,
    label: "Lemah",
  };
}

export const strongPasswordSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.`,
  )
  .max(
    PASSWORD_MAX_LENGTH,
    `Kata sandi maksimal ${PASSWORD_MAX_LENGTH} karakter.`,
  )
  .regex(/[a-z]/, "Kata sandi harus mengandung huruf kecil (a-z).")
  .regex(/[A-Z]/, "Kata sandi harus mengandung huruf besar (A-Z).")
  .regex(/[0-9]/, "Kata sandi harus mengandung angka (0-9).")
  .regex(/[^A-Za-z0-9]/, "Kata sandi harus mengandung simbol (mis. !@#$%).");
