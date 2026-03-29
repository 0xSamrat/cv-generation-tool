import { isAuthenticated, initiateLogin, clearToken } from "./auth";
import { pollMcpJobs, fetchApplyingJobs, updateJobStatus, getApplications, getCvs, getApplyProfile, saveApplyProfile } from "./api-client";
import { addJobs, getAllJobs, toggleJob, removeJob, purgeExpired } from "../db/jobs-store";
import { startApply, pauseApply, resumeApply, confirmSubmit, confirmSuccess, denySuccess, skipJob, getState } from "../engine/orchestrator";
import { quickFillCurrentTab } from "../engine/quick-fill";
import { saveLearnedField, saveLearnedFields, getAllLearnedFields } from "../db/learned-fields-store";

// Purge expired jobs periodically (lightweight, no API calls)
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("purge-expired", { periodInMinutes: 15 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "purge-expired") {
    try {
      await purgeExpired();
    } catch (err) {
      console.error("Purge error:", err);
    }
  }
});

// Manual refresh — called when user clicks Refresh button
async function refreshJobs(): Promise<{ imported: number; duplicates: number }> {
  const authed = await isAuthenticated();
  if (!authed) return { imported: 0, duplicates: 0 };

  let totalImported = 0;
  let totalDuplicates = 0;

  // Fetch from MCP queue
  try {
    const jobs = await pollMcpJobs();
    if (jobs.length > 0) {
      const result = await addJobs(
        jobs.map((j) => ({
          url: j.url,
          title: j.title,
          company: j.company,
          location: j.location || "",
          description: j.description || "",
          source: "mcp" as const,
        }))
      );
      totalImported += result.imported;
      totalDuplicates += result.duplicates;
    }
  } catch (err) {
    console.error("MCP refresh error:", err);
  }

  // Fetch jobs triggered from web app
  try {
    const applyingJobs = await fetchApplyingJobs();
    if (applyingJobs.length > 0) {
      const result = await addJobs(
        applyingJobs.map((j) => ({
          url: j.url,
          title: j.title,
          company: j.company,
          location: j.location || "",
          description: j.description || "",
          source: "mcp" as const,
        }))
      );
      totalImported += result.imported;
      totalDuplicates += result.duplicates;
    }
  } catch (err) {
    console.error("Applying jobs refresh error:", err);
  }

  // Update badge
  const allJobs = await getAllJobs();
  const pending = allJobs.filter((j) => j.status === "pending").length;
  chrome.action.setBadgeText({ text: pending > 0 ? String(pending) : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#2563eb" });

  return { imported: totalImported, duplicates: totalDuplicates };
}

// Handle messages from side panel (skip messages meant for offscreen doc)
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.target === "offscreen") return false; // Let offscreen doc handle it

  handleMessage(message).then(sendResponse).catch((err) => {
    sendResponse({ error: err.message });
  });
  return true; // Keep channel open for async response
});

async function handleMessage(message: { type: string; [key: string]: unknown }): Promise<unknown> {
  switch (message.type) {
    case "GET_AUTH_STATE":
      return { authenticated: await isAuthenticated() };

    case "LOGIN":
      try {
        await initiateLogin();
      } catch {
        // initiateLogin opens webapp — not an error
      }
      return { authenticated: false, openedWebApp: true };

    case "CHECK_AUTH":
      return { authenticated: await isAuthenticated() };

    case "LOGOUT":
      await clearToken();
      return { authenticated: false };

    case "GET_JOBS":
      return { jobs: await getAllJobs() };

    case "REFRESH_JOBS":
      return await refreshJobs();

    case "TOGGLE_JOB":
      await toggleJob(message.jobId as string);
      return { success: true };

    case "REMOVE_JOB":
      await removeJob(message.jobId as string);
      return { success: true };

    case "START_APPLY":
      await startApply(message.cvId as string, message.templateId as string);
      return { success: true };

    case "PAUSE_APPLY":
      await pauseApply();
      return { success: true };

    case "RESUME_APPLY":
      await resumeApply();
      return { success: true };

    case "CONFIRM_SUBMIT":
      await confirmSubmit();
      return { success: true };

    case "CONFIRM_SUCCESS":
      await confirmSuccess();
      return { success: true };

    case "DENY_SUCCESS":
      await denySuccess();
      return { success: true };

    case "SKIP_JOB":
      await skipJob();
      return { success: true };

    case "GET_APPLY_STATE":
      return { state: getState() };

    case "QUICK_FILL":
      return await quickFillCurrentTab(message.cvId as string);

    case "SAVE_LEARNED_FIELD":
      await saveLearnedField(message.label as string, message.value as string);
      return { success: true };

    case "SAVE_LEARNED_FIELDS":
      await saveLearnedFields(message.entries as Array<{ label: string; value: string }>);
      return { success: true };

    case "GET_LEARNED_FIELDS":
      return { fields: await getAllLearnedFields() };

    case "GET_APPLY_PROFILE":
      try {
        const profileRes = await getApplyProfile();
        return profileRes;
      } catch {
        return { profile: null };
      }

    case "SAVE_APPLY_PROFILE":
      try {
        await saveApplyProfile(message.profile as Record<string, unknown>);
        return { success: true };
      } catch (err) {
        return { error: (err as Error).message };
      }

    case "GET_HISTORY":
      try {
        const applications = await getApplications();
        return { applications };
      } catch {
        return { applications: [] };
      }

    case "GET_CVS":
      try {
        const cvs = await getCvs();
        return { cvs };
      } catch {
        return { cvs: [] };
      }

    default:
      return { error: "Unknown message type" };
  }
}
