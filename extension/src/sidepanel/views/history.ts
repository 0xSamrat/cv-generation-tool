type NavigateFn = (view: "login" | "dashboard" | "history" | "settings" | "applying") => void;

export async function renderHistory(app: HTMLElement, navigate: NavigateFn) {
  app.innerHTML = `
    <div class="header">
      <h2>Application History</h2>
      <button class="btn btn-sm btn-secondary" id="back-btn">Back</button>
    </div>
    <div class="loading">Loading applications...</div>
  `;

  document.getElementById("back-btn")!.addEventListener("click", () => navigate("dashboard"));

  try {
    const response = await chrome.runtime.sendMessage({ type: "GET_HISTORY" });
    const applications = response.applications || response || [];

    if (applications.length === 0) {
      app.querySelector(".loading")!.innerHTML = `
        <div class="empty-state">
          <p>No applications yet</p>
          <p style="font-size:12px">Applied jobs will appear here</p>
        </div>
      `;
      return;
    }

    const listHtml = applications.map((app: { jobTitle?: string; company?: string; status?: string; appliedAt?: string }) => `
      <div class="job-card">
        <div class="job-info">
          <div class="job-title">${escapeHtml(app.jobTitle || "Unknown")}</div>
          <div class="job-company">${escapeHtml(app.company || "Unknown")}</div>
          <div style="margin-top:4px;display:flex;gap:4px">
            <span class="badge badge-${app.status || "applied"}">${app.status || "applied"}</span>
            ${app.appliedAt ? `<span style="font-size:11px;color:#9ca3af">${new Date(app.appliedAt).toLocaleDateString()}</span>` : ""}
          </div>
        </div>
      </div>
    `).join("");

    app.querySelector(".loading")!.innerHTML = listHtml;
  } catch {
    app.querySelector(".loading")!.innerHTML = `
      <div class="empty-state">
        <p>Could not load applications</p>
      </div>
    `;
  }
}

function escapeHtml(str: string): string {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
