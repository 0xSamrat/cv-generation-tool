import type { PlatformHandler, CvContactData, FormFillingResult } from "./types";
import { fillField, uploadFile, waitForSelector, sleep } from "./dom-utils";

export const workdayHandler: PlatformHandler = {
  name: "workday",

  matches(url: string): boolean {
    return /\.myworkdayjobs\.com|\.wd\d+\.myworkdaysite\.com|\.workday\.com\/.*\/job/.test(url);
  },

  async fillApplication(cvData: CvContactData, pdfBlob?: ArrayBuffer): Promise<FormFillingResult> {
    let filled = 0;
    const needsManual: string[] = [];

    // Upload resume first — Workday often auto-fills from resume
    if (pdfBlob) {
      const fileInput = await waitForSelector(
        'input[data-automation-id="file-upload-input-ref"], input[type="file"]',
        5000
      ) as HTMLInputElement | null;
      if (fileInput) {
        uploadFile(fileInput, pdfBlob, "resume.pdf");
        filled++;
        await sleep(2000); // Wait for auto-parse
      } else {
        needsManual.push("Resume upload");
      }
    }

    // Fill fields using data-automation-id attributes
    const automationFields: [string, string][] = [
      ['input[data-automation-id="legalNameSection_firstName"]', cvData.firstName],
      ['input[data-automation-id="legalNameSection_lastName"]', cvData.lastName],
      ['input[data-automation-id="email"]', cvData.email],
      ['input[data-automation-id="phone-number"]', cvData.phone],
      ['input[data-automation-id="addressSection_city"]', cvData.location || ""],
    ];

    for (const [sel, value] of automationFields) {
      if (!value) continue;
      const el = document.querySelector(sel) as HTMLInputElement;
      if (el && !el.value.trim()) {
        fillField(el, value);
        filled++;
      }
    }

    // Also try generic label-based matching for fields without automation IDs
    const inputs = document.querySelectorAll<HTMLInputElement>(
      'input[type="text"], input[type="email"], input[type="tel"]'
    );
    for (const input of inputs) {
      if (input.value.trim()) continue;
      if (input.dataset.automationId) continue; // Already handled

      const label = getFieldLabel(input).toLowerCase();
      let value = "";
      if (label.includes("first") && label.includes("name")) value = cvData.firstName;
      else if (label.includes("last") && label.includes("name")) value = cvData.lastName;
      else if (label.includes("email")) value = cvData.email;
      else if (label.includes("phone")) value = cvData.phone;
      else if (label.includes("linkedin")) value = cvData.linkedin || "";
      else if (label.includes("city") || label.includes("location")) value = cvData.location || "";

      if (value) {
        fillField(input, value);
        filled++;
      }
    }

    const total = document.querySelectorAll("input:not([type='hidden']):not([type='submit']), select, textarea").length;
    return { filled, total, needsManual };
  },

  async submit(): Promise<{ success: boolean }> {
    // Navigate through steps first
    const maxSteps = 6;
    for (let i = 0; i < maxSteps; i++) {
      const submitBtn = document.querySelector<HTMLElement>(
        'button[data-automation-id="bottom-navigation-next-button"]'
      );
      if (!submitBtn) break;

      const btnText = submitBtn.textContent?.trim().toLowerCase() || "";
      if (btnText.includes("submit")) {
        submitBtn.click();
        return { success: true };
      }

      // It's a "Next" button — don't auto-advance, let user handle
      break;
    }

    // Try generic submit
    const buttons = document.querySelectorAll<HTMLButtonElement>("button");
    for (const btn of buttons) {
      if (btn.textContent?.trim().toLowerCase() === "submit") {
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
  const group = el.closest('[data-automation-id*="formField"], .css-1n94dln');
  if (group) {
    const label = group.querySelector("label");
    if (label) return label.textContent?.trim() || "";
  }
  return el.getAttribute("aria-label") || (el as HTMLInputElement).placeholder || "";
}
