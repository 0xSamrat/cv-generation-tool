import type { PlatformHandler, CvContactData, FormFillingResult } from "./types";
import { fillField, uploadFile, waitForSelector, sleep } from "./dom-utils";

export const linkedinHandler: PlatformHandler = {
  name: "linkedin",

  matches(url: string, doc: Document): boolean {
    return /linkedin\.com\/jobs\//.test(url) && !!doc.querySelector(".jobs-apply-button, .jobs-apply-button--top-card");
  },

  async fillApplication(cvData: CvContactData, pdfBlob?: ArrayBuffer): Promise<FormFillingResult> {
    let filled = 0;
    const needsManual: string[] = [];
    let totalSteps = 0;

    // Click Easy Apply button if visible
    const applyBtn = document.querySelector<HTMLElement>(".jobs-apply-button, .jobs-apply-button--top-card button");
    if (applyBtn) {
      applyBtn.click();
      await sleep(1000);
    }

    // Wait for modal
    const modal = await waitForSelector(".jobs-easy-apply-modal, .artdeco-modal", 5000);
    if (!modal) {
      return { filled: 0, total: 0, needsManual: ["Could not open Easy Apply modal"] };
    }

    // Process multi-step form
    const maxSteps = 8;
    for (let step = 0; step < maxSteps; step++) {
      totalSteps++;
      await sleep(500);

      // Fill visible fields in current step
      const stepResult = await fillCurrentStep(modal as HTMLElement, cvData, pdfBlob);
      filled += stepResult.filled;
      needsManual.push(...stepResult.needsManual);

      // Check for "Review" or "Submit" button (last step)
      const submitBtn = modal.querySelector<HTMLElement>(
        'button[aria-label="Submit application"], button[aria-label="Review your application"]'
      );
      if (submitBtn) {
        break;
      }

      // Click "Next" / "Continue"
      const nextBtn = modal.querySelector<HTMLElement>(
        'button[aria-label="Continue to next step"], button[aria-label="Next"]'
      );
      if (nextBtn) {
        nextBtn.click();
        await sleep(800);
      } else {
        break;
      }
    }

    return { filled, total: totalSteps, needsManual };
  },

  async submit(): Promise<{ success: boolean }> {
    const modal = document.querySelector(".jobs-easy-apply-modal, .artdeco-modal");
    if (!modal) return { success: false };

    // Click Review first if present
    const reviewBtn = modal.querySelector<HTMLElement>('button[aria-label="Review your application"]');
    if (reviewBtn) {
      reviewBtn.click();
      await sleep(800);
    }

    const submitBtn = modal.querySelector<HTMLElement>('button[aria-label="Submit application"]');
    if (submitBtn) {
      submitBtn.click();
      return { success: true };
    }
    return { success: false };
  },
};

async function fillCurrentStep(
  container: HTMLElement,
  cvData: CvContactData,
  pdfBlob?: ArrayBuffer
): Promise<{ filled: number; needsManual: string[] }> {
  let filled = 0;
  const needsManual: string[] = [];

  // Text inputs
  const inputs = container.querySelectorAll<HTMLInputElement>(
    'input[type="text"], input[type="email"], input[type="tel"], input[type="url"], input:not([type])'
  );

  for (const input of inputs) {
    if (input.value && input.value.trim()) continue; // Skip pre-filled

    const label = getFieldLabel(input).toLowerCase();
    let value = "";

    if (label.includes("first") && label.includes("name")) value = cvData.firstName;
    else if (label.includes("last") && label.includes("name")) value = cvData.lastName;
    else if (label.includes("email")) value = cvData.email;
    else if (label.includes("phone") || label.includes("mobile")) value = cvData.phone;
    else if (label.includes("linkedin")) value = cvData.linkedin || "";
    else if (label.includes("city") || label.includes("location")) value = cvData.location || "";
    else if (label.includes("title") || label.includes("headline")) value = cvData.currentTitle || "";

    if (value) {
      fillField(input, value);
      filled++;
    }
  }

  // File upload (resume)
  if (pdfBlob) {
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (fileInput && !fileInput.files?.length) {
      uploadFile(fileInput, pdfBlob, "resume.pdf");
      filled++;
    }
  }

  return { filled, needsManual };
}

function getFieldLabel(el: HTMLElement): string {
  const id = el.id;
  if (id) {
    const label = document.querySelector(`label[for="${id}"]`);
    if (label) return label.textContent?.trim() || "";
  }
  const group = el.closest(".fb-dash-form-element, .artdeco-text-input");
  if (group) {
    const label = group.querySelector("label");
    if (label) return label.textContent?.trim() || "";
  }
  return el.getAttribute("aria-label") || (el as HTMLInputElement).placeholder || "";
}
