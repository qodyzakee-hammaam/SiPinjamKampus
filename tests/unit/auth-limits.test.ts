import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  computeJwtExpiresAt,
  DEFAULT_ACCESS_TOKEN_MAX_AGE_SECONDS,
  DEFAULT_JWT_MAX_AGE_SECONDS,
  DEFAULT_LOGIN_MAX_ATTEMPTS_PER_EMAIL,
  DEFAULT_LOGIN_MAX_ATTEMPTS_PER_IP,
  DEFAULT_LOGIN_RATE_LIMIT_WINDOW,
  DEFAULT_REFRESH_TOKEN_MAX_AGE_SECONDS,
  getAccessTokenMaxAgeSeconds,
  getJwtMaxAgeSeconds,
  getLoginMaxAttemptsPerEmail,
  getLoginMaxAttemptsPerIp,
  getLoginRateLimitWindow,
  getRefreshTokenMaxAgeSeconds,
  isJwtExpired,
} from "@/lib/auth/limits";

describe("env-driven JWT and login limits", () => {
  beforeEach(() => {
    vi.stubEnv("ACCESS_TOKEN_MAX_AGE_SECONDS", "");
    vi.stubEnv("REFRESH_TOKEN_MAX_AGE_SECONDS", "");
    vi.stubEnv("JWT_MAX_AGE_SECONDS", "");
    vi.stubEnv("LOGIN_MAX_ATTEMPTS_PER_EMAIL", "");
    vi.stubEnv("LOGIN_MAX_ATTEMPTS_PER_IP", "");
    vi.stubEnv("LOGIN_RATE_LIMIT_WINDOW", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("falls back to safe defaults when env vars are unset or invalid", () => {
    expect(getJwtMaxAgeSeconds()).toBe(DEFAULT_JWT_MAX_AGE_SECONDS);
    expect(getLoginMaxAttemptsPerEmail()).toBe(
      DEFAULT_LOGIN_MAX_ATTEMPTS_PER_EMAIL,
    );
    expect(getLoginMaxAttemptsPerIp()).toBe(DEFAULT_LOGIN_MAX_ATTEMPTS_PER_IP);
    expect(getLoginRateLimitWindow()).toBe(DEFAULT_LOGIN_RATE_LIMIT_WINDOW);

    vi.stubEnv("JWT_MAX_AGE_SECONDS", "10"); // below 60s safety floor
    vi.stubEnv("LOGIN_MAX_ATTEMPTS_PER_EMAIL", "-5");
    vi.stubEnv("LOGIN_MAX_ATTEMPTS_PER_IP", "abc");
    vi.stubEnv("LOGIN_RATE_LIMIT_WINDOW", "invalid");

    expect(getJwtMaxAgeSeconds()).toBe(DEFAULT_JWT_MAX_AGE_SECONDS);
    expect(getLoginMaxAttemptsPerEmail()).toBe(
      DEFAULT_LOGIN_MAX_ATTEMPTS_PER_EMAIL,
    );
    expect(getLoginMaxAttemptsPerIp()).toBe(DEFAULT_LOGIN_MAX_ATTEMPTS_PER_IP);
    expect(getLoginRateLimitWindow()).toBe(DEFAULT_LOGIN_RATE_LIMIT_WINDOW);
  });

  it("reads custom access and refresh token lifetimes and enforces refresh >= access", () => {
    expect(getAccessTokenMaxAgeSeconds()).toBe(
      DEFAULT_ACCESS_TOKEN_MAX_AGE_SECONDS,
    );
    expect(getRefreshTokenMaxAgeSeconds()).toBe(
      DEFAULT_REFRESH_TOKEN_MAX_AGE_SECONDS,
    );

    vi.stubEnv("ACCESS_TOKEN_MAX_AGE_SECONDS", "600");
    vi.stubEnv("REFRESH_TOKEN_MAX_AGE_SECONDS", "86400");
    expect(getAccessTokenMaxAgeSeconds()).toBe(600);
    expect(getRefreshTokenMaxAgeSeconds()).toBe(86400);

    // Refresh ceiling is always at least the access lifetime
    vi.stubEnv("ACCESS_TOKEN_MAX_AGE_SECONDS", "1200");
    vi.stubEnv("REFRESH_TOKEN_MAX_AGE_SECONDS", "300");
    expect(getRefreshTokenMaxAgeSeconds()).toBe(1200);
  });

  it("reads custom JWT session lifetime and login rate limits from env", () => {
    vi.stubEnv("JWT_MAX_AGE_SECONDS", "3600");
    vi.stubEnv("LOGIN_MAX_ATTEMPTS_PER_EMAIL", "5");
    vi.stubEnv("LOGIN_MAX_ATTEMPTS_PER_IP", "30");
    vi.stubEnv("LOGIN_RATE_LIMIT_WINDOW", "5 m");

    expect(getJwtMaxAgeSeconds()).toBe(3600);
    expect(getLoginMaxAttemptsPerEmail()).toBe(5);
    expect(getLoginMaxAttemptsPerIp()).toBe(30);
    expect(getLoginRateLimitWindow()).toBe("5 m");
  });

  it("computes and enforces strict JWT expiration timestamps", () => {
    vi.stubEnv("JWT_MAX_AGE_SECONDS", "120");
    const loginTime = 1_700_000_000_000;
    const expiresAt = computeJwtExpiresAt(loginTime);

    expect(expiresAt).toBe(loginTime + 120_000);
    expect(isJwtExpired(expiresAt, loginTime + 119_999)).toBe(false);
    expect(isJwtExpired(expiresAt, loginTime + 120_000)).toBe(true);
    expect(isJwtExpired(expiresAt, loginTime + 125_000)).toBe(true);
    expect(isJwtExpired(undefined, loginTime)).toBe(false);
  });
});
