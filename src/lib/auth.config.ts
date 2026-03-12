import Google from "next-auth/providers/google";
import type { NextAuthConfig } from "next-auth";

/**
 * Shared auth configuration — Edge-compatible (no Node.js modules).
 * Used by middleware for session checks.
 */
export const authConfig: NextAuthConfig = {
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
};
