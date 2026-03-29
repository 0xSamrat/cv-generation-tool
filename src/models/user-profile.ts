import mongoose, { Schema, type Document } from "mongoose";

export interface IUserProfile extends Document {
  userId: mongoose.Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  phone: string;
  city: string;
  residenceCountry: string;
  workCountries: string[];
  workAuthorized: string;
  previouslyEmployed: string;
  currentEmployer: string;
  currentJobTitle: string;
  createdAt: Date;
  updatedAt: Date;
}

const userProfileSchema = new Schema<IUserProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    firstName: { type: String, default: "" },
    lastName: { type: String, default: "" },
    email: { type: String, default: "" },
    countryCode: { type: String, default: "+1" },
    phone: { type: String, default: "" },
    city: { type: String, default: "" },
    residenceCountry: { type: String, default: "" },
    workCountries: [{ type: String }],
    workAuthorized: { type: String, default: "Yes" },
    previouslyEmployed: { type: String, default: "No" },
    currentEmployer: { type: String, default: "" },
    currentJobTitle: { type: String, default: "" },
  },
  { timestamps: true }
);

export const UserProfile =
  mongoose.models.UserProfile || mongoose.model<IUserProfile>("UserProfile", userProfileSchema);
