import type { PlatformHandler, CvContactData, FormFillingResult } from "./types";
import { fillField, uploadFile } from "./dom-utils";

export const ashbyHandler: PlatformHandler = {
  name: "ashby",

  matches(url: string, doc: Document): boolean {
    return /jobs\.ashbyhq\.com/.test(url) || !!doc.querySelector('[class*="ashby"]');
  },

  async fillApplication(cvData: CvContactData, pdfBlob?: ArrayBuffer): Promise<FormFillingResult> {
    let filled = 0;
    const needsManual: string[] = [];

    // Ashby uses standard inputs within field containers
    const inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input:not([type='hidden']):not([type='submit']):not([type='file']), textarea"
    );

    for (const input of inputs) {
      const label = getFieldLabel(input).toLowerCase();
      const name = (input.name || "").toLowerCase();
      const ph = (input.placeholder || "").toLowerCase();
      const match = label || name || ph;

      let value = "";
      if (match.includes("first") && match.includes("name")) value = cvData.firstName;
      else if (match.includes("last") && match.includes("name")) value = cvData.lastName;
      else if (match.includes("full") && match.includes("name")) value = `${cvData.firstName} ${cvData.lastName}`.trim();
      else if (match.includes("name") && !match.includes("company")) value = `${cvData.firstName} ${cvData.lastName}`.trim();
      else if (match.includes("email")) value = cvData.email;
      else if (match.includes("phone") || match.includes("mobile")) value = cvData.phone;
      else if (match.includes("linkedin")) value = cvData.linkedin || "";
      else if (match.includes("github")) value = cvData.github || "";
      else if (match.includes("website") || match.includes("portfolio")) value = cvData.website || "";
      else if (match.includes("location") || match.includes("city")) value = cvData.location || "";

      if (value) {
        fillField(input, value);
        filled++;
      }
    }

    // Resume
    if (pdfBlob) {
      const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
      if (fileInput) {
        uploadFile(fileInput, pdfBlob, "resume.pdf");
        filled++;
      } else {
        needsManual.push("Resume upload");
      }
    }

    const total = inputs.length + (pdfBlob ? 1 : 0);
    return { filled, total, needsManual };
  },

  async submit(): Promise<{ success: boolean }> {
    const buttons = document.querySelectorAll<HTMLButtonElement>('button[type="submit"], button');
    for (const btn of buttons) {
      if (btn.textContent?.trim().toLowerCase().includes("submit")) {
        btn.click();
        return { success: true };
      }
    }
    return { success: false };
  },
};

function getFieldLabel(el: HTMLElement): string {
  if (el.id) {
    const label = document.querySelector(`label[for="${el.id}"]`);
    if (label) return label.textContent?.trim() || "";
  }
  const container = el.closest(".ashby-application-form-field-entry, .field, [class*='field']");
  if (container) {
    const label = container.querySelector("label");
    if (label) return label.textContent?.trim() || "";
  }
  return el.getAttribute("aria-label") || (el as HTMLInputElement).placeholder || "";
}
