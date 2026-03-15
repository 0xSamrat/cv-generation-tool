chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.target !== "offscreen") return false;

  if (message.type === "GET_AUTH_TOKEN") {
    const apiUrl = message.apiUrl || "http://localhost:3000";
    handleGetToken(apiUrl)
      .then(sendResponse)
      .catch(() => {
        sendResponse({ type: "AUTH_TOKEN", token: null });
      });
    return true;
  }

  return false;
});

async function handleGetToken(apiUrl: string): Promise<unknown> {
  return new Promise((resolve) => {
    const existing = document.querySelector("iframe");
    if (existing) existing.remove();

    const iframe = document.createElement("iframe");
    iframe.src = `${apiUrl}/extension-auth.html`;
    document.documentElement.appendChild(iframe);

    const timeout = setTimeout(() => {
      cleanup();
      resolve({ type: "AUTH_TOKEN", token: null });
    }, 15000);

    function handleMessage(event: MessageEvent) {
      let data = event.data;

      if (typeof data === "string") {
        try {
          if (data.startsWith("!_{") || data.startsWith("__")) return;
          data = JSON.parse(data);
        } catch {
          return;
        }
      }

      if (data?.type === "AUTH_TOKEN") {
        cleanup();
        resolve(data);
      }
    }

    function cleanup() {
      clearTimeout(timeout);
      globalThis.removeEventListener("message", handleMessage);
      iframe.remove();
    }

    globalThis.addEventListener("message", handleMessage, false);
  });
}
