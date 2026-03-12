import NextAuth from "next-auth";
import { connectDB } from "./db";
import { User } from "@/models/user";
import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        await connectDB();
        const user = await User.findOneAndUpdate(
          { email: profile.email },
          {
            $setOnInsert: {
              email: profile.email,
              name: profile.name || "",
              image: profile.picture || "",
              googleId: profile.sub || "",
              onboardingComplete: false,
            },
          },
          { upsert: true, new: true }
        );
        token.userId = user._id.toString();
        token.onboardingComplete = user.onboardingComplete;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.userId) {
        session.user.id = token.userId as string;
        (session as unknown as Record<string, unknown>).onboardingComplete =
          token.onboardingComplete;
      }
      return session;
    },
  },
});
