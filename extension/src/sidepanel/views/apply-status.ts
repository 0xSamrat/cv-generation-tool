import type { OrchestratorState } from "../../types/apply-state";

type NavigateFn = (view: "login" | "dashboard" | "history" | "settings") => void;

let pollInterval: ReturnType<typeof setInterval> | null = null;

export async function renderApplyStatus(app: HTMLElement, navigate: NavigateFn) {
  // Start polling orchestrator state
  await updateView(app, navigate);

  if (pollInterval) clearInterval(pollInterval);
  pollInterval = setInterval(() => updateView(app, navigate), 1000);
}

export function stopPolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
}

async function updateView(app: HTMLElement, navigate: NavigateFn) {
  const response = await chrome.runtime.sendMessage({ type: "GET_APPLY_STATE" });
  const state: OrchestratorState = response.state || { phase: "idle" };

  // If complete or idle, show results and allow going back
  if (state.phase === "idle") {
    stopPolling();
    navigate("dashboard");
    return;
  }

  if (state.phase === "complete") {
    stopPolling();
    const { results } = state;
    app.innerHTML = `
      <div class="header">
        <h2>Apply Complete</h2>
      </div>
      <div class="apply-results">
        <div class="result-row"><span class="badge badge-applied">Applied</span> ${results.applied}</div>
        <div class="result-row"><span class="badge badge-failed">Failed</span> ${results.failed}</div>
        <div class="result-row"><span class="badge badge-skipped">Skipped</span> ${results.skipped}</div>
      </div>
      <button class="btn btn-primary" id="back-btn" style="width:100%;margin-top:16px">Back to Dashboard</button>
    `;
    document.getElementById("back-btn")?.addEventListener("click", () => navigate("dashboard"));
    return;
  }

  if (state.phase === "running") {
    const { queue, currentIndex, currentJobId } = state;
    const progress = Math.round(((currentIndex + 1) / queue.length) * 100);

    app.innerHTML = `
      <div class="header">
        <h2>Applying...</h2>
      </div>
      <div class="progress-info">
        <div class="progress-bar-container">
          <div class="progress-bar" style="width:${progress}%"></div>
        </div>
        <p class="progress-text">Job ${currentIndex + 1} of ${queue.length}</p>
        <p class="current-job-id" style="font-size:12px;color:#6b7280">Processing: ${currentJobId.slice(0, 8)}...</p>
      </div>
      <button class="btn btn-secondary" id="pause-btn" style="width:100%;margin-top:16px">Pause</button>
    `;
    document.getElementById("pause-btn")?.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "PAUSE_APPLY" });
    });
    return;
  }

  if (state.phase === "blocked") {
    app.innerHTML = `
      <div class="header">
        <h2>Blocked</h2>
      </div>
      <div class="blocked-info">
        <div class="alert alert-warning">${escapeHtml(state.reason)}</div>
        <p style="font-size:13px;margin-top:8px">Complete the action in the opened tab, then click Resume.</p>
      </div>
      <div style="display:flex;gap:8px;margin-top:16px">
        <button class="btn btn-primary" id="resume-btn" style="flex:1">Resume</button>
        <button class="btn btn-secondary" id="skip-btn" style="flex:1">Skip Job</button>
      </div>
    `;
    document.getElementById("resume-btn")?.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "RESUME_APPLY" });
    });
    document.getElementById("skip-btn")?.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "SKIP_JOB" });
    });
    return;
  }

  if (state.phase === "confirm_success") {
    app.innerHTML = `
      <div class="header">
        <h2>Was it successful?</h2>
      </div>
      <div class="review-info">
        <p>The form was submitted. Please check the opened tab.</p>
        <p style="font-size:13px;color:#6b7280;margin-top:4px">Did the application submit successfully?</p>
      </div>
      <div style="display:flex;gap:8px;margin-top:16px">
        <button class="btn btn-primary" id="yes-btn" style="flex:1">Yes, it worked</button>
        <button class="btn btn-secondary" id="no-btn" style="flex:1">No, it failed</button>
      </div>
    `;
    document.getElementById("yes-btn")?.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "CONFIRM_SUCCESS" });
    });
    document.getElementById("no-btn")?.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "DENY_SUCCESS" });
    });
    return;
  }

  if (state.phase === "paused_for_review") {
    app.innerHTML = `
      <div class="header">
        <h2>Review Form</h2>
      </div>
      <div class="review-info">
        <p>The form has been filled. Please review it in the opened tab.</p>
        <p style="font-size:13px;color:#6b7280;margin-top:4px">Click Submit to send, or Skip to move on.</p>
      </div>
      <div style="display:flex;gap:8px;margin-top:16px">
        <button class="btn btn-primary" id="submit-btn" style="flex:1">Submit</button>
        <button class="btn btn-secondary" id="skip-btn" style="flex:1">Skip</button>
      </div>
    `;
    document.getElementById("submit-btn")?.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "CONFIRM_SUBMIT" });
    });
    document.getElementById("skip-btn")?.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "SKIP_JOB" });
    });
    return;
  }
}

function escapeHtml(str: string): string {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
