import Anthropic from "@anthropic-ai/sdk";
import type { CvData } from "@/types/cv";

const anthropic = new Anthropic();

// CvData schema expressed as a Claude tool definition
const cvDataTool: Anthropic.Messages.Tool = {
  name: "structure_cv",
  description:
    "Converts raw CV text into a structured JSON object. Extract all information accurately — do not invent or omit anything.",
  input_schema: {
    type: "object" as const,
    properties: {
      contact: {
        type: "object",
        properties: {
          name: { type: "string", description: "Full name" },
          email: { type: "string", description: "Email address" },
          phone: { type: "string", description: "Phone number" },
          location: { type: "string", description: "City, State/Country" },
          linkedin: { type: "string", description: "LinkedIn URL" },
          github: { type: "string", description: "GitHub URL" },
          website: { type: "string", description: "Personal website URL" },
        },
        required: ["name", "email", "phone", "location"],
      },
      summary: {
        type: "string",
        description:
          "Professional summary or objective. If none exists, write a brief one based on the CV content.",
      },
      experience: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Unique identifier (use format: exp-1, exp-2, etc.)",
            },
            company: { type: "string" },
            title: { type: "string", description: "Job title" },
            location: { type: "string" },
            startDate: {
              type: "string",
              description: "Start date (e.g. Jan 2023)",
            },
            endDate: {
              type: "string",
              description: "End date or 'Present'",
            },
            bullets: {
              type: "array",
              items: { type: "string" },
              description: "Achievement/responsibility bullet points",
            },
          },
          required: [
            "id",
            "company",
            "title",
            "location",
            "startDate",
            "endDate",
            "bullets",
          ],
        },
      },
      education: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Unique identifier (use format: edu-1, edu-2, etc.)",
            },
            institution: { type: "string" },
            degree: { type: "string", description: "e.g. Bachelor of Science" },
            field: {
              type: "string",
              description: "e.g. Computer Science",
            },
            startDate: { type: "string" },
            endDate: { type: "string" },
            gpa: { type: "string" },
            notes: {
              type: "string",
              description: "Honors, relevant coursework, etc.",
            },
          },
          required: [
            "id",
            "institution",
            "degree",
            "field",
            "startDate",
            "endDate",
          ],
        },
      },
      skills: {
        type: "array",
        items: { type: "string" },
        description: "List of skills (technical, soft, tools, etc.)",
      },
      projects: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description:
                "Unique identifier (use format: proj-1, proj-2, etc.)",
            },
            name: { type: "string" },
            description: { type: "string" },
            technologies: {
              type: "array",
              items: { type: "string" },
            },
            url: { type: "string" },
          },
          required: ["id", "name", "description", "technologies"],
        },
      },
      certifications: {
        type: "array",
        items: { type: "string" },
        description: "List of certifications",
      },
      languages: {
        type: "array",
        items: { type: "string" },
        description: "Spoken/written languages",
      },
    },
    required: [
      "contact",
      "summary",
      "experience",
      "education",
      "skills",
      "projects",
      "certifications",
      "languages",
    ],
  },
};

/**
 * Sends raw CV text to Claude and returns structured CvData.
 * Uses tool-call mode to guarantee valid, schema-conforming JSON.
 */
export async function parseCvWithClaude(rawText: string): Promise<CvData> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    tools: [cvDataTool],
    tool_choice: { type: "tool", name: "structure_cv" },
    messages: [
      {
        role: "user",
        content: `Parse the following CV/resume text into a structured format. Extract all information exactly as it appears — do not fabricate any details. If a section is missing, use an empty array or empty string.\n\n---\n\n${rawText}`,
      },
    ],
  });

  const toolUse = response.content.find(
    (block) => block.type === "tool_use"
  );

  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Claude did not return structured CV data");
  }

  return toolUse.input as CvData;
}
