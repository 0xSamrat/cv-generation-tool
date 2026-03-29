import mongoose, { Schema, Document, Types } from "mongoose";

export interface IJob extends Document {
  userId: Types.ObjectId;
  title: string;
  company: string;
  url: string;
  location: string;
  description: string;
  source: "mcp" | "api";
  status: "pending" | "applying" | "applied" | "failed" | "removed";
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    company: { type: String, required: true },
    url: { type: String, required: true },
    location: { type: String, default: "" },
    description: { type: String, default: "" },
    source: { type: String, enum: ["mcp", "api"], default: "mcp" },
    status: {
      type: String,
      enum: ["pending", "applying", "applied", "failed", "removed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

jobSchema.index({ userId: 1, status: 1, createdAt: -1 });
jobSchema.index({ userId: 1, url: 1 }, { unique: true });

export const Job =
  (mongoose.models.Job as mongoose.Model<IJob>) ||
  mongoose.model<IJob>("Job", jobSchema);
