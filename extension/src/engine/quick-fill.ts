import type { CvContactData } from "../content-scripts/handlers/types";
import type { UserProfile } from "../sidepanel/views/profile";
import { getCv, tailorAndGenerate, getFormFillMappings } from "../background/api-client";
import { getAllLearnedFields, saveLearnedFields } from "../db/learned-fields-store";

/**
 * Quick Fill — fills the active tab's form using:
 *   1. User profile (highest priority — filled once, used everywhere)
 *   2. Learned fields (recorded from past manual inputs)
 *   3. Platform handler (Greenhouse, Lever, etc.)
 *   4. AI-powered field mapping
 *   5. Legacy keyword fill
 * Also generates and uploads a tailored resume PDF.
 */
export async function quickFillCurrentTab(cvId: string): Promise<{ filled: number; error?: string }> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) return { filled: 0, error: "No active tab found" };

  if (tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://"))
    return { filled: 0, error: "Cannot fill on this page" };

  // Load user profile
  const profile = await loadProfile();

  // Load CV data
  let cvData: unknown;
  let contactData: CvContactData;
  try {
    const cvResponse = await getCv(cvId);
    cvData = cvResponse.cvData;
    contactData = buildContactData(cvData, profile);
  } catch {
    return { filled: 0, error: "Failed to load CV" };
  }

  // Build the profile-based known fields map (used for legacy + learned field fill)
  const profileFields = buildProfileFieldMap(profile);

  // Generate tailored PDF
  let pdfBuffer: ArrayBuffer | undefined;
  try {
    pdfBuffer = await tailorAndGenerate(cvData, tab.title || "Job Application", "professional");
  } catch {
    // Continue without PDF
  }

  // Load learned fields and merge with profile (profile takes priority)
  let learnedFields: Record<string, string> = {};
  try {
    learnedFields = await getAllLearnedFields();
  } catch {}
  const mergedFields = { ...learnedFields, ...profileFields };

  // Inject content script
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      files: ["content-script.js"],
    });
  } catch {
    return { filled: 0, error: "Cannot inject into this page" };
  }
  await sleep(300);

  let totalFilled = 0;

  // Step 1: Platform handler
  try {
    const platformResult = await chrome.tabs.sendMessage(tab.id, { type: "DETECT_PLATFORM" });
    if (platformResult.handler) {
      const fillResult = await chrome.tabs.sendMessage(tab.id, {
        type: "FILL_FORM_PLATFORM",
        cvData: contactData,
        pdfBlob: pdfBuffer,
      });
      totalFilled += fillResult.filled || 0;
      if (totalFilled > 0) {
        const extra = await applyLearnedFields(tab.id, mergedFields);
        totalFilled += extra;
        await collectAndSave(tab.id);
        return { filled: totalFilled };
      }
    }
  } catch {}

  // Step 2: Apply profile + learned fields first, then AI for the rest
  try {
    const extractResult = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_FORM_FIELDS" });
    const fields = extractResult?.fields;

    if (fields && fields.length > 0) {
      // Apply profile + learned fields
      const learnedResult = await applyLearnedFields(tab.id, mergedFields);
      totalFilled += learnedResult;

      // Upload resume PDF
      if (pdfBuffer) {
        await chrome.tabs.sendMessage(tab.id, {
          type: "FILL_FORM",
          cvData,
          knownFields: {},
          pdfBlob: pdfBuffer,
        });
      }

      // AI mappings for remaining fields — pass profile data to AI
      const aiContact = contactData;
      // Enhance AI context with profile fields
      const enhancedContact = {
        ...aiContact,
        residenceCountry: profile?.residenceCountry,
        workCountries: profile?.workCountries,
        workAuthorized: profile?.workAuthorized,
        previouslyEmployed: profile?.previouslyEmployed,
        currentEmployer: profile?.currentEmployer,
      };

      const aiMappings = await getFormFillMappings({
        fields,
        cvData: enhancedContact as CvContactData,
        pageUrl: tab.url || "",
        pageTitle: tab.title || "",
      });

      if (aiMappings.mappings && aiMappings.mappings.length > 0) {
        const aiResult = await chrome.tabs.sendMessage(tab.id, {
          type: "FILL_FORM_AI_EXECUTE",
          mappings: aiMappings.mappings,
        });
        totalFilled += aiResult?.filled || 0;
      }

      if (totalFilled > 0) {
        await collectAndSave(tab.id);
        return { filled: totalFilled };
      }
    }
  } catch {}

  // Step 3: Legacy fill with profile fields merged in
  try {
    const legacyResult = await chrome.tabs.sendMessage(tab.id, {
      type: "FILL_FORM",
      cvData,
      knownFields: mergedFields,
      pdfBlob: pdfBuffer,
    });
    totalFilled += legacyResult?.filled || 0;
    if (totalFilled > 0) await collectAndSave(tab.id);
    return { filled: totalFilled };
  } catch {
    return { filled: totalFilled || 0, error: totalFilled > 0 ? undefined : "Fill failed" };
  }
}

// ---- Profile helpers ----

async function loadProfile(): Promise<UserProfile | null> {
  const storage = await chrome.storage.local.get("userProfile");
  return storage.userProfile || null;
}

/**
 * Build CvContactData from CV + profile. Profile values take priority.
 */
function buildContactData(cvData: unknown, profile: UserProfile | null): CvContactData {
  const cv = cvData as {
    contact?: {
      name?: string; email?: string; phone?: string;
      linkedin?: string; github?: string; website?: string;
      location?: string; title?: string;
    };
  };
  const contact = cv?.contact || {};
  const nameParts = (contact.name || "").split(" ");

  return {
    firstName: profile?.firstName || nameParts[0] || "",
    lastName: profile?.lastName || nameParts.slice(1).join(" ") || "",
    email: profile?.email || contact.email || "",
    phone: profile ? `${profile.countryCode}${profile.phone}` : contact.phone || "",
    linkedin: contact.linkedin,
    github: contact.github,
    website: contact.website,
    location: profile?.city || contact.location,
    currentTitle: profile?.currentJobTitle || contact.title,
  };
}

/**
 * Build a comprehensive field map from the user profile.
 * Keys are lowercase field labels that job forms commonly use.
 */
function buildProfileFieldMap(profile: UserProfile | null): Record<string, string> {
  if (!profile) return {};

  const fullPhone = `${profile.countryCode}${profile.phone}`;
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const primaryWorkCountry = profile.workCountries[0] || profile.residenceCountry || "";
  const allWorkCountries = profile.workCountries.join(", ");

  return {
    // Name
    "first name": profile.firstName,
    "first": profile.firstName,
    "given name": profile.firstName,
    "last name": profile.lastName,
    "last": profile.lastName,
    "family name": profile.lastName,
    "surname": profile.lastName,
    "full name": fullName,
    "name": fullName,

    // Contact
    "email": profile.email,
    "e-mail": profile.email,
    "email address": profile.email,
    "phone": fullPhone,
    "phone number": fullPhone,
    "telephone": fullPhone,
    "mobile": fullPhone,
    "mobile number": fullPhone,
    "cell phone": fullPhone,
    "country code": profile.countryCode,

    // Location
    "city": profile.city,
    "location": profile.city,
    "current location": profile.city,

    // Country / Residence
    "country": profile.residenceCountry,
    "country where you currently reside": profile.residenceCountry,
    "country of residence": profile.residenceCountry,
    "current country": profile.residenceCountry,
    "residence country": profile.residenceCountry,

    // Work countries
    "country you anticipate working": primaryWorkCountry,
    "countries you anticipate working": allWorkCountries,
    "work country": primaryWorkCountry,
    "work location": primaryWorkCountry,
    "preferred work location": primaryWorkCountry,
    "desired work location": primaryWorkCountry,

    // Work authorization
    "authorized to work": profile.workAuthorized,
    "work authorization": profile.workAuthorized,
    "are you authorized": profile.workAuthorized,
    "legally authorized": profile.workAuthorized,
    "work permit": profile.workAuthorized,
    "right to work": profile.workAuthorized,
    "eligible to work": profile.workAuthorized,
    "require sponsorship": profile.workAuthorized === "Yes" ? "No" : "Yes",
    "need sponsorship": profile.workAuthorized === "Yes" ? "No" : "Yes",
    "visa sponsorship": profile.workAuthorized === "Yes" ? "No" : "Yes",

    // Previous employment
    "previously employed": profile.previouslyEmployed,
    "ever been employed": profile.previouslyEmployed,
    "worked for this company": profile.previouslyEmployed,
    "former employee": profile.previouslyEmployed,
    "previously worked": profile.previouslyEmployed,

    // Current employer / title
    "current employer": profile.currentEmployer,
    "previous employer": profile.currentEmployer,
    "current or previous employer": profile.currentEmployer,
    "current company": profile.currentEmployer,
    "employer": profile.currentEmployer,
    "company name": profile.currentEmployer,
    "current job title": profile.currentJobTitle,
    "current title": profile.currentJobTitle,
    "job title": profile.currentJobTitle,
    "current role": profile.currentJobTitle,
    "current position": profile.currentJobTitle,
    "previous job title": profile.currentJobTitle,
    "title": profile.currentJobTitle,
  };
}

// ---- Shared helpers ----

async function applyLearnedFields(tabId: number, learnedFields: Record<string, string>): Promise<number> {
  if (Object.keys(learnedFields).length === 0) return 0;

  try {
    const extractResult = await chrome.tabs.sendMessage(tabId, { type: "EXTRACT_FORM_FIELDS" });
    const fields = extractResult?.fields;
    if (!fields || fields.length === 0) return 0;

    const mappings: Array<{ selector: string; value: string; action: string }> = [];

    for (const field of fields) {
      if (field.fieldType === "file") continue;

      const normalizedLabel = (field.label || "").toLowerCase().replace(/[*:()]/g, "").replace(/\s+/g, " ").trim();
      const normalizedName = (field.name || "").toLowerCase().trim();
      const normalizedPlaceholder = (field.placeholder || "").toLowerCase().trim();

      for (const [key, value] of Object.entries(learnedFields)) {
        if (!value) continue;
        if (
          normalizedLabel === key ||
          normalizedLabel.includes(key) ||
          key.includes(normalizedLabel) ||
          normalizedName === key ||
          normalizedPlaceholder === key
        ) {
          const action = field.fieldType === "select" ? "select"
            : field.fieldType === "radio" ? "radio"
            : field.fieldType === "checkbox" ? "check"
            : "fill";
          mappings.push({ selector: field.selector, value, action });
          break;
        }
      }
    }

    if (mappings.length === 0) return 0;

    const result = await chrome.tabs.sendMessage(tabId, {
      type: "FILL_FORM_AI_EXECUTE",
      mappings,
    });
    return result?.filled || 0;
  } catch {
    return 0;
  }
}

async function collectAndSave(tabId: number): Promise<void> {
  try {
    const result = await chrome.tabs.sendMessage(tabId, { type: "COLLECT_USER_INPUTS" });
    if (result?.entries && result.entries.length > 0) {
      await saveLearnedFields(result.entries);
    }
  } catch {}
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
