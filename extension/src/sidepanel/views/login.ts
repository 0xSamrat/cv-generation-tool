type NavigateFn = (view: "login" | "dashboard" | "history" | "settings") => void;

export function renderLogin(app: HTMLElement, navigate: NavigateFn) {
  app.innerHTML = `
    <div class="login-view">
      <h2>CV Tool</h2>
      <p>Sign in to start auto-applying to jobs</p>
      <button class="btn btn-primary" id="login-btn">
        Sign in with Google
      </button>
    </div>
  `;

  document.getElementById("login-btn")!.addEventListener("click", async () => {
    const btn = document.getElementById("login-btn") as HTMLButtonElement;
    btn.textContent = "Signing in...";
    btn.disabled = true;

    const response = await chrome.runtime.sendMessage({ type: "LOGIN" });
    if (response.authenticated) {
      navigate("dashboard");
    } else {
      btn.textContent = "Sign in with Google";
      btn.disabled = false;
      alert(response.error || "Login failed. Please try again.");
    }
  });
}
