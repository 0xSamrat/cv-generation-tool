import type { LocalJob } from "./job";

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
  | { type: "GET_HISTORY" };

// Messages from service worker → content script (injected)
export type ContentMessage =
  | { type: "ANALYZE_PAGE" }
  | { type: "CLICK_APPLY"; selector: string }
  | { type: "FILL_FORM"; cvData: unknown; knownFields: Record<string, string>; pdfBlob?: ArrayBuffer }
  | { type: "SUBMIT_FORM" };

// Responses from content script
export type PageAnalysis =
  | { type: "LOGIN_WALL" }
  | { type: "CAPTCHA" }
  | { type: "APPLY_BUTTON_FOUND"; selector: string }
  | { type: "FORM_FOUND"; fields: DetectedField[] }
  | { type: "UNKNOWN" };

export interface DetectedField {
  selector: string;
  label: string;
  fieldType: "text" | "email" | "tel" | "url" | "file" | "select" | "textarea" | "radio" | "checkbox";
  name?: string;
  placeholder?: string;
}
