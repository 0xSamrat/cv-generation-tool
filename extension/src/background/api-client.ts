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

export async function fetchApplyingJobs(): Promise<{ _id: string; title: string; company: string; url: string; location?: string; description?: string }[]> {
  const res = await authFetch("/api/jobs?status=applying");
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function updateJobStatus(jobId: string, status: string): Promise<void> {
  await authFetch(`/api/jobs/${jobId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export async function getApplyProfile(): Promise<{ profile: unknown | null }> {
  const res = await authFetch("/api/user/apply-profile");
  if (!res.ok) throw new Error("Failed to fetch profile");
  return res.json();
}

export async function saveApplyProfile(profile: Record<string, unknown>): Promise<void> {
  const res = await authFetch("/api/user/apply-profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error("Failed to save profile");
}

export async function getFormFillMappings(data: {
  fields: Array<{ selector: string; label: string; fieldType: string; name?: string; placeholder?: string; options?: string[]; required?: boolean }>;
  cvData: { firstName: string; lastName: string; email: string; phone: string; linkedin?: string; github?: string; website?: string; location?: string; currentTitle?: string };
  pageUrl: string;
  pageTitle: string;
}): Promise<{ mappings: Array<{ selector: string; value: string; action: string }> }> {
  const res = await authFetch("/api/form-fill", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Form fill mapping failed");
  return res.json();
}

export async function updateJobStatusByUrl(jobUrl: string, status: string): Promise<void> {
  // Find the backend job by URL and update its status
  const res = await authFetch("/api/jobs");
  if (!res.ok) return;
  const jobs = await res.json();
  const job = Array.isArray(jobs) ? jobs.find((j: { url: string }) => j.url === jobUrl) : null;
  if (job) {
    await updateJobStatus(job._id, status);
  }
}
