import type { OrchestratorState, ApplyResults } from "../types/apply-state";
import type { PageAnalysis } from "../types/messages";
import { getSelectedJobs, updateStatus } from "../db/jobs-store";
import { markApplied } from "../db/applied-urls-store";
import { getCv, tailorAndGenerate, createApplication } from "../background/api-client";

let state: OrchestratorState = { phase: "idle" };
let cachedCvData: unknown = null;
let autoApply = false;

// Listeners for state changes (side panel subscribes)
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

  // Load CV data
  try {
    const cvResponse = await getCv(cvId);
    cachedCvData = cvResponse.cvData;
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

export async function pauseApply() {
  if (state.phase === "running") {
    // Will stop after current job finishes
    setState({ phase: "idle" });
  }
}

export async function resumeApply() {
  if (state.phase === "blocked" || state.phase === "paused_for_review") {
    const { tabId, jobId } = state;
    // Re-analyze the page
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

    // Check if we got blocked/paused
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

  // Wait for tab to load
  await waitForTabLoad(tab.id);

  // Small delay for JS-heavy pages
  await sleep(1500);

  await processJobTab(tab.id, jobId, pdfBuffer);
}

async function processJobTab(tabId: number, jobId: string, pdfBuffer?: ArrayBuffer) {
  // Inject content script
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content-script.js"],
    });
  } catch {
    await updateStatus(jobId, "failed", "Could not inject content script");
    results.failed++;
    await closeTab(tabId);
    return;
  }

  await sleep(500);

  // Analyze the page
  let analysis: PageAnalysis;
  try {
    analysis = await sendTabMessage(tabId, { type: "ANALYZE_PAGE" });
  } catch {
    await updateStatus(jobId, "failed", "Page analysis failed");
    results.failed++;
    await closeTab(tabId);
    return;
  }

  switch (analysis.type) {
    case "LOGIN_WALL":
      setState({ phase: "blocked", tabId, jobId, reason: "Login required. Please log in and click Resume." });
      return;

    case "CAPTCHA":
      setState({ phase: "blocked", tabId, jobId, reason: "CAPTCHA detected. Please solve it and click Resume." });
      return;

    case "APPLY_BUTTON_FOUND":
      // Click apply button
      await sendTabMessage(tabId, { type: "CLICK_APPLY", selector: analysis.selector });
      await sleep(2000);

      // Re-analyze after clicking
      try {
        const reAnalysis: PageAnalysis = await sendTabMessage(tabId, { type: "ANALYZE_PAGE" });
        if (reAnalysis.type === "FORM_FOUND") {
          await handleFormFound(tabId, jobId, pdfBuffer);
        } else if (reAnalysis.type === "LOGIN_WALL") {
          setState({ phase: "blocked", tabId, jobId, reason: "Login required after clicking Apply." });
        } else if (reAnalysis.type === "CAPTCHA") {
          setState({ phase: "blocked", tabId, jobId, reason: "CAPTCHA after clicking Apply." });
        } else {
          await updateStatus(jobId, "failed", "Could not find form after clicking Apply");
          results.failed++;
          await closeTab(tabId);
        }
      } catch {
        await updateStatus(jobId, "failed", "Re-analysis failed");
        results.failed++;
        await closeTab(tabId);
      }
      return;

    case "FORM_FOUND":
      await handleFormFound(tabId, jobId, pdfBuffer);
      return;

    case "UNKNOWN":
      await updateStatus(jobId, "skipped", "Could not detect application form");
      results.skipped++;
      await closeTab(tabId);
      return;
  }
}

async function handleFormFound(tabId: number, jobId: string, pdfBuffer?: ArrayBuffer) {
  // Fill the form
  try {
    await sendTabMessage(tabId, {
      type: "FILL_FORM",
      cvData: cachedCvData,
      knownFields: {},
      pdfBlob: pdfBuffer,
    });
  } catch {
    await updateStatus(jobId, "failed", "Form filling failed");
    results.failed++;
    await closeTab(tabId);
    return;
  }

  if (autoApply) {
    // Auto-submit
    await sleep(1000);
    try {
      const submitResult = await sendTabMessage(tabId, { type: "SUBMIT_FORM" }) as { success: boolean };
      if (submitResult.success) {
        await sleep(3000); // Wait for submission to process
        await recordSuccess(jobId);
      } else {
        await updateStatus(jobId, "failed", "Submit button not found");
        results.failed++;
      }
    } catch {
      await updateStatus(jobId, "failed", "Form submission failed");
      results.failed++;
    }
    await closeTab(tabId);
  } else {
    // Pause for manual review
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

  // Save to backend
  try {
    await createApplication({
      jobTitle: job.title,
      company: job.company,
      jobUrl: job.url,
      jobDescription: job.description || "",
      status: "submitted",
    });
  } catch {
    // Non-critical — job is still marked applied locally
    console.error("Failed to save application to backend");
  }
}

// Confirm submission from paused_for_review state
export async function confirmSubmit() {
  if (state.phase !== "paused_for_review") return;
  const { tabId, jobId } = state;

  try {
    const submitResult = await sendTabMessage(tabId, { type: "SUBMIT_FORM" }) as { success: boolean };
    if (submitResult.success) {
      await sleep(3000);
      await recordSuccess(jobId);
    } else {
      await updateStatus(jobId, "failed", "Submit button not found");
      results.failed++;
    }
  } catch {
    await updateStatus(jobId, "failed", "Submission failed");
    results.failed++;
  }

  await closeTab(tabId);
  // Continue with remaining queue if we were in a larger batch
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
    }, 15000);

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
