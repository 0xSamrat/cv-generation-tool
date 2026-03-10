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
            "You are a CV parser. Extract all information exactly as it appears — do not fabricate any details. If a section is missing, use an empty array or empty string.",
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
          content: `You are a CV tailoring expert. Given a structured CV and a job description, rewrite ONLY the summary and experience bullet points to better match the role. Reorder skills to put the most relevant ones first.

STRICT RULES:
- Do NOT change names, titles, companies, dates, institutions, or any factual field
- Do NOT invent skills or experience that are not already present
- Do NOT remove any entries — only reword bullets and the summary
- Keep all IDs exactly the same`,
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
