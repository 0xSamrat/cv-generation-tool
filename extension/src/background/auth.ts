const TOKEN_KEY = "cv_tool_auth_token";
const API_URL_KEY = "cv_tool_api_url";

export async function getToken(): Promise<string | null> {
  const result = await chrome.storage.local.get(TOKEN_KEY);
  return result[TOKEN_KEY] || null;
}

export async function setToken(token: string): Promise<void> {
  await chrome.storage.local.set({ [TOKEN_KEY]: token });
}

export async function clearToken(): Promise<void> {
  await chrome.storage.local.remove(TOKEN_KEY);
}

export async function getApiUrl(): Promise<string> {
  const result = await chrome.storage.local.get(API_URL_KEY);
  return result[API_URL_KEY] || "http://localhost:3000";
}

export async function setApiUrl(url: string): Promise<void> {
  await chrome.storage.local.set({ [API_URL_KEY]: url });
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getToken();
  if (!token) return false;

  // Decode JWT to check expiry (without verification — server will verify)
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const now = Math.floor(Date.now() / 1000);
    return payload.exp > now;
  } catch {
    return false;
  }
}

export async function initiateLogin(): Promise<string> {
  const apiUrl = await getApiUrl();
  const loginUrl = `${apiUrl}/api/auth/extension-token?redirect=true`;

  return new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      { url: loginUrl, interactive: true },
      (redirectUrl) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const lastError = (chrome.runtime as any).lastError as { message?: string } | undefined;
        if (lastError || !redirectUrl) {
          reject(new Error(lastError?.message || "Auth failed"));
          return;
        }

        const url = new URL(redirectUrl);
        const token = url.searchParams.get("token");
        if (token) {
          setToken(token).then(() => resolve(token));
        } else {
          reject(new Error("No token in redirect URL"));
        }
      }
    );
  });
}
