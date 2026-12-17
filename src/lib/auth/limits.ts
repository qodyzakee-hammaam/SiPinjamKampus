import type { Duration } from "@upstash/ratelimit";

export const DEFAULT_ACCESS_TOKEN_MAX_AGE_SECONDS = 15 * 60; // 15 minutes
export const MIN_ACCESS_TOKEN_MAX_AGE_SECONDS = 30; // 30 seconds safety floor

export const DEFAULT_REFRESH_TOKEN_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export const DEFAULT_JWT_MAX_AGE_SECONDS = 8 * 60 * 60; // 8 hours legacy fallback
export const MIN_JWT_MAX_AGE_SECONDS = 60; // 1 minute safety floor

export const DEFAULT_LOGIN_MAX_ATTEMPTS_PER_EMAIL = 10;
export const DEFAULT_LOGIN_MAX_ATTEMPTS_PER_IP = 60;
export const DEFAULT_LOGIN_RATE_LIMIT_WINDOW: Duration = "1 m";

const VALID_DURATION_RE = /^\d+\s*(ms|s|m|h|d)$/;

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  min = 1,
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return parsed;
}

/**
 * Lifetime (in seconds) of a short-lived Access Token before automatic refresh rotation.
 * Configured via `ACCESS_TOKEN_MAX_AGE_SECONDS` in `.env.local` (default: 900 = 15 menit).
 */
export function getAccessTokenMaxAgeSeconds(): number {
  return parsePositiveInt(
    process.env.ACCESS_TOKEN_MAX_AGE_SECONDS,
    DEFAULT_ACCESS_TOKEN_MAX_AGE_SECONDS,
    MIN_ACCESS_TOKEN_MAX_AGE_SECONDS,
  );
}

/**
 * Hard maximum lifetime (in seconds) of a Refresh Token login session.
 * Reads `REFRESH_TOKEN_MAX_AGE_SECONDS` (falls back to `JWT_MAX_AGE_SECONDS`, default: 604800 = 7 hari).
 * Always guaranteed to be at least `getAccessTokenMaxAgeSeconds()`.
 */
export function getRefreshTokenMaxAgeSeconds(): number {
  const accessSeconds = getAccessTokenMaxAgeSeconds();
  const hasExplicitRefresh = Boolean(
    process.env.REFRESH_TOKEN_MAX_AGE_SECONDS?.trim(),
  );
  const raw = hasExplicitRefresh
    ? process.env.REFRESH_TOKEN_MAX_AGE_SECONDS
    : process.env.JWT_MAX_AGE_SECONDS;
  const fallback = hasExplicitRefresh
    ? DEFAULT_REFRESH_TOKEN_MAX_AGE_SECONDS
    : process.env.JWT_MAX_AGE_SECONDS?.trim()
      ? DEFAULT_JWT_MAX_AGE_SECONDS
      : DEFAULT_REFRESH_TOKEN_MAX_AGE_SECONDS;

  const parsed = parsePositiveInt(raw, fallback, MIN_JWT_MAX_AGE_SECONDS);
  return Math.max(parsed, accessSeconds);
}

/**
 * Legacy helper kept for backwards compatibility; resolves to `JWT_MAX_AGE_SECONDS` or default 8h.
 */
export function getJwtMaxAgeSeconds(): number {
  return parsePositiveInt(
    process.env.JWT_MAX_AGE_SECONDS,
    DEFAULT_JWT_MAX_AGE_SECONDS,
    MIN_JWT_MAX_AGE_SECONDS,
  );
}

/**
 * Maximum login attempts per email address within `LOGIN_RATE_LIMIT_WINDOW`.
 * Configured via `LOGIN_MAX_ATTEMPTS_PER_EMAIL` in `.env.local` (default: 10).
 */
export function getLoginMaxAttemptsPerEmail(): number {
  return parsePositiveInt(
    process.env.LOGIN_MAX_ATTEMPTS_PER_EMAIL,
    DEFAULT_LOGIN_MAX_ATTEMPTS_PER_EMAIL,
    1,
  );
}

/**
 * Maximum login attempts per IP address within `LOGIN_RATE_LIMIT_WINDOW`.
 * Configured via `LOGIN_MAX_ATTEMPTS_PER_IP` in `.env.local` (default: 60).
 */
export function getLoginMaxAttemptsPerIp(): number {
  return parsePositiveInt(
    process.env.LOGIN_MAX_ATTEMPTS_PER_IP,
    DEFAULT_LOGIN_MAX_ATTEMPTS_PER_IP,
    1,
  );
}

/**
 * Sliding window duration for login rate limiting (e.g. `"1 m"`, `"5 m"`, `"15 m"`, `"1 h"`).
 * Configured via `LOGIN_RATE_LIMIT_WINDOW` in `.env.local` (default: `"1 m"`).
 */
export function getLoginRateLimitWindow(): Duration {
  const raw = process.env.LOGIN_RATE_LIMIT_WINDOW?.trim();
  if (!raw || !VALID_DURATION_RE.test(raw)) {
    return DEFAULT_LOGIN_RATE_LIMIT_WINDOW;
  }
  return raw as Duration;
}

export function computeJwtExpiresAt(nowMs = Date.now()): number {
  return nowMs + getJwtMaxAgeSeconds() * 1000;
}

export function isJwtExpired(
  expiresAtMs: number | undefined,
  nowMs = Date.now(),
): boolean {
  return typeof expiresAtMs === "number" && nowMs >= expiresAtMs;
}
