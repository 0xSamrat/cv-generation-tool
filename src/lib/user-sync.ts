import { connectDB } from "./db";
import { User } from "@/models/user";
import type { DecodedIdToken } from "firebase-admin/auth";

/**
 * Find or create a MongoDB user from a Firebase decoded token.
 * Returns the MongoDB user _id as a string.
 */
export async function syncFirebaseUser(decoded: DecodedIdToken): Promise<string> {
  await connectDB();

  const user = await User.findOneAndUpdate(
    { firebaseUid: decoded.uid },
    {
      $setOnInsert: {
        firebaseUid: decoded.uid,
        email: decoded.email || "",
        name: decoded.name || decoded.email || "",
        image: decoded.picture || "",
        googleId: decoded.uid,
        onboardingComplete: false,
      },
    },
    { upsert: true, new: true }
  );

  return user._id.toString();
}
