import type { PlatformHandler, CvContactData, FormFillingResult } from "./types";
import { fillField, uploadFile } from "./dom-utils";

export const leverHandler: PlatformHandler = {
  name: "lever",

  matches(url: string): boolean {
    return /jobs\.lever\.co/.test(url);
  },

  async fillApplication(cvData: CvContactData, pdfBlob?: ArrayBuffer): Promise<FormFillingResult> {
    let filled = 0;
    const needsManual: string[] = [];

    const fullName = `${cvData.firstName} ${cvData.lastName}`.trim();

    const fieldMap: [string, string][] = [
      ['input[name="name"]', fullName],
      ['input[name="email"]', cvData.email],
      ['input[name="phone"]', cvData.phone],
      ['input[name="urls[LinkedIn]"]', cvData.linkedin || ""],
      ['input[name="urls[GitHub]"]', cvData.github || ""],
      ['input[name="urls[Portfolio]"]', cvData.website || ""],
    ];

    for (const [sel, value] of fieldMap) {
      if (!value) continue;
      const el = document.querySelector(sel) as HTMLInputElement;
      if (el) {
        fillField(el, value);
        filled++;
      }
    }

    // Location
    if (cvData.location) {
      const locInput = document.querySelector('input[name="location"]') as HTMLInputElement;
      if (locInput) {
        fillField(locInput, cvData.location);
        filled++;
      }
    }

    // Resume
    if (pdfBlob) {
      const fileInput = document.querySelector<HTMLInputElement>('input[name="resume"], input[type="file"]');
      if (fileInput) {
        uploadFile(fileInput, pdfBlob, "resume.pdf");
        filled++;
      } else {
        needsManual.push("Resume upload");
      }
    }

    const total = document.querySelectorAll("input:not([type='hidden']):not([type='submit']), select, textarea").length;
    return { filled, total, needsManual };
  },

  async submit(): Promise<{ success: boolean }> {
    const btn = document.querySelector<HTMLElement>('button.postings-btn[type="submit"], button[type="submit"]');
    if (btn) {
      btn.click();
      return { success: true };
    }
    return { success: false };
  },
};
