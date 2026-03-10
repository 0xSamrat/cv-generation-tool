import type { CvData } from "@/types/cv";

/**
 * AI provider interface — implement this to swap between
 * OpenAI, Anthropic, Gemini, or any other LLM provider.
 */
export interface AiProvider {
  /** Parse raw CV text into structured CvData */
  parseCv(rawText: string): Promise<CvData>;

  /** Tailor existing CvData to match a job description */
  tailorCv(cvData: CvData, jobDescription: string): Promise<CvData>;
}
