import OpenAI from "openai";
import type { CvData } from "@/types/cv";
import type { AiProvider } from "./types";
import { cvDataSchema } from "./schema";

export class OpenAiProvider implements AiProvider {
  private client: OpenAI;
  private model: string;

  constructor(model = "gpt-4o-mini") {
    this.client = new OpenAI();
    this.model = model;
  }

  async parseCv(rawText: string): Promise<CvData> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: "system",
          content:
            "You are a CV parser. Extract all information exactly as it appears — do not fabricate any details. If a section is missing, use an empty array or empty string. Group skills into 3-6 meaningful categories (e.g. 'Programming Languages', 'Frameworks & Tools', 'Cloud & Infrastructure'). Extract the professional title/tagline if present under the name. Extract hackathons, competitions, awards, and achievements into the hackathons array. Use 'Hackathons & Achievements' as the default hackathonsSectionTitle, or use the actual section title from the CV if different.",
        },
        {
          role: "user",
          content: `Parse the following CV/resume text into a structured format.\n\n---\n\n${rawText}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "cv_data",
          strict: true,
          schema: cvDataSchema,
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("AI did not return structured CV data");
    }

    return JSON.parse(content) as CvData;
  }

  async tailorCv(cvData: CvData, jobDescription: string): Promise<CvData> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: "system",
          content: `You are an expert ATS (Applicant Tracking System) CV optimiser. Given a structured CV and a job description, tailor the CV to maximise ATS match score for this specific role.

STRATEGY:
1. KEYWORD MATCHING: Identify the top skills, tools, technologies, and qualifications mentioned in the job description. Ensure these exact keywords appear naturally in the summary, bullet points, and project descriptions. Use the EXACT phrasing from the job description (e.g. if the JD says "CI/CD pipelines", use that exact phrase, not "continuous integration").

2. SUMMARY: Rewrite to directly address the target role. Start with the candidate's years of experience + the target role title. Include 3-5 of the most important keywords from the job description. Keep it 2-3 sentences max.

3. PROFESSIONAL TITLE: Update contact.title to reflect the target role while staying truthful (e.g. if applying for "Senior Backend Engineer" and candidate is a "Full-Stack Engineer", change to "Senior Full-Stack & Backend Engineer").

4. EXPERIENCE BULLETS: Rewrite to emphasise responsibilities and achievements that align with the job requirements. Use strong action verbs. Include quantifiable metrics where possible (%, $, time saved, scale). Front-load the most relevant bullets in each position. Mirror the job description's language.

5. SKILL ORDERING: Reorder skill groups so the most relevant category appears first. Within each group, put the skills mentioned in the job description first. Do NOT add skills the candidate doesn't have.

6. PROJECT DESCRIPTIONS: Rewrite to highlight technologies and outcomes that match the job requirements.

7. HACKATHON DESCRIPTIONS: Rewrite to emphasise relevant technologies and achievements.

STRICT RULES:
- Do NOT change company names, job titles (experience titles), dates, institutions, or other factual fields
- Do NOT invent skills, experience, or achievements that don't exist in the original CV
- Do NOT remove any entries — only reword and reorder
- Do NOT change education details
- Keep all IDs exactly the same
- Keep certifications and languages unchanged
- Keep skill group categories and items intact — only reorder them
- Keep hackathonsSectionTitle unchanged`,
        },
        {
          role: "user",
          content: `Here is the CV data:\n${JSON.stringify(cvData, null, 2)}\n\n---\n\nHere is the job description:\n${jobDescription}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "cv_data",
          strict: true,
          schema: cvDataSchema,
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("AI did not return tailored CV data");
    }

    return JSON.parse(content) as CvData;
  }
}
