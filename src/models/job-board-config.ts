import mongoose, { Schema, type Document } from "mongoose";

export interface IJobBoardConfig extends Document {
  name: string;
  urlPatterns: string[];
  selectors: {
    jobDescription: string;
    jobTitle: string;
    company: string;
    applyButton: string;
  };
  formFieldMappings: {
    selector: string;
    profileField: string;
  }[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const JobBoardConfigSchema = new Schema<IJobBoardConfig>(
  {
    name: { type: String, required: true },
    urlPatterns: [{ type: String }],
    selectors: {
      jobDescription: { type: String, default: "" },
      jobTitle: { type: String, default: "" },
      company: { type: String, default: "" },
      applyButton: { type: String, default: "" },
    },
    formFieldMappings: [
      {
        selector: { type: String, required: true },
        profileField: { type: String, required: true },
        _id: false,
      },
    ],
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const JobBoardConfig =
  mongoose.models.JobBoardConfig ||
  mongoose.model<IJobBoardConfig>("JobBoardConfig", JobBoardConfigSchema);
