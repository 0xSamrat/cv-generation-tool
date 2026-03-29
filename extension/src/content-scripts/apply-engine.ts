import type { ContentMessage, PageAnalysis, DetectedField } from "../types/messages";
import type { ExtractedField, CvContactData } from "./handlers/types";
import { findHandler, registerHandler } from "./handlers/registry";
import { fillField as domFillField, selectOption, selectRadio, checkInput, smartFill, fillCustomDropdown, uploadFile, sleep } from "./handlers/dom-utils";
import { greenhouseHandler } from "./handlers/greenhouse";
import { leverHandler } from "./handlers/lever";
import { ashbyHandler } from "./handlers/ashby";
import { linkedinHandler } from "./handlers/linkedin";
import { workdayHandler } from "./handlers/workday";

// Register all platform handlers
registerHandler(greenhouseHandler);
registerHandler(leverHandler);
registerHandler(ashbyHandler);
registerHandler(linkedinHandler);
registerHandler(workdayHandler);

// Only respond if this is the frame containing a form (iframe awareness)
function isRelevantFrame(): boolean {
  if (window.self === window.top) return true;
  return !!document.querySelector("form, input, select, textarea");
}

// Listen for messages from service worker
chrome.runtime.onMessage.addListener((message: ContentMessage, _sender, sendResponse) => {
  if (!isRelevantFrame()) return false;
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
    case "DETECT_PLATFORM":
      return detectPlatform();
    case "FILL_FORM_PLATFORM":
      return fillFormPlatform(message.cvData, message.pdfBlob);
    case "EXTRACT_FORM_FIELDS":
      return extractFormFields();
    case "FILL_FORM_AI_EXECUTE":
      return executeAiMappings(message.mappings);
    case "COLLECT_USER_INPUTS":
      return collectUserInputs();
    case "START_INPUT_OBSERVER":
      startInputObserver();
      return { success: true };
    default:
      return { error: "Unknown message type" };
  }
}

function detectPlatform(): { handler: string | null } {
  const handler = findHandler(window.location.href, document);
  return { handler: handler?.name || null };
}

async function fillFormPlatform(cvData: CvContactData, pdfBlob?: ArrayBuffer) {
  const handler = findHandler(window.location.href, document);
  if (!handler) return { error: "No handler found", filled: 0, total: 0, needsManual: [] };
  return handler.fillApplication(cvData, pdfBlob);
}

// ---- Field extraction (includes selects, radios, checkboxes, custom dropdowns) ----

function extractFormFields(): { fields: ExtractedField[] } {
  const fields: ExtractedField[] = [];
  const processedRadioNames = new Set<string>();

  // Native form elements
  const nativeInputs = document.querySelectorAll<HTMLElement>(
    "input:not([type='hidden']):not([type='submit']), select, textarea"
  );

  for (const el of nativeInputs) {
    const input = el as HTMLInputElement;
    const label = findLabel(el);
    const fieldType = getFieldType(el);

    // Deduplicate radio groups
    if (input.type === "radio") {
      if (!input.name || processedRadioNames.has(input.name)) continue;
      processedRadioNames.add(input.name);
      const radios = document.querySelectorAll<HTMLInputElement>(`input[name="${CSS.escape(input.name)}"]`);
      fields.push({
        selector: `[name="${CSS.escape(input.name)}"]`,
        label: label || input.name || "",
        fieldType: "radio",
        name: input.name,
        options: Array.from(radios).map((r) => findLabel(r) || r.value),
        required: input.required || input.getAttribute("aria-required") === "true",
      });
      continue;
    }

    const field: ExtractedField = {
      selector: generateSelector(el),
      label: label || input.placeholder || input.name || "",
      fieldType,
      name: input.name || undefined,
      placeholder: input.placeholder || undefined,
      required: input.required || input.getAttribute("aria-required") === "true",
    };

    if (el.tagName === "SELECT") {
      field.options = Array.from((el as HTMLSelectElement).options)
        .filter((o) => o.value)
        .map((o) => o.text.trim());
    }

    fields.push(field);
  }

  // Custom dropdown components (div-based selects)
  const customDropdowns = document.querySelectorAll<HTMLElement>(
    '[role="combobox"], [role="listbox"], [class*="select__control"], ' +
    '[class*="ant-select"], [class*="MuiSelect"], [class*="Select-control"], ' +
    '[data-testid*="select"], [class*="dropdown"][aria-haspopup]'
  );

  for (const dd of customDropdowns) {
    // Skip if we already captured this element or its container
    const sel = generateSelector(dd);
    if (fields.some((f) => f.selector === sel)) continue;

    const label = findLabel(dd);
    if (!label) continue; // Can't use unlabeled custom dropdowns

    // Try to find options
    const options: string[] = [];
    const innerOptions = dd.querySelectorAll('[role="option"]');
    if (innerOptions.length > 0) {
      innerOptions.forEach((o) => {
        const t = o.textContent?.trim();
        if (t) options.push(t);
      });
    }

    fields.push({
      selector: sel,
      label,
      fieldType: "select",
      options: options.length > 0 ? options : undefined,
    });
  }

  return { fields };
}

// ---- Execute AI mappings (handles all field types) ----

async function executeAiMappings(mappings: Array<{ selector: string; value: string; action: string }>): Promise<{ filled: number; total: number }> {
  let filled = 0;
  for (const m of mappings) {
    if (m.action === "skip" || !m.value) continue;

    const el = document.querySelector(m.selector) as HTMLElement;
    if (!el) continue;

    try {
      if (m.action === "fill") {
        if (await smartFill(el, m.value)) filled++;
      } else if (m.action === "select") {
        if (el.tagName === "SELECT") {
          if (selectOption(el as HTMLSelectElement, m.value)) filled++;
        } else if ((el as HTMLInputElement).type === "radio" && (el as HTMLInputElement).name) {
          if (selectRadio((el as HTMLInputElement).name, m.value)) filled++;
        } else {
          // Custom dropdown
          if (await fillCustomDropdown(el, m.value)) filled++;
        }
      } else if (m.action === "check") {
        const shouldCheck = ["true", "yes", "1", "on"].includes(m.value.toLowerCase());
        if (el.tagName === "INPUT" && ((el as HTMLInputElement).type === "checkbox" || (el as HTMLInputElement).type === "radio")) {
          checkInput(el as HTMLInputElement, shouldCheck);
          filled++;
        } else {
          // Might be a custom checkbox component
          el.click();
          filled++;
        }
      } else if (m.action === "radio") {
        const input = el as HTMLInputElement;
        if (input.name) {
          if (selectRadio(input.name, m.value)) filled++;
        }
      }
    } catch {
      // Skip problematic fields
    }
  }
  return { filled, total: mappings.length };
}

function getFieldType(el: HTMLElement): ExtractedField["fieldType"] {
  if (el.tagName === "SELECT") return "select";
  if (el.tagName === "TEXTAREA") return "textarea";
  const type = (el as HTMLInputElement).type || "text";
  const validTypes: ExtractedField["fieldType"][] = ["text", "email", "tel", "url", "file", "radio", "checkbox"];
  return validTypes.includes(type as ExtractedField["fieldType"]) ? (type as ExtractedField["fieldType"]) : "text";
}

// ---- Legacy fill function (now handles selects, radios, checkboxes too) ----

function analyzePage(): PageAnalysis {
  const captchaSelectors = [
    'iframe[src*="recaptcha"]', 'iframe[src*="hcaptcha"]',
    'iframe[src*="challenges.cloudflare"]', ".g-recaptcha", ".h-captcha",
  ];
  for (const sel of captchaSelectors) {
    if (document.querySelector(sel)) return { type: "CAPTCHA" };
  }

  const hasPasswordField = !!document.querySelector('input[type="password"]');
  const loginKeywords = ["sign in", "log in", "login", "create account", "sign up"];
  const bodyText = document.body.innerText.toLowerCase().slice(0, 2000);
  const hasLoginText = loginKeywords.some((kw) => bodyText.includes(kw));
  const loginUrl = /\/(login|signin|auth)/i.test(window.location.pathname);
  if (hasPasswordField && (hasLoginText || loginUrl)) return { type: "LOGIN_WALL" };

  const applyKeywords = ["apply now", "apply", "quick apply", "easy apply"];
  const buttons = document.querySelectorAll("button, a[role='button'], a.btn, a.button");
  for (const btn of buttons) {
    const text = btn.textContent?.trim().toLowerCase() || "";
    if (applyKeywords.some((kw) => text === kw || text.startsWith(kw))) {
      return { type: "APPLY_BUTTON_FOUND", selector: generateSelector(btn as HTMLElement) };
    }
  }

  const forms = document.querySelectorAll("form");
  if (forms.length > 0) {
    const fields = detectFormFields(forms[0]);
    if (fields.length > 0) return { type: "FORM_FOUND", fields };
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
  const id = el.id;
  if (id) {
    const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (label) return label.textContent?.trim() || "";
  }
  const parentLabel = el.closest("label");
  if (parentLabel) return parentLabel.textContent?.trim() || "";
  const ariaLabel = el.getAttribute("aria-label");
  if (ariaLabel) return ariaLabel;
  const ariaLabelledBy = el.getAttribute("aria-labelledby");
  if (ariaLabelledBy) {
    const labelEl = document.getElementById(ariaLabelledBy);
    if (labelEl) return labelEl.textContent?.trim() || "";
  }
  // Walk up to find a label in parent containers
  const containers = [
    el.closest(".field"), el.closest(".form-group"), el.closest(".form-field"),
    el.closest("[class*='field']"), el.closest("[class*='form-row']"),
    el.closest("[class*='question']"), el.closest("[data-testid]"),
  ];
  for (const container of containers) {
    if (!container) continue;
    const label = container.querySelector("label, legend, [class*='label'], [class*='Label']");
    if (label && label !== el.closest("label")) return label.textContent?.trim() || "";
  }
  return "";
}

function generateSelector(el: HTMLElement): string {
  if (el.id) return `#${CSS.escape(el.id)}`;
  if ((el as HTMLInputElement).name) return `[name="${CSS.escape((el as HTMLInputElement).name)}"]`;
  const parts: string[] = [];
  let current: HTMLElement | null = el;
  while (current && current !== document.body) {
    let selector = current.tagName.toLowerCase();
    if (current.id) {
      parts.unshift(`#${CSS.escape(current.id)}`);
      break;
    }
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter((c) => c.tagName === current!.tagName);
      if (siblings.length > 1) {
        selector += `:nth-of-type(${siblings.indexOf(current) + 1})`;
      }
    }
    parts.unshift(selector);
    current = current.parentElement;
  }
  return parts.join(" > ");
}

function clickApply(selector: string): { success: boolean } {
  const btn = document.querySelector(selector) as HTMLElement;
  if (btn) { btn.click(); return { success: true }; }
  return { success: false };
}

async function fillForm(
  cvData: unknown,
  knownFields: Record<string, string>,
  pdfBlob?: ArrayBuffer
): Promise<{ filled: number; total: number }> {
  const cv = cvData as {
    contact?: {
      name?: string; email?: string; phone?: string;
      linkedin?: string; github?: string; website?: string; location?: string;
    };
  };
  const contact = cv?.contact || {};
  const nameParts = (contact.name || "").split(" ");
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  const fieldMap: Record<string, string> = {
    "first name": firstName, "first": firstName, "given name": firstName,
    "last name": lastName, "last": lastName, "family name": lastName, "surname": lastName,
    "full name": contact.name || "", "name": contact.name || "",
    "email": contact.email || "", "e-mail": contact.email || "",
    "phone": contact.phone || "", "telephone": contact.phone || "", "mobile": contact.phone || "",
    "linkedin": contact.linkedin || "", "github": contact.github || "",
    "website": contact.website || "", "portfolio": contact.website || "",
    "city": contact.location || "", "location": contact.location || "",
    ...knownFields,
  };

  const allElements = document.querySelectorAll<HTMLElement>(
    "input:not([type='hidden']):not([type='submit']):not([type='file']), select, textarea"
  );
  let filled = 0;

  for (const el of allElements) {
    const label = findLabel(el).toLowerCase();
    const name = ((el as HTMLInputElement).name || "").toLowerCase();
    const placeholder = ((el as HTMLInputElement).placeholder || "").toLowerCase();

    for (const [key, value] of Object.entries(fieldMap)) {
      if (!value) continue;
      if (label.includes(key) || name.includes(key) || placeholder.includes(key)) {
        const success = await smartFill(el, value);
        if (success) filled++;
        break;
      }
    }
  }

  // Also try custom dropdowns
  const customDropdowns = document.querySelectorAll<HTMLElement>(
    '[role="combobox"], [role="listbox"], [class*="select__control"], ' +
    '[class*="ant-select"], [class*="MuiSelect"]'
  );
  for (const dd of customDropdowns) {
    const label = findLabel(dd).toLowerCase();
    for (const [key, value] of Object.entries(fieldMap)) {
      if (!value) continue;
      if (label.includes(key)) {
        if (await fillCustomDropdown(dd, value)) filled++;
        break;
      }
    }
  }

  // Upload resume PDF
  if (pdfBlob) {
    const fileInputs = document.querySelectorAll<HTMLInputElement>('input[type="file"]');
    for (const fileInput of fileInputs) {
      const fileLabel = findLabel(fileInput).toLowerCase();
      const fileName = (fileInput.name || "").toLowerCase();
      const accept = (fileInput.accept || "").toLowerCase();
      if (
        fileLabel.includes("resume") || fileLabel.includes("cv") ||
        fileName.includes("resume") || fileName.includes("cv") ||
        accept.includes("pdf") || accept.includes("application") ||
        fileInputs.length === 1
      ) {
        uploadFile(fileInput, pdfBlob, "resume.pdf");
        filled++;
        break;
      }
    }
  }

  return { filled, total: allElements.length };
}

function submitForm(): { success: boolean } {
  const handler = findHandler(window.location.href, document);
  if (handler) {
    handler.submit().then((result) => result);
  }
  const submitBtn =
    document.querySelector('button[type="submit"]') ||
    document.querySelector('input[type="submit"]');
  if (submitBtn) { (submitBtn as HTMLElement).click(); return { success: true }; }

  const buttons = document.querySelectorAll("button");
  for (const btn of buttons) {
    const text = btn.textContent?.trim().toLowerCase() || "";
    if (["submit", "apply", "send application", "send"].some((kw) => text === kw || text.startsWith(kw))) {
      btn.click();
      return { success: true };
    }
  }
  return { success: false };
}

// ---- Input learning: observe ALL user inputs and send to background ----

let observerStarted = false;

function startInputObserver(): void {
  if (observerStarted) return;
  observerStarted = true;

  // change captures select, checkbox, radio, and text fields after edit
  document.addEventListener("change", handleUserInput, true);
  // blur captures text/textarea when user tabs away
  document.addEventListener("blur", handleUserInput, true);
  // click captures radio/checkbox clicks
  document.addEventListener("click", handleClickInput, true);
}

function handleUserInput(e: Event): void {
  const el = e.target;
  if (!el || !(el instanceof HTMLElement)) return;
  const tag = el.tagName.toLowerCase();
  if (tag !== "input" && tag !== "select" && tag !== "textarea") return;

  const input = el as HTMLInputElement;
  if (input.type === "hidden" || input.type === "submit" || input.type === "password" || input.type === "file") return;

  const label = findLabel(el);
  if (!label) return;

  let value = "";

  if (tag === "select") {
    const sel = el as HTMLSelectElement;
    value = sel.options[sel.selectedIndex]?.text || sel.value || "";
  } else if (input.type === "checkbox") {
    value = input.checked ? "Yes" : "No";
  } else if (input.type === "radio") {
    if (!input.checked) return;
    // Get the label of the selected radio, not the group label
    const radioLabel = findLabel(input);
    if (radioLabel) {
      // Use the group's label as key, radio option's label/value as value
      const groupLabel = findRadioGroupLabel(input);
      if (groupLabel) {
        sendLearnedField(groupLabel, radioLabel || input.value);
        return;
      }
    }
    value = radioLabel || input.value;
  } else {
    value = input.value;
  }

  if (!value || !value.trim()) return;
  sendLearnedField(label, value.trim());
}

function handleClickInput(e: Event): void {
  const el = e.target;
  if (!el || !(el instanceof HTMLElement)) return;

  // Handle clicks on custom dropdown options
  const role = el.getAttribute("role");
  if (role === "option" || el.closest('[role="option"]')) {
    const option = role === "option" ? el : el.closest('[role="option"]') as HTMLElement;
    const listbox = option?.closest('[role="listbox"]');
    const combobox = listbox?.previousElementSibling as HTMLElement ||
                     document.querySelector(`[aria-controls="${listbox?.id}"]`) as HTMLElement;

    if (combobox) {
      const label = findLabel(combobox);
      const value = option?.textContent?.trim() || "";
      if (label && value) {
        sendLearnedField(label, value);
      }
    }
  }
}

function findRadioGroupLabel(radio: HTMLInputElement): string {
  // Try fieldset > legend
  const fieldset = radio.closest("fieldset");
  if (fieldset) {
    const legend = fieldset.querySelector("legend");
    if (legend) return legend.textContent?.trim() || "";
  }
  // Try parent container's label that's not the radio's own label
  const container = radio.closest(".field, .form-group, .form-field, [class*='field'], [class*='question']");
  if (container) {
    const labels = container.querySelectorAll("label, legend, [class*='label']");
    for (const lbl of labels) {
      // Skip labels that directly wrap individual radios
      if (lbl.querySelector('input[type="radio"]')) continue;
      const text = lbl.textContent?.trim();
      if (text) return text;
    }
  }
  return "";
}

function sendLearnedField(label: string, value: string): void {
  chrome.runtime.sendMessage({
    type: "SAVE_LEARNED_FIELD",
    label,
    value,
  }).catch(() => {});
}

/**
 * Collect all currently filled form field values from the page.
 * Captures text inputs, selects, radios, checkboxes, and custom dropdowns.
 */
function collectUserInputs(): { entries: Array<{ label: string; value: string }> } {
  const entries: Array<{ label: string; value: string }> = [];
  const processedRadioNames = new Set<string>();

  const elements = document.querySelectorAll<HTMLElement>(
    "input:not([type='hidden']):not([type='submit']):not([type='password']):not([type='file']), select, textarea"
  );

  for (const el of elements) {
    const input = el as HTMLInputElement;
    const label = findLabel(el);
    if (!label) continue;

    let value = "";

    if (el.tagName === "SELECT") {
      const sel = el as HTMLSelectElement;
      const selectedOpt = sel.options[sel.selectedIndex];
      value = selectedOpt?.text || selectedOpt?.value || "";
      // Skip default/placeholder options
      if (!selectedOpt?.value || sel.selectedIndex === 0) continue;
    } else if (input.type === "checkbox") {
      value = input.checked ? "Yes" : "No";
    } else if (input.type === "radio") {
      if (!input.name || processedRadioNames.has(input.name)) continue;
      processedRadioNames.add(input.name);
      // Find the checked radio in this group
      const checked = document.querySelector<HTMLInputElement>(
        `input[type="radio"][name="${CSS.escape(input.name)}"]:checked`
      );
      if (!checked) continue;
      const groupLabel = findRadioGroupLabel(input) || label;
      const radioLabel = findLabel(checked) || checked.value;
      if (groupLabel && radioLabel) {
        entries.push({ label: groupLabel, value: radioLabel });
      }
      continue;
    } else {
      value = input.value;
    }

    if (value && value.trim()) {
      entries.push({ label, value: value.trim() });
    }
  }

  // Also capture custom dropdown values
  const customDropdowns = document.querySelectorAll<HTMLElement>(
    '[role="combobox"], [class*="select__control"], [class*="ant-select-selector"]'
  );
  for (const dd of customDropdowns) {
    const label = findLabel(dd);
    if (!label) continue;
    // Try to read the displayed value
    const valueEl = dd.querySelector<HTMLElement>(
      '[class*="select__single-value"], [class*="ant-select-selection-item"], ' +
      '[class*="MuiSelect-nativeInput"], [class*="selected-value"], ' +
      'span[class*="value"], .value'
    );
    const value = valueEl?.textContent?.trim() || dd.getAttribute("aria-valuenow") || "";
    if (value) {
      entries.push({ label, value });
    }
  }

  return { entries };
}

// Auto-start the input observer when content script loads
startInputObserver();
