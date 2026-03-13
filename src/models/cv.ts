import mongoose, { Schema, type Document } from "mongoose";
import type { CvData } from "@/types/cv";

export interface ICv extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  cvData: CvData;
  pdfKey: string; // R2 storage key for original PDF
  createdAt: Date;
  updatedAt: Date;
}

const ContactSchema = new Schema(
  {
    name: { type: String, default: "" },
    title: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    location: { type: String, default: "" },
    linkedin: { type: String, default: "" },
    github: { type: String, default: "" },
    website: { type: String, default: "" },
  },
  { _id: false }
);

const ExperienceSchema = new Schema(
  {
    id: { type: String, required: true },
    company: { type: String, default: "" },
    title: { type: String, default: "" },
    location: { type: String, default: "" },
    startDate: { type: String, default: "" },
    endDate: { type: String, default: "" },
    bullets: [{ type: String }],
  },
  { _id: false }
);

const EducationSchema = new Schema(
  {
    id: { type: String, required: true },
    institution: { type: String, default: "" },
    degree: { type: String, default: "" },
    field: { type: String, default: "" },
    startDate: { type: String, default: "" },
    endDate: { type: String, default: "" },
    gpa: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { _id: false }
);

const SkillGroupSchema = new Schema(
  {
    id: { type: String, required: true },
    category: { type: String, default: "" },
    items: [{ type: String }],
  },
  { _id: false }
);

const ProjectSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, default: "" },
    description: { type: String, default: "" },
    technologies: [{ type: String }],
    url: { type: String, default: "" },
  },
  { _id: false }
);

const AchievementSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    date: { type: String, default: "" },
    url: { type: String, default: "" },
  },
  { _id: false }
);

const CvDataSchema = new Schema(
  {
    contact: { type: ContactSchema, default: () => ({}) },
    summary: { type: String, default: "" },
    experience: [ExperienceSchema],
    education: [EducationSchema],
    skills: [SkillGroupSchema],
    projects: [ProjectSchema],
    hackathons: [AchievementSchema],
    hackathonsSectionTitle: {
      type: String,
      default: "Hackathons & Achievements",
    },
    certifications: [{ type: String }],
    languages: [{ type: String }],
  },
  { _id: false }
);

const CvSchema = new Schema<ICv>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    cvData: { type: CvDataSchema, required: true },
    pdfKey: { type: String, default: "" },
  },
  { timestamps: true }
);

// Max 5 CVs per user enforced at API level
CvSchema.index({ userId: 1, createdAt: -1 });

export const Cv = mongoose.models.Cv || mongoose.model<ICv>("Cv", CvSchema);
