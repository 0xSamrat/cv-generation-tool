import type { OrchestratorState, ApplyResults } from "../types/apply-state";
import type { PageAnalysis } from "../types/messages";
import type { CvContactData } from "../content-scripts/handlers/types";
import type { UserProfile } from "../sidepanel/views/profile";
import { getSelectedJobs, updateStatus } from "../db/jobs-store";
import { markApplied } from "../db/applied-urls-store";
import { getCv, tailorAndGenerate, createApplication, updateJobStatusByUrl, getFormFillMappings } from "../background/api-client";

let state: OrchestratorState = { phase: "idle" };
let cachedCvData: unknown = null;
let cachedContactData: CvContactData | null = null;
let autoApply = false;

// Listeners for state changes (popup subscribes)
type StateListener = (state: OrchestratorState) => void;
const listeners: StateListener[] = [];

export function onStateChange(fn: StateListener) {
  listeners.push(fn);
}

function notifyListeners() {
  for (const fn of listeners) {
    try { fn(state); } catch {}
  }
}

export function getState(): OrchestratorState {
  return state;
}

function setState(newState: OrchestratorState) {
  state = newState;
  notifyListeners();
}

export async function startApply(cvId: string, _templateId: string) {
  if (state.phase === "running") return;

  const jobs = await getSelectedJobs();
  if (jobs.length === 0) return;

  // Load CV data + profile
  try {
    const cvResponse = await getCv(cvId);
    cachedCvData = cvResponse.cvData;
    const profileStorage = await chrome.storage.local.get("userProfile");
    const profile: UserProfile | null = profileStorage.userProfile || null;
    cachedContactData = extractContactData(cachedCvData, profile);
  } catch (err) {
    setState({ phase: "complete", results: { applied: 0, failed: 0, skipped: 0 } });
    return;
  }

  // Load auto-apply preference
  const storage = await chrome.storage.local.get("autoApply");
  autoApply = storage.autoApply || false;

  const queue = jobs.map((j) => j.id);
  setState({ phase: "running", queue, currentIndex: 0, currentJobId: queue[0] });

  await processQueue();
}

/**
 * Extract structured contact data from raw CV data
 */
function extractContactData(cvData: unknown, profile?: UserProfile | null): CvContactData {
  const cv = cvData as {
    contact?: {
      name?: string;
      email?: string;
      phone?: string;
      linkedin?: string;
      github?: string;
      website?: string;
      location?: string;
      title?: string;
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

export async function pauseApply() {
  if (state.phase === "running") {
    setState({ phase: "idle" });
  }
}

export async function resumeApply() {
  if (state.phase === "blocked" || state.phase === "paused_for_review") {
    const { tabId, jobId } = state;
    setState({
      phase: "running",
      queue: [jobId],
      currentIndex: 0,
      currentJobId: jobId,
    });
    await processJobTab(tabId, jobId);
  }
}

const results: ApplyResults = { applied: 0, failed: 0, skipped: 0 };

async function processQueue() {
  if (state.phase !== "running") return;
  const { queue, currentIndex } = state;

  results.applied = 0;
  results.failed = 0;
  results.skipped = 0;

  for (let i = currentIndex; i < queue.length; i++) {
    if (state.phase !== "running") break;

    const jobId = queue[i];
    setState({ phase: "running", queue, currentIndex: i, currentJobId: jobId });

    await processJob(jobId);

    if (state.phase !== "running") return;
  }

  setState({ phase: "complete", results: { ...results } });
}

async function processJob(jobId: string) {
  const db = await import("../db/jobs-store");
  const allJobs = await db.getAllJobs();
  const job = allJobs.find((j) => j.id === jobId);
  if (!job) {
    results.skipped++;
    return;
  }

  await updateStatus(jobId, "applying");

  // Generate tailored CV + PDF
  let pdfBuffer: ArrayBuffer;
  try {
    pdfBuffer = await tailorAndGenerate(cachedCvData, job.description || job.title, "professional");
  } catch (err) {
    await updateStatus(jobId, "failed", `PDF generation failed: ${(err as Error).message}`);
    results.failed++;
    return;
  }

  // Open a new tab with the job URL
  let tab: chrome.tabs.Tab;
  try {
    tab = await chrome.tabs.create({ url: job.url, active: true });
  } catch {
    await updateStatus(jobId, "failed", "Could not open tab");
    results.failed++;
    return;
  }

  if (!tab.id) {
    results.failed++;
    return;
  }

  await waitForTabLoad(tab.id);
  await sleep(500);

  await processJobTab(tab.id, jobId, pdfBuffer);
}

async function processJobTab(tabId: number, jobId: string, pdfBuffer?: ArrayBuffer) {
  // Inject content script with allFrames for iframe support
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ["content-script.js"],
    });
  } catch {
    await updateStatus(jobId, "failed", "Could not inject content script");
    results.failed++;
    await closeTab(tabId);
    return;
  }

  await sleep(500);

  // Step 1: Check for login/captcha first
  let analysis: PageAnalysis;
  try {
    analysis = await sendTabMessage(tabId, { type: "ANALYZE_PAGE" });
  } catch {
    await updateStatus(jobId, "failed", "Page analysis failed");
    results.failed++;
    await closeTab(tabId);
    return;
  }

  if (analysis.type === "LOGIN_WALL") {
    setState({ phase: "blocked", tabId, jobId, reason: "Login required. Please log in and click Resume." });
    return;
  }
  if (analysis.type === "CAPTCHA") {
    setState({ phase: "blocked", tabId, jobId, reason: "CAPTCHA detected. Please solve it and click Resume." });
    return;
  }

  // Click apply button if found
  if (analysis.type === "APPLY_BUTTON_FOUND") {
    await sendTabMessage(tabId, { type: "CLICK_APPLY", selector: analysis.selector });
    await sleep(800);
  }

  // Step 2: Detect platform handler
  let platformResult: { handler: string | null };
  try {
    platformResult = await sendTabMessage(tabId, { type: "DETECT_PLATFORM" });
  } catch {
    platformResult = { handler: null };
  }

  if (platformResult.handler && cachedContactData) {
    // Step 3a: Platform handler found — use it
    try {
      const fillResult = await sendTabMessage(tabId, {
        type: "FILL_FORM_PLATFORM",
        cvData: cachedContactData,
        pdfBlob: pdfBuffer,
      });

      if (fillResult.filled > 0) {
        await handleFormFilled(tabId, jobId);
        return;
      }
      // Handler matched but filled nothing — fall through to AI
    } catch {
      // Platform handler failed — fall through to AI
    }
  }

  // Step 3b: AI fallback — extract fields and get AI mappings
  try {
    const extractResult = await sendTabMessage(tabId, { type: "EXTRACT_FORM_FIELDS" }) as { fields: Array<{ selector: string; label: string; fieldType: string; name?: string; placeholder?: string; options?: string[]; required?: boolean }> };

    if (extractResult.fields && extractResult.fields.length > 0 && cachedContactData) {
      // Get tab info for context
      const tabInfo = await chrome.tabs.get(tabId);

      const aiMappings = await getFormFillMappings({
        fields: extractResult.fields,
        cvData: cachedContactData,
        pageUrl: tabInfo.url || "",
        pageTitle: tabInfo.title || "",
      });

      if (aiMappings.mappings && aiMappings.mappings.length > 0) {
        const aiResult = await sendTabMessage(tabId, {
          type: "FILL_FORM_AI_EXECUTE",
          mappings: aiMappings.mappings,
        });

        if (aiResult.filled > 0) {
          await handleFormFilled(tabId, jobId);
          return;
        }
      }
    }
  } catch {
    // AI fallback failed
  }

  // Step 4: Manual fallback — download PDF and notify user
  if (pdfBuffer) {
    try {
      const blob = new Blob([pdfBuffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      await chrome.downloads.download({ url, filename: `resume_${jobId}.pdf` });
    } catch {
      // Download failed — not critical
    }
  }

  setState({
    phase: "blocked",
    tabId,
    jobId,
    reason: "Could not auto-fill this form. Tailored resume downloaded — please apply manually.",
  });
}

async function handleFormFilled(tabId: number, jobId: string) {
  if (autoApply) {
    await sleep(300);
    try {
      const submitResult = await sendTabMessage(tabId, { type: "SUBMIT_FORM" }) as { success: boolean };
      if (submitResult.success) {
        await sleep(500);
        setState({ phase: "confirm_success", tabId, jobId });
      } else {
        setState({ phase: "paused_for_review", tabId, jobId });
      }
    } catch {
      setState({ phase: "paused_for_review", tabId, jobId });
    }
  } else {
    setState({ phase: "paused_for_review", tabId, jobId });
  }
}

async function recordSuccess(jobId: string) {
  const db = await import("../db/jobs-store");
  const allJobs = await db.getAllJobs();
  const job = allJobs.find((j) => j.id === jobId);
  if (!job) return;

  await updateStatus(jobId, "applied");
  await markApplied(job.url);
  results.applied++;

  try {
    await createApplication({
      jobTitle: job.title,
      company: job.company,
      jobUrl: job.url,
      jobDescription: job.description || "",
      status: "submitted",
    });
  } catch {
    console.error("Failed to save application to backend");
  }

  try {
    await updateJobStatusByUrl(job.url, "applied");
  } catch {
    // Non-critical
  }
}

export async function confirmSubmit() {
  if (state.phase !== "paused_for_review") return;
  const { tabId, jobId } = state;

  try {
    const submitResult = await sendTabMessage(tabId, { type: "SUBMIT_FORM" }) as { success: boolean };
    if (submitResult.success) {
      await sleep(500);
      setState({ phase: "confirm_success", tabId, jobId });
    } else {
      await updateStatus(jobId, "failed", "Submit button not found");
      results.failed++;
      await closeTab(tabId);
      setState({ phase: "complete", results: { ...results } });
    }
  } catch {
    await updateStatus(jobId, "failed", "Submission failed");
    results.failed++;
    await closeTab(tabId);
    setState({ phase: "complete", results: { ...results } });
  }
}

export async function confirmSuccess() {
  if (state.phase !== "confirm_success") return;
  const { tabId, jobId } = state;

  await recordSuccess(jobId);
  await closeTab(tabId);
  setState({ phase: "complete", results: { ...results } });
}

export async function denySuccess() {
  if (state.phase !== "confirm_success") return;
  const { tabId, jobId } = state;

  await updateStatus(jobId, "failed", "User reported submission failed");
  results.failed++;
  await closeTab(tabId);
  setState({ phase: "complete", results: { ...results } });
}

export async function skipJob() {
  if (state.phase !== "paused_for_review" && state.phase !== "blocked") return;
  const { tabId, jobId } = state;

  await updateStatus(jobId, "skipped", "Skipped by user");
  results.skipped++;
  await closeTab(tabId);
  setState({ phase: "complete", results: { ...results } });
}

// Helpers

function sendTabMessage(tabId: number, message: unknown): Promise<any> {
  return chrome.tabs.sendMessage(tabId, message);
}

function waitForTabLoad(tabId: number): Promise<void> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    }, 8000);

    function listener(id: number, info: { status?: string }) {
      if (id === tabId && info.status === "complete") {
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }

    chrome.tabs.onUpdated.addListener(listener);
  });
}

function closeTab(tabId: number): Promise<void> {
  return chrome.tabs.remove(tabId).catch(() => {});
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
