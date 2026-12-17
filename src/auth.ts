import "@auth/core/jwt";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Role } from "@/generated/prisma/enums";
import { authenticate } from "@/lib/auth/credentials";
import { getRefreshTokenMaxAgeSeconds, isJwtExpired } from "@/lib/auth/limits";
import {
  issueTokenPair,
  revokeRefreshToken,
  rotateRefreshToken,
} from "@/lib/auth/tokens";
import { db } from "@/lib/db";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role } & DefaultSession["user"];
    accessTokenExpiresAt?: number;
  }

  interface User {
    role: Role;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: Role;
    accessTokenExpiresAt?: number;
    refreshToken?: string;
    refreshTokenExpiresAt?: number;
    refreshTokenFamilyId?: string;
  }
}

const refreshMaxAgeSeconds = getRefreshTokenMaxAgeSeconds();

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  pages: { signIn: "/login" },
  session: {
    strategy: "jwt",
    maxAge: refreshMaxAgeSeconds,
  },
  jwt: {
    maxAge: refreshMaxAgeSeconds,
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: { type: "password" } },
      authorize: authenticate,
    }),
  ],
  events: {
    async signOut(message) {
      if ("token" in message && message.token?.refreshToken) {
        try {
          await revokeRefreshToken(message.token.refreshToken);
        } catch {
          // Best-effort revocation; cookie is cleared by Auth.js regardless.
        }
      }
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      // Initial sign-in: issue a short-lived access token window + rotating refresh token.
      if (user?.id) {
        const pair = await issueTokenPair(user.id);
        return {
          ...token,
          sub: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          accessTokenExpiresAt: pair.accessTokenExpiresAt,
          refreshToken: pair.refreshToken,
          refreshTokenExpiresAt: pair.refreshTokenExpiresAt,
          refreshTokenFamilyId: pair.refreshTokenFamilyId,
        };
      }

      if (!token.sub || !token.refreshToken) {
        return null;
      }

      // Enforce hard refresh-token session ceiling from `.env.local`.
      if (isJwtExpired(token.refreshTokenExpiresAt)) {
        await revokeRefreshToken(token.refreshToken).catch(() => undefined);
        return null;
      }

      // Access token expired -> rotate the opaque refresh token atomically.
      if (isJwtExpired(token.accessTokenExpiresAt)) {
        const rotated = await rotateRefreshToken(token.refreshToken);
        if (!rotated.ok) {
          return null;
        }
        return {
          ...token,
          sub: rotated.user.id,
          name: rotated.user.name,
          email: rotated.user.email,
          role: rotated.user.role,
          accessTokenExpiresAt: rotated.accessTokenExpiresAt,
          refreshToken: rotated.refreshToken,
          refreshTokenExpiresAt: rotated.refreshTokenExpiresAt,
          refreshTokenFamilyId: rotated.refreshTokenFamilyId,
        };
      }

      // Access token still fresh -> verify account remains active and sync latest role.
      const current = await db.user.findUnique({
        where: { id: token.sub },
        select: { name: true, email: true, role: true, isActive: true },
      });
      if (!current?.isActive) {
        await revokeRefreshToken(token.refreshToken).catch(() => undefined);
        return null;
      }
      return {
        ...token,
        name: current.name,
        email: current.email,
        role: current.role,
      };
    },
    session({ session, token }) {
      if (
        !token.sub ||
        !token.role ||
        isJwtExpired(token.refreshTokenExpiresAt)
      ) {
        throw new Error("Sesi tidak valid.");
      }
      session.user.id = token.sub;
      session.user.role = token.role;
      if (token.name) session.user.name = token.name;
      if (token.email) session.user.email = token.email;
      // Expose only non-sensitive expiry timestamp; never expose refreshToken to client.
      session.accessTokenExpiresAt = token.accessTokenExpiresAt;
      return session;
    },
  },
});
