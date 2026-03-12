import NextAuth from "next-auth";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { MongoClient } from "mongodb";
import { connectDB } from "./db";
import { User } from "@/models/user";
import { authConfig } from "./auth.config";

// Raw MongoDB client for the NextAuth adapter
const clientPromise = (async () => {
  const uri = process.env.MONGODB_URI!;
  const client = new MongoClient(uri);
  await client.connect();
  return client;
})();

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: MongoDBAdapter(clientPromise),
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
