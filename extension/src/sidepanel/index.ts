import { renderLogin } from "./views/login";
import { renderJobDashboard } from "./views/job-dashboard";
import { renderHistory } from "./views/history";
import { renderSettings } from "./views/settings";

const app = document.getElementById("app")!;

type View = "login" | "dashboard" | "history" | "settings";
let currentView: View = "login";

async function init() {
  const response = await chrome.runtime.sendMessage({ type: "GET_AUTH_STATE" });
  if (response.authenticated) {
    currentView = "dashboard";
  }
  render();
}

export function navigate(view: View) {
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
  }
}

init();
