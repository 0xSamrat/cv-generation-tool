import mongoose, { Schema, Document, Types } from "mongoose";

export interface IApiKey extends Document {
  userId: Types.ObjectId;
  keyHash: string;
  keyPrefix: string;
  label: string;
  lastUsedAt: Date | null;
  createdAt: Date;
}

const apiKeySchema = new Schema<IApiKey>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    keyHash: { type: String, required: true, unique: true },
    keyPrefix: { type: String, required: true },
    label: { type: String, default: "Default" },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const ApiKey =
  (mongoose.models.ApiKey as mongoose.Model<IApiKey>) ||
  mongoose.model<IApiKey>("ApiKey", apiKeySchema);
