import mongoose, { Schema, type Document } from "mongoose";

export interface IMcpJobQueue extends Document {
  userId: mongoose.Types.ObjectId;
  jobs: {
    title: string;
    company: string;
    url: string;
    location?: string;
    description?: string;
  }[];
  createdAt: Date;
}

const McpJobQueueSchema = new Schema<IMcpJobQueue>(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    jobs: [
      {
        title: { type: String, required: true },
        company: { type: String, required: true },
        url: { type: String, required: true },
        location: { type: String, default: "" },
        description: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true }
);

// TTL index: auto-delete after 5 minutes
McpJobQueueSchema.index({ createdAt: 1 }, { expireAfterSeconds: 300 });

export const McpJobQueue =
  mongoose.models.McpJobQueue ||
  mongoose.model<IMcpJobQueue>("McpJobQueue", McpJobQueueSchema);
