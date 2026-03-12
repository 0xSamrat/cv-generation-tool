import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IApplication extends Document {
  userId: Types.ObjectId;
  jobTitle: string;
  company: string;
  jobUrl: string;
  jobDescription: string;
  status: "generated" | "submitted" | "failed" | "withdrawn";
  tailoredCvData: Record<string, unknown>;
  resumePdfUrl: string;
  errorLog: string[];
  appliedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    jobTitle: { type: String, default: "" },
    company: { type: String, default: "" },
    jobUrl: { type: String, default: "" },
    jobDescription: { type: String, default: "" },
    status: {
      type: String,
      enum: ["generated", "submitted", "failed", "withdrawn"],
      default: "generated",
    },
    tailoredCvData: { type: Schema.Types.Mixed, default: null },
    resumePdfUrl: { type: String, default: "" },
    errorLog: [{ type: String }],
    appliedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Compound index for efficient user queries sorted by date
ApplicationSchema.index({ userId: 1, createdAt: -1 });

export const Application =
  mongoose.models.Application ||
  mongoose.model<IApplication>("Application", ApplicationSchema);
