import { getToken, getApiUrl, clearToken } from "./auth";

async function authFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const [token, apiUrl] = await Promise.all([getToken(), getApiUrl()]);

  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${apiUrl}${path}`, { ...options, headers });

  if (res.status === 401) {
    await clearToken();
    throw new Error("Authentication expired. Please log in again.");
  }

  return res;
}

export async function getCvs(): Promise<{ _id: string; name: string }[]> {
  const res = await authFetch("/api/cvs");
  if (!res.ok) throw new Error("Failed to fetch CVs");
  const data = await res.json();
  return data.cvs || data;
}

export async function getCv(cvId: string): Promise<{ cvData: unknown }> {
  const res = await authFetch(`/api/cvs/${cvId}`);
  if (!res.ok) throw new Error("Failed to fetch CV");
  return res.json();
}

export async function getTemplates(): Promise<{ id: string; name: string }[]> {
  const res = await authFetch("/api/templates");
  if (!res.ok) throw new Error("Failed to fetch templates");
  return res.json();
}

export async function tailorAndGenerate(
  cvData: unknown,
  jobDescription: string,
  templateId: string
): Promise<ArrayBuffer> {
  const res = await authFetch("/api/tailor-and-generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cvData, jobDescription, templateId }),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Generation failed" }));
    throw new Error(error.error || "Generation failed");
  }
  return res.arrayBuffer();
}

export async function createApplication(data: {
  jobTitle: string;
  company: string;
  jobUrl: string;
  jobDescription: string;
  status: string;
  tailoredCvData?: unknown;
}): Promise<{ _id: string }> {
  const res = await authFetch("/api/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create application");
  return res.json();
}

export async function getApplications(): Promise<unknown[]> {
  const res = await authFetch("/api/applications");
  if (!res.ok) throw new Error("Failed to fetch applications");
  const data = await res.json();
  return data.applications || data;
}

export async function pollMcpJobs(): Promise<{ title: string; company: string; url: string; location?: string; description?: string }[]> {
  const res = await authFetch("/api/mcp/jobs");
  if (!res.ok) return [];
  const data = await res.json();
  return data.jobs || [];
}
