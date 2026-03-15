import { isAuthenticated, initiateLogin, clearToken } from "./auth";
import { pollMcpJobs, getApplications, getCvs } from "./api-client";
import { addJobs, getAllJobs, toggleJob, removeJob, purgeExpired } from "../db/jobs-store";
import { startApply, pauseApply, resumeApply, confirmSubmit, skipJob, getState } from "../engine/orchestrator";

// Open side panel on extension icon click
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(console.error);

// Set up alarms
chrome.runtime.onInstalled.addListener(() => {
  // Poll MCP jobs every 30 seconds
  chrome.alarms.create("poll-mcp", { periodInMinutes: 0.5 });
  // Purge expired jobs every 15 minutes
  chrome.alarms.create("purge-expired", { periodInMinutes: 15 });
});

// Handle alarms
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "poll-mcp") {
    const authed = await isAuthenticated();
    if (!authed) return;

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
        if (result.imported > 0) {
          // Update badge
          const allJobs = await getAllJobs();
          const pending = allJobs.filter((j) => j.status === "pending").length;
          chrome.action.setBadgeText({ text: pending > 0 ? String(pending) : "" });
          chrome.action.setBadgeBackgroundColor({ color: "#2563eb" });
        }
      }
    } catch (err) {
      console.error("MCP poll error:", err);
    }
  }

  if (alarm.name === "purge-expired") {
    try {
      await purgeExpired();
    } catch (err) {
      console.error("Purge error:", err);
    }
  }
});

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

    case "SKIP_JOB":
      await skipJob();
      return { success: true };

    case "GET_APPLY_STATE":
      return { state: getState() };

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
