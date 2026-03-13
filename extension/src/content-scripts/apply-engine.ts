import type { ContentMessage, PageAnalysis, DetectedField } from "../types/messages";

// Listen for messages from service worker
chrome.runtime.onMessage.addListener((message: ContentMessage, _sender, sendResponse) => {
  handleMessage(message).then(sendResponse);
  return true;
});

async function handleMessage(message: ContentMessage): Promise<unknown> {
  switch (message.type) {
    case "ANALYZE_PAGE":
      return analyzePage();
    case "CLICK_APPLY":
      return clickApply(message.selector);
    case "FILL_FORM":
      return fillForm(message.cvData, message.knownFields, message.pdfBlob);
    case "SUBMIT_FORM":
      return submitForm();
    default:
      return { error: "Unknown message type" };
  }
}

function analyzePage(): PageAnalysis {
  // Check for CAPTCHA
  const captchaSelectors = [
    'iframe[src*="recaptcha"]',
    'iframe[src*="hcaptcha"]',
    'iframe[src*="challenges.cloudflare"]',
    ".g-recaptcha",
    ".h-captcha",
  ];
  for (const sel of captchaSelectors) {
    if (document.querySelector(sel)) {
      return { type: "CAPTCHA" };
    }
  }

  // Check for login wall
  const hasPasswordField = !!document.querySelector('input[type="password"]');
  const loginKeywords = ["sign in", "log in", "login", "create account", "sign up"];
  const bodyText = document.body.innerText.toLowerCase().slice(0, 2000);
  const hasLoginText = loginKeywords.some((kw) => bodyText.includes(kw));
  const loginUrl = /\/(login|signin|auth)/i.test(window.location.pathname);

  if (hasPasswordField && (hasLoginText || loginUrl)) {
    return { type: "LOGIN_WALL" };
  }

  // Check for apply button
  const applyKeywords = ["apply now", "apply", "quick apply", "easy apply"];
  const buttons = document.querySelectorAll("button, a[role='button'], a.btn, a.button");
  for (const btn of buttons) {
    const text = btn.textContent?.trim().toLowerCase() || "";
    if (applyKeywords.some((kw) => text === kw || text.startsWith(kw))) {
      const selector = generateSelector(btn as HTMLElement);
      return { type: "APPLY_BUTTON_FOUND", selector };
    }
  }

  // Check for form
  const forms = document.querySelectorAll("form");
  if (forms.length > 0) {
    const fields = detectFormFields(forms[0]);
    if (fields.length > 0) {
      return { type: "FORM_FOUND", fields };
    }
  }

  return { type: "UNKNOWN" };
}

function detectFormFields(form: HTMLFormElement): DetectedField[] {
  const fields: DetectedField[] = [];
  const inputs = form.querySelectorAll("input, select, textarea");

  for (const input of inputs) {
    const el = input as HTMLInputElement;
    if (el.type === "hidden" || el.type === "submit") continue;

    const label = findLabel(el);
    fields.push({
      selector: generateSelector(el),
      label: label || el.placeholder || el.name || "",
      fieldType: (el.type || el.tagName.toLowerCase()) as DetectedField["fieldType"],
      name: el.name,
      placeholder: el.placeholder,
    });
  }

  return fields;
}

function findLabel(el: HTMLElement): string {
  // Check for associated label via `for` attribute
  const id = el.id;
  if (id) {
    const label = document.querySelector(`label[for="${id}"]`);
    if (label) return label.textContent?.trim() || "";
  }

  // Check parent label
  const parentLabel = el.closest("label");
  if (parentLabel) return parentLabel.textContent?.trim() || "";

  // Check aria-label
  const ariaLabel = el.getAttribute("aria-label");
  if (ariaLabel) return ariaLabel;

  return "";
}

function generateSelector(el: HTMLElement): string {
  if (el.id) return `#${el.id}`;
  if ((el as HTMLInputElement).name) return `[name="${(el as HTMLInputElement).name}"]`;

  // Generate a path-based selector
  const parts: string[] = [];
  let current: HTMLElement | null = el;
  while (current && current !== document.body) {
    let selector = current.tagName.toLowerCase();
    if (current.id) {
      selector = `#${current.id}`;
      parts.unshift(selector);
      break;
    }
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        (c) => c.tagName === current!.tagName
      );
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }
    parts.unshift(selector);
    current = current.parentElement;
  }
  return parts.join(" > ");
}

function clickApply(selector: string): { success: boolean } {
  const btn = document.querySelector(selector) as HTMLElement;
  if (btn) {
    btn.click();
    return { success: true };
  }
  return { success: false };
}

function fillField(el: HTMLInputElement, value: string): void {
  const nativeSet = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value"
  )?.set;
  if (nativeSet) {
    nativeSet.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function fillForm(
  cvData: unknown,
  knownFields: Record<string, string>,
  _pdfBlob?: ArrayBuffer
): { filled: number; total: number } {
  const cv = cvData as {
    contact?: {
      name?: string;
      email?: string;
      phone?: string;
      linkedin?: string;
      github?: string;
      website?: string;
      location?: string;
    };
  };

  const contact = cv?.contact || {};
  const nameParts = (contact.name || "").split(" ");
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  // Field label → value mapping
  const fieldMap: Record<string, string> = {
    "first name": firstName,
    "first": firstName,
    "given name": firstName,
    "last name": lastName,
    "last": lastName,
    "family name": lastName,
    "surname": lastName,
    "full name": contact.name || "",
    "name": contact.name || "",
    "email": contact.email || "",
    "e-mail": contact.email || "",
    "phone": contact.phone || "",
    "telephone": contact.phone || "",
    "mobile": contact.phone || "",
    "linkedin": contact.linkedin || "",
    "github": contact.github || "",
    "website": contact.website || "",
    "portfolio": contact.website || "",
    "city": contact.location || "",
    "location": contact.location || "",
    ...knownFields,
  };

  const inputs = document.querySelectorAll("input, select, textarea");
  let filled = 0;

  for (const input of inputs) {
    const el = input as HTMLInputElement;
    if (el.type === "hidden" || el.type === "submit" || el.type === "file") continue;

    const label = findLabel(el).toLowerCase();
    const name = (el.name || "").toLowerCase();
    const placeholder = (el.placeholder || "").toLowerCase();

    // Try to match against field map
    for (const [key, value] of Object.entries(fieldMap)) {
      if (!value) continue;
      if (label.includes(key) || name.includes(key) || placeholder.includes(key)) {
        fillField(el, value);
        filled++;
        break;
      }
    }
  }

  return { filled, total: inputs.length };
}

function submitForm(): { success: boolean } {
  // Try submit button
  const submitBtn =
    document.querySelector('button[type="submit"]') ||
    document.querySelector('input[type="submit"]');

  if (submitBtn) {
    (submitBtn as HTMLElement).click();
    return { success: true };
  }

  // Try buttons with submit-like text
  const buttons = document.querySelectorAll("button");
  const submitKeywords = ["submit", "apply", "send application", "send"];
  for (const btn of buttons) {
    const text = btn.textContent?.trim().toLowerCase() || "";
    if (submitKeywords.some((kw) => text === kw || text.startsWith(kw))) {
      btn.click();
      return { success: true };
    }
  }

  return { success: false };
}
