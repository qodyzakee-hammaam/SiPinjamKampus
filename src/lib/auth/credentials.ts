import { compare } from "bcryptjs";
import { CredentialsSignin } from "@auth/core/errors";
import { z } from "zod";
import { isAllowedEmailDomain } from "@/lib/auth/email-domain";
import {
  getLoginMaxAttemptsPerEmail,
  getLoginMaxAttemptsPerIp,
  getLoginRateLimitWindow,
} from "@/lib/auth/limits";
import {
  clientIdentifier,
  isRateLimited,
  RateLimitUnavailableError,
} from "@/lib/rate-limit";
import { db } from "../db";

const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(1024),
});

class LoginAttemptError extends CredentialsSignin {
  constructor(public code: "rate_limited" | "temporarily_unavailable") {
    super();
  }
}

export async function authenticate(input: unknown, request: Request) {
  const parsed = credentials.safeParse(input);
  if (!parsed.success) return null;
  const { email, password } = parsed.data;
  if (!isAllowedEmailDomain(email)) return null;

  // Shared by the login form and the Auth.js credentials callback.
  const ip = clientIdentifier(request.headers, email);
  const emailLimit = getLoginMaxAttemptsPerEmail();
  const ipLimit = getLoginMaxAttemptsPerIp();
  const window = getLoginRateLimitWindow();
  try {
    if (
      (await isRateLimited("login-email", email, emailLimit, window)) ||
      (await isRateLimited("login-ip", ip, ipLimit, window))
    ) {
      throw new LoginAttemptError("rate_limited");
    }
  } catch (error) {
    if (error instanceof RateLimitUnavailableError) {
      throw new LoginAttemptError("temporarily_unavailable");
    }
    throw error;
  }

  const user = await db.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      passwordHash: true,
      isActive: true,
    },
  });
  if (
    !user?.isActive ||
    !user.passwordHash ||
    !(await compare(password, user.passwordHash))
  )
    return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
