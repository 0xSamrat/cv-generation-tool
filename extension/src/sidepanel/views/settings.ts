type NavigateFn = (view: "login" | "dashboard" | "history" | "settings" | "applying") => void;

export async function renderSettings(app: HTMLElement, navigate: NavigateFn) {
  const storage = await chrome.storage.local.get(["cv_tool_api_url", "autoApply"]);
  const apiUrl = storage.cv_tool_api_url || "http://localhost:3000";
  const autoApply = storage.autoApply || false;

  app.innerHTML = `
    <div class="header">
      <h2>Settings</h2>
      <button class="btn btn-sm btn-secondary" id="back-btn">Back</button>
    </div>

    <div style="margin-bottom:16px">
      <label style="display:block;font-size:12px;color:#6b7280;margin-bottom:4px">API URL</label>
      <input type="text" id="api-url" value="${escapeHtml(apiUrl)}"
        style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;font-size:13px">
    </div>

    <div class="toggle-row">
      <span class="toggle-label">Auto-apply (submit without review)</span>
      <label class="toggle">
        <input type="checkbox" id="auto-toggle" ${autoApply ? "checked" : ""}>
        <span class="toggle-slider"></span>
      </label>
    </div>

    <div style="margin-top:16px">
      <button class="btn btn-primary" id="save-btn" style="width:100%">Save Settings</button>
    </div>

    <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb">
      <button class="btn btn-danger" id="logout-btn" style="width:100%">Sign Out</button>
    </div>
  `;

  document.getElementById("back-btn")!.addEventListener("click", () => navigate("dashboard"));

  document.getElementById("save-btn")!.addEventListener("click", async () => {
    const url = (document.getElementById("api-url") as HTMLInputElement).value.trim();
    const auto = (document.getElementById("auto-toggle") as HTMLInputElement).checked;
    await chrome.storage.local.set({ cv_tool_api_url: url, autoApply: auto });
    navigate("dashboard");
  });

  document.getElementById("logout-btn")!.addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "LOGOUT" });
    navigate("login");
  });
}

function escapeHtml(str: string): string {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
