export type { AiProvider } from "./types";
export { cvDataSchema } from "./schema";
export { OpenAiProvider } from "./openai-provider";

// ---------------------------------------------------------
// Active provider — change this one line to swap AI backends
// ---------------------------------------------------------
import { OpenAiProvider } from "./openai-provider";

export const ai = new OpenAiProvider();
