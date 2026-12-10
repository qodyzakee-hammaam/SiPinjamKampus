import "@auth/core/jwt";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Role } from "@/generated/prisma/enums";
import { authenticate } from "@/lib/auth/credentials";
import { db } from "@/lib/db";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role } & DefaultSession["user"];
  }

  interface User {
    role: Role;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: Role;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      credentials: { email: {}, password: { type: "password" } },
      authorize: authenticate,
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        return {
          ...token,
          sub: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      }
      if (!token.sub) return null;
      const current = await db.user.findUnique({
        where: { id: token.sub },
        select: { name: true, email: true, role: true, isActive: true },
      });
      if (!current?.isActive) return null;
      return {
        ...token,
        name: current.name,
        email: current.email,
        role: current.role,
      };
    },
    session({ session, token }) {
      if (!token.sub || !token.role) {
        throw new Error("Sesi tidak valid.");
      }
      session.user.id = token.sub;
      session.user.role = token.role;
      if (token.name) session.user.name = token.name;
      if (token.email) session.user.email = token.email;
      return session;
    },
  },
});
