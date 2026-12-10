import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Role } from "@/generated/prisma/enums";
import {
  AuthorizationError,
  checkRoleAccess,
  isRoleAllowed,
} from "@/lib/auth/rbac";

export { AuthorizationError, checkRoleAccess };

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: Role;
}

const currentSession = cache(async () => {
  await io();
  return auth();
});

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await currentSession();
  return session?.user ?? null;
}

/**
 * Guard for Server Components and Pages. Redirects to `/login` or `/akses-ditolak`.
 */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isRoleAllowed(user.role, roles)) redirect("/akses-ditolak");
  return user;
}

/**
 * Guard for Route Handlers and Server Actions. Throws `AuthorizationError` instead of redirecting.
 */
export async function requireApiRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  return checkRoleAccess(user, roles);
}
