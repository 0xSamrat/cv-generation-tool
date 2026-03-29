import { renderLogin } from "./views/login";
import { renderJobDashboard } from "./views/job-dashboard";
import { renderHistory } from "./views/history";
import { renderSettings } from "./views/settings";
import { renderApplyStatus, stopPolling } from "./views/apply-status";
import { renderProfile, hasProfile } from "./views/profile";

const app = document.getElementById("app")!;

type View = "login" | "dashboard" | "history" | "settings" | "applying" | "profile";
let currentView: View = "login";

async function init() {
  const response = await chrome.runtime.sendMessage({ type: "GET_AUTH_STATE" });
  if (response.authenticated) {
    // Check if we're mid-apply
    const applyResponse = await chrome.runtime.sendMessage({ type: "GET_APPLY_STATE" });
    const phase = applyResponse.state?.phase;
    if (phase && phase !== "idle" && phase !== "complete") {
      currentView = "applying";
    } else {
      // Check if profile is filled — redirect to profile if first time
      const profileExists = await hasProfile();
      currentView = profileExists ? "dashboard" : "profile";
    }
  }
  render();
}

export function navigate(view: View) {
  if (currentView === "applying" && view !== "applying") {
    stopPolling();
  }
  currentView = view;
  render();
}

function render() {
  switch (currentView) {
    case "login":
      renderLogin(app, navigate);
      break;
    case "dashboard":
      renderJobDashboard(app, navigate);
      break;
    case "history":
      renderHistory(app, navigate);
      break;
    case "settings":
      renderSettings(app, navigate);
      break;
    case "applying":
      renderApplyStatus(app, navigate);
      break;
    case "profile":
      renderProfile(app, navigate);
      break;
  }
}

init();
