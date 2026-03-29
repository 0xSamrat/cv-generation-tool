/**
 * React-safe field filling — uses native property setter + dispatches events
 */
export function fillField(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : HTMLInputElement.prototype;
  const nativeSet = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (nativeSet) {
    nativeSet.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event("focus", { bubbles: true }));
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.dispatchEvent(new Event("blur", { bubbles: true }));
}

/**
 * Select an option in a native <select> by matching visible text (case-insensitive)
 */
export function selectOption(el: HTMLSelectElement, text: string): boolean {
  const lower = text.toLowerCase().trim();

  // Try exact match first, then partial
  for (const pass of ["exact", "partial"] as const) {
    for (let i = 0; i < el.options.length; i++) {
      const optText = el.options[i].text.toLowerCase().trim();
      const optVal = el.options[i].value.toLowerCase().trim();
      if (pass === "exact" && (optText === lower || optVal === lower)) {
        setSelectIndex(el, i);
        return true;
      }
      if (pass === "partial" && (optText.includes(lower) || lower.includes(optText) || optVal.includes(lower))) {
        setSelectIndex(el, i);
        return true;
      }
    }
  }
  return false;
}

function setSelectIndex(el: HTMLSelectElement, index: number): void {
  // Use native setter for React compatibility
  const nativeSet = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex")?.set;
  if (nativeSet) {
    nativeSet.call(el, index);
  } else {
    el.selectedIndex = index;
  }
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Check or uncheck a checkbox / radio button
 */
export function checkInput(el: HTMLInputElement, checked: boolean): void {
  if (el.checked === checked) return;
  el.focus();
  el.click(); // click toggles and fires proper React synthetic events
  // If click didn't work (some frameworks), force it
  if (el.checked !== checked) {
    const nativeSet = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "checked")?.set;
    if (nativeSet) {
      nativeSet.call(el, checked);
    } else {
      el.checked = checked;
    }
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

/**
 * Select a radio button from a group by matching its label or value
 */
export function selectRadio(name: string, text: string, root: Document | Element = document): boolean {
  const lower = text.toLowerCase().trim();
  const radios = root.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(name)}"]`);

  for (const radio of radios) {
    const radioLabel = getRadioLabel(radio).toLowerCase().trim();
    const radioVal = radio.value.toLowerCase().trim();

    if (radioLabel === lower || radioVal === lower ||
        radioLabel.includes(lower) || lower.includes(radioLabel)) {
      checkInput(radio, true);
      return true;
    }
  }
  return false;
}

function getRadioLabel(radio: HTMLInputElement): string {
  if (radio.id) {
    const label = document.querySelector(`label[for="${radio.id}"]`);
    if (label) return label.textContent?.trim() || "";
  }
  const parentLabel = radio.closest("label");
  if (parentLabel) return parentLabel.textContent?.trim() || "";
  return radio.getAttribute("aria-label") || "";
}

/**
 * Handle custom dropdown/combobox components (React Select, MUI, Ant Design, Headless UI, etc.)
 * These render as divs with role="combobox", role="listbox", or custom class patterns.
 */
export async function fillCustomDropdown(container: HTMLElement, text: string): Promise<boolean> {
  const lower = text.toLowerCase().trim();

  // Try clicking the dropdown trigger to open it
  const trigger = container.querySelector<HTMLElement>(
    '[role="combobox"], [role="button"], [class*="select__control"], [class*="Select-control"], ' +
    '[class*="ant-select-selector"], [class*="MuiSelect"], [class*="dropdown-toggle"], ' +
    'button[aria-haspopup="listbox"], [data-testid*="select"], [class*="select-trigger"]'
  ) || container;

  trigger.click();
  trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  await sleep(200);

  // Also try typing into the search input if the dropdown has one
  const searchInput = container.querySelector<HTMLInputElement>(
    'input[role="combobox"], input[type="text"], input[class*="select__input"], input[class*="search"]'
  );
  if (searchInput) {
    fillField(searchInput, text);
    await sleep(300);
  }

  // Find and click the matching option — search in the container AND in any portaled dropdown
  const optionContainers = [
    container,
    ...Array.from(document.querySelectorAll<HTMLElement>(
      '[role="listbox"], [class*="select__menu"], [class*="ant-select-dropdown"], ' +
      '[class*="MuiMenu"], [class*="MuiPopover"], [class*="dropdown-menu"], ' +
      '[class*="Select-menu"], [data-popper-placement], [class*="listbox"]'
    )),
  ];

  for (const oc of optionContainers) {
    const options = oc.querySelectorAll<HTMLElement>(
      '[role="option"], [class*="select__option"], [class*="ant-select-item"], ' +
      '[class*="MuiMenuItem"], li[class*="option"], [data-value], ' +
      '[class*="Select-option"], [class*="dropdown-item"]'
    );

    for (const opt of options) {
      const optText = (opt.textContent || "").toLowerCase().trim();
      const optValue = (opt.getAttribute("data-value") || "").toLowerCase().trim();

      if (optText === lower || optValue === lower ||
          optText.includes(lower) || lower.includes(optText)) {
        opt.click();
        opt.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        opt.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
        return true;
      }
    }
  }

  // Close if we didn't find anything
  document.body.click();
  return false;
}

/**
 * Smart fill — detects element type and fills accordingly.
 * Handles input, textarea, select, radio, checkbox, and custom dropdowns.
 */
export async function smartFill(el: HTMLElement, value: string): Promise<boolean> {
  const tag = el.tagName.toLowerCase();

  // Native <select>
  if (tag === "select") {
    return selectOption(el as HTMLSelectElement, value);
  }

  // Textarea
  if (tag === "textarea") {
    fillField(el as HTMLTextAreaElement, value);
    return true;
  }

  // Input element
  if (tag === "input") {
    const input = el as HTMLInputElement;
    const type = input.type.toLowerCase();

    if (type === "checkbox") {
      const shouldCheck = ["true", "yes", "1", "on"].includes(value.toLowerCase());
      checkInput(input, shouldCheck);
      return true;
    }

    if (type === "radio") {
      if (input.name) {
        return selectRadio(input.name, value);
      }
      const shouldCheck = input.value.toLowerCase() === value.toLowerCase();
      checkInput(input, shouldCheck);
      return true;
    }

    if (type === "file" || type === "hidden" || type === "submit") {
      return false;
    }

    // Text-like inputs
    fillField(input, value);
    return true;
  }

  // Custom dropdown component (div-based)
  const hasDropdownRole = el.getAttribute("role") === "combobox" ||
    el.getAttribute("role") === "listbox" ||
    el.getAttribute("aria-haspopup") === "listbox" ||
    el.getAttribute("aria-haspopup") === "true";

  const hasDropdownClass = el.className && (
    /select|dropdown|combobox|listbox/i.test(el.className)
  );

  if (hasDropdownRole || hasDropdownClass) {
    return fillCustomDropdown(el, value);
  }

  // Check if it has a hidden select/input inside
  const innerSelect = el.querySelector("select");
  if (innerSelect) {
    return selectOption(innerSelect, value);
  }

  const innerInput = el.querySelector<HTMLInputElement>("input:not([type='hidden'])");
  if (innerInput) {
    return smartFill(innerInput, value);
  }

  return false;
}

/**
 * Upload a file to a file input using DataTransfer API
 */
export function uploadFile(input: HTMLInputElement, buffer: ArrayBuffer, filename: string): void {
  const blob = new Blob([buffer], { type: "application/pdf" });
  const file = new File([blob], filename, { type: "application/pdf" });
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Wait for a selector to appear in the DOM (useful for SPAs)
 */
export function waitForSelector(
  selector: string,
  timeout = 5000,
  root: Document | Element = document
): Promise<Element | null> {
  return new Promise((resolve) => {
    const el = root.querySelector(selector);
    if (el) return resolve(el);

    const timer = setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeout);

    const observer = new MutationObserver(() => {
      const found = root.querySelector(selector);
      if (found) {
        clearTimeout(timer);
        observer.disconnect();
        resolve(found);
      }
    });

    observer.observe(root === document ? document.body : root, {
      childList: true,
      subtree: true,
    });
  });
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
