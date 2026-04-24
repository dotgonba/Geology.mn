import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users, type User } from "@/db/schema";

/**
 * Auth.js v5 config. Credentials provider only — email + bcrypt-hashed
 * password, backed by our `users` table.
 *
 * Legacy users imported from srcms_users have `password_legacy` set and
 * `password_hash` = null. Their first attempt to sign in fails; the UI
 * offers a reset link that drops a fresh password into password_hash.
 *
 * Session strategy: JWT. Stateless, no extra DB reads per request,
 * small token — right for a small admin audience.
 */

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: User["role"];
    } & DefaultSession["user"];
  }
  interface User {
    role: import("@/db/schema").User["role"];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").toLowerCase().trim();
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;
        const rows = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        const user = rows[0];
        if (!user) return null;
        // Legacy-only account — cannot authenticate, user must reset.
        if (!user.passwordHash) return null;
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;
        return {
          id: String(user.id),
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/mn/sign-in",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = String(token.id ?? "");
        session.user.role = (token.role as User["role"]) ?? "reader";
      }
      return session;
    },
  },
});
