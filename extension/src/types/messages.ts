import type { LocalJob } from "./job";
import type { ExtractedField, CvContactData } from "../content-scripts/handlers/types";

// Messages from side panel / content script → service worker
export type BackgroundMessage =
  | { type: "GET_AUTH_STATE" }
  | { type: "LOGIN" }
  | { type: "LOGOUT" }
  | { type: "GET_JOBS" }
  | { type: "TOGGLE_JOB"; jobId: string }
  | { type: "REMOVE_JOB"; jobId: string }
  | { type: "START_APPLY"; cvId: string; templateId: string }
  | { type: "PAUSE_APPLY" }
  | { type: "RESUME_APPLY" }
  | { type: "GET_APPLY_STATE" }
  | { type: "GET_HISTORY" }
  | { type: "SAVE_LEARNED_FIELD"; label: string; value: string }
  | { type: "SAVE_LEARNED_FIELDS"; entries: Array<{ label: string; value: string }> }
  | { type: "GET_LEARNED_FIELDS" };

// Messages from service worker → content script (injected)
export type ContentMessage =
  | { type: "ANALYZE_PAGE" }
  | { type: "CLICK_APPLY"; selector: string }
  | { type: "FILL_FORM"; cvData: unknown; knownFields: Record<string, string>; pdfBlob?: ArrayBuffer }
  | { type: "SUBMIT_FORM" }
  | { type: "DETECT_PLATFORM" }
  | { type: "FILL_FORM_PLATFORM"; cvData: CvContactData; pdfBlob?: ArrayBuffer }
  | { type: "EXTRACT_FORM_FIELDS" }
  | { type: "FILL_FORM_AI_EXECUTE"; mappings: Array<{ selector: string; value: string; action: string }> }
  | { type: "COLLECT_USER_INPUTS" }
  | { type: "START_INPUT_OBSERVER" };

// Responses from content script
export type PageAnalysis =
  | { type: "LOGIN_WALL" }
  | { type: "CAPTCHA" }
  | { type: "APPLY_BUTTON_FOUND"; selector: string }
  | { type: "FORM_FOUND"; fields: DetectedField[] }
  | { type: "PLATFORM_DETECTED"; handler: string }
  | { type: "FORM_FIELDS_EXTRACTED"; fields: ExtractedField[] }
  | { type: "UNKNOWN" };

export interface DetectedField {
  selector: string;
  label: string;
  fieldType: "text" | "email" | "tel" | "url" | "file" | "select" | "textarea" | "radio" | "checkbox";
  name?: string;
  placeholder?: string;
}

export type { ExtractedField, CvContactData };
