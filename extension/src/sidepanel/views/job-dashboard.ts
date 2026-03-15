import type { LocalJob } from "../../types/job";

type NavigateFn = (view: "login" | "dashboard" | "history" | "settings" | "applying") => void;

export async function renderJobDashboard(app: HTMLElement, navigate: NavigateFn) {
  const [jobsResponse, cvsResponse] = await Promise.all([
    chrome.runtime.sendMessage({ type: "GET_JOBS" }),
    chrome.runtime.sendMessage({ type: "GET_CVS" }),
  ]);
  const jobs: LocalJob[] = jobsResponse.jobs || [];
  const cvs: { _id: string; name: string }[] = cvsResponse.cvs || [];

  const pendingJobs = jobs.filter((j) => j.status === "pending");
  const selectedCount = pendingJobs.filter((j) => j.selected).length;

  app.innerHTML = `
    <div class="header">
      <h2>Job Dashboard</h2>
      <div style="display:flex;gap:4px">
        <button class="btn btn-sm btn-secondary" id="history-btn">History</button>
        <button class="btn btn-sm btn-secondary" id="settings-btn">Settings</button>
      </div>
    </div>

    <div class="toggle-row">
      <span class="toggle-label">Auto-apply</span>
      <label class="toggle">
        <input type="checkbox" id="auto-toggle">
        <span class="toggle-slider"></span>
      </label>
    </div>

    ${cvs.length > 0 ? `
      <div class="controls">
        <div class="select-wrapper">
          <label>CV to use</label>
          <select id="cv-select">
            ${cvs.map((cv) => `<option value="${cv._id}">${escapeHtml(cv.name)}</option>`).join("")}
          </select>
        </div>
      </div>
    ` : `
      <div style="font-size:12px;color:#ef4444;margin-bottom:12px">
        No CVs found. Upload a CV on the web app first.
      </div>
    `}

    <div class="job-count">
      ${jobs.length} jobs (${selectedCount} selected)
    </div>

    ${jobs.length === 0 ? `
      <div class="empty-state">
        <p>No jobs yet</p>
        <p style="font-size:12px">Import jobs via MCP or wait for API matches</p>
      </div>
    ` : `
      <div id="job-list">
        ${jobs.map((job) => renderJobCard(job)).join("")}
      </div>
    `}

    ${selectedCount > 0 && cvs.length > 0 ? `
      <div style="margin-top:16px">
        <button class="btn btn-primary" id="apply-btn" style="width:100%">
          Apply to ${selectedCount} Selected Jobs
        </button>
      </div>
    ` : ""}
  `;

  // Load auto-toggle state
  const storage = await chrome.storage.local.get("autoApply");
  const toggle = document.getElementById("auto-toggle") as HTMLInputElement;
  toggle.checked = storage.autoApply || false;
  toggle.addEventListener("change", () => {
    chrome.storage.local.set({ autoApply: toggle.checked });
  });

  // Navigation
  document.getElementById("history-btn")?.addEventListener("click", () => navigate("history"));
  document.getElementById("settings-btn")?.addEventListener("click", () => navigate("settings"));

  // Job toggles
  document.querySelectorAll(".job-checkbox").forEach((cb) => {
    cb.addEventListener("change", async (e) => {
      const jobId = (e.target as HTMLElement).dataset.jobId!;
      await chrome.runtime.sendMessage({ type: "TOGGLE_JOB", jobId });
      renderJobDashboard(app, navigate);
    });
  });

  // Job remove buttons
  document.querySelectorAll(".job-remove").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      const jobId = (e.target as HTMLElement).dataset.jobId!;
      await chrome.runtime.sendMessage({ type: "REMOVE_JOB", jobId });
      renderJobDashboard(app, navigate);
    });
  });

  // Apply button
  document.getElementById("apply-btn")?.addEventListener("click", async () => {
    const cvSelect = document.getElementById("cv-select") as HTMLSelectElement;
    const cvId = cvSelect?.value;
    if (!cvId) return;
    const templateId = "professional";
    await chrome.runtime.sendMessage({ type: "START_APPLY", cvId, templateId });
    navigate("applying");
  });
}

function renderJobCard(job: LocalJob): string {
  const statusBadge = `<span class="badge badge-${job.status}">${job.status}</span>`;
  const sourceBadge = `<span class="badge badge-${job.source}">${job.source}</span>`;

  return `
    <div class="job-card">
      ${job.status === "pending" ? `
        <input type="checkbox" class="job-checkbox" data-job-id="${job.id}" ${job.selected ? "checked" : ""}>
      ` : ""}
      <div class="job-info">
        <div class="job-title">${escapeHtml(job.title)}</div>
        <div class="job-company">${escapeHtml(job.company)}</div>
        <div style="margin-top:4px;display:flex;gap:4px">
          ${statusBadge} ${sourceBadge}
        </div>
      </div>
      <div class="job-actions">
        <button class="btn btn-sm btn-secondary job-remove" data-job-id="${job.id}">&times;</button>
      </div>
    </div>
  `;
}

function escapeHtml(str: string): string {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
