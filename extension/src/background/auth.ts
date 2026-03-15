const API_URL_KEY = "cv_tool_api_url";
const TOKEN_KEY = "cv_tool_token";
const OFFSCREEN_PATH = "offscreen.html";

let creatingOffscreen: Promise<void> | null = null;

export async function getApiUrl(): Promise<string> {
  const result = await chrome.storage.local.get(API_URL_KEY);
  return result[API_URL_KEY] || "http://localhost:3000";
}

export async function setApiUrl(url: string): Promise<void> {
  await chrome.storage.local.set({ [API_URL_KEY]: url });
}

async function hasOffscreenDocument(): Promise<boolean> {
  if ("getContexts" in chrome.runtime) {
    const contexts = await (chrome.runtime as any).getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [chrome.runtime.getURL(OFFSCREEN_PATH)],
    });
    return contexts.length > 0;
  }
  return false;
}

async function setupOffscreenDocument(): Promise<void> {
  if (await hasOffscreenDocument()) return;

  if (creatingOffscreen) {
    await creatingOffscreen;
    return;
  }

  creatingOffscreen = chrome.offscreen.createDocument({
    url: OFFSCREEN_PATH,
    reasons: ["DOM_SCRAPING" as any],
    justification: "Firebase authentication via webapp session",
  });

  await creatingOffscreen;
  creatingOffscreen = null;
}

async function closeOffscreenDocument(): Promise<void> {
  if (await hasOffscreenDocument()) {
    await chrome.offscreen.closeDocument();
  }
}

async function getTokenFromWebapp(): Promise<string | null> {
  try {
    await setupOffscreenDocument();
    await new Promise((r) => setTimeout(r, 500));

    const apiUrl = await getApiUrl();
    const response = await chrome.runtime.sendMessage({
      type: "GET_AUTH_TOKEN",
      target: "offscreen",
      apiUrl,
    });

    await closeOffscreenDocument();

    if (response?.token) {
      await chrome.storage.local.set({ [TOKEN_KEY]: response.token });
      return response.token;
    }

    return null;
  } catch {
    try { await closeOffscreenDocument(); } catch {}
    return null;
  }
}

export async function getToken(): Promise<string | null> {
  const stored = await chrome.storage.local.get(TOKEN_KEY);
  if (stored[TOKEN_KEY]) {
    return stored[TOKEN_KEY];
  }
  return await getTokenFromWebapp();
}

export async function isAuthenticated(): Promise<boolean> {
  await chrome.storage.local.remove(TOKEN_KEY);
  const token = await getTokenFromWebapp();
  if (!token) return false;

  const apiUrl = await getApiUrl();

  try {
    const res = await fetch(`${apiUrl}/api/user/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function initiateLogin(): Promise<string> {
  const apiUrl = await getApiUrl();
  await chrome.tabs.create({ url: `${apiUrl}/login?callbackUrl=/dashboard` });
  throw new Error("OPEN_WEBAPP_LOGIN");
}

export async function clearToken(): Promise<void> {
  await chrome.storage.local.remove(TOKEN_KEY);
}

export function getCurrentUser(): null {
  return null;
}
