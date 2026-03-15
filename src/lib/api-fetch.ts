import { auth } from "./firebase-client";

/**
 * Authenticated fetch wrapper — automatically attaches Firebase ID token
 * as Authorization: Bearer header.
 */
export async function apiFetch(
  input: string,
  init?: RequestInit
): Promise<Response> {
  const headers = new Headers(init?.headers);

  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(input, { ...init, headers });
}
