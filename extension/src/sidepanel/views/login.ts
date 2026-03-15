type NavigateFn = (view: "login" | "dashboard" | "history" | "settings" | "applying") => void;

export function renderLogin(app: HTMLElement, navigate: NavigateFn) {
  app.innerHTML = `
    <div class="login-view">
      <h2>CV Tool</h2>
      <p>Sign in via the web app to use the extension</p>
      <button class="btn btn-primary" id="login-btn">
        Open Web App to Sign In
      </button>
      <button class="btn btn-secondary" id="check-btn" style="margin-top: 8px;">
        I've already signed in — Check
      </button>
    </div>
  `;

  // Open webapp login page
  document.getElementById("login-btn")!.addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "LOGIN" });
  });

  // Check if user is now authenticated (after signing in on webapp)
  document.getElementById("check-btn")!.addEventListener("click", async () => {
    const btn = document.getElementById("check-btn") as HTMLButtonElement;
    btn.textContent = "Checking...";
    btn.disabled = true;

    const response = await chrome.runtime.sendMessage({ type: "CHECK_AUTH" });
    if (response.authenticated) {
      navigate("dashboard");
    } else {
      btn.textContent = "I've already signed in — Check";
      btn.disabled = false;
      alert("Not signed in yet. Please sign in on the web app first.");
    }
  });
}
