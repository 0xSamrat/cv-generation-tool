import type { PlatformHandler, CvContactData, FormFillingResult } from "./types";
import { fillField, uploadFile, waitForSelector, sleep } from "./dom-utils";

export const greenhouseHandler: PlatformHandler = {
  name: "greenhouse",

  matches(url: string): boolean {
    return /boards\.greenhouse\.io|\.greenhouse\.io\//.test(url);
  },

  async fillApplication(cvData: CvContactData, pdfBlob?: ArrayBuffer): Promise<FormFillingResult> {
    let filled = 0;
    const needsManual: string[] = [];

    const fieldMap: [string, string][] = [
      ["#first_name", cvData.firstName],
      ["#last_name", cvData.lastName],
      ["#email", cvData.email],
      ["#phone", cvData.phone],
    ];

    for (const [sel, value] of fieldMap) {
      if (!value) continue;
      const el = document.querySelector(sel) as HTMLInputElement;
      if (el) {
        fillField(el, value);
        filled++;
      } else {
        needsManual.push(sel);
      }
    }

    // LinkedIn / website custom fields
    const allInputs = document.querySelectorAll<HTMLInputElement>("input[type='text'], input[type='url']");
    for (const input of allInputs) {
      const label = getFieldLabel(input).toLowerCase();
      if (label.includes("linkedin") && cvData.linkedin) {
        fillField(input, cvData.linkedin);
        filled++;
      } else if ((label.includes("website") || label.includes("portfolio")) && cvData.website) {
        fillField(input, cvData.website);
        filled++;
      } else if (label.includes("github") && cvData.github) {
        fillField(input, cvData.github);
        filled++;
      }
    }

    // Resume upload
    if (pdfBlob) {
      const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]#resume, input[type="file"][name*="resume"]');
      if (fileInput) {
        uploadFile(fileInput, pdfBlob, "resume.pdf");
        filled++;
      } else {
        // Try any file input
        const anyFile = document.querySelector<HTMLInputElement>('input[type="file"]');
        if (anyFile) {
          uploadFile(anyFile, pdfBlob, "resume.pdf");
          filled++;
        } else {
          needsManual.push("Resume upload");
        }
      }
    }

    const total = document.querySelectorAll("input:not([type='hidden']):not([type='submit']), select, textarea").length;
    return { filled, total, needsManual };
  },

  async submit(): Promise<{ success: boolean }> {
    const btn = document.querySelector<HTMLElement>('input#submit_app[type="submit"], button[type="submit"]');
    if (btn) {
      btn.click();
      return { success: true };
    }
    return { success: false };
  },
};

function getFieldLabel(el: HTMLElement): string {
  if (el.id) {
    const label = document.querySelector(`label[for="${el.id}"]`);
    if (label) return label.textContent?.trim() || "";
  }
  const parent = el.closest(".field, .form-group, div");
  if (parent) {
    const label = parent.querySelector("label");
    if (label) return label.textContent?.trim() || "";
  }
  return el.getAttribute("aria-label") || (el as HTMLInputElement).placeholder || "";
}
