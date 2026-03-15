import mongoose, { Schema, type Document } from "mongoose";
import type { CvData } from "@/types/cv";

export interface IUser extends Document {
  email: string;
  name: string;
  image: string;
  googleId: string;
  firebaseUid: string;
  // Onboarding profile
  targetRole: string;
  workAuthorization: string;
  yearsOfExperience: number;
  salaryExpectation: string;
  // Base CV
  baseCvData: CvData | null;
  baseCvPdfKey: string;
  preferredTemplateId: string;
  preferredAccentColor: string;
  // Progressive field learning
  knownFields: Map<string, string>;
  onboardingComplete: boolean;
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
    hackathonsSectionTitle: { type: String, default: "Hackathons & Achievements" },
    certifications: [{ type: String }],
    languages: [{ type: String }],
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    image: { type: String, default: "" },
    googleId: { type: String, required: true, unique: true },
    firebaseUid: { type: String, unique: true, sparse: true },
    // Onboarding profile
    targetRole: { type: String, default: "" },
    workAuthorization: { type: String, default: "" },
    yearsOfExperience: { type: Number, default: 0 },
    salaryExpectation: { type: String, default: "" },
    // Base CV
    baseCvData: { type: CvDataSchema, default: null },
    baseCvPdfKey: { type: String, default: "" },
    preferredTemplateId: { type: String, default: "professional" },
    preferredAccentColor: { type: String, default: "" },
    // Progressive field learning
    knownFields: { type: Map, of: String, default: () => new Map() },
    onboardingComplete: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const User =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
