"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/api-fetch";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface JobSummary {
  _id: string;
  title: string;
  company: string;
  url: string;
  location: string;
  description: string;
  source: "mcp" | "api";
  status: "pending" | "applying" | "applied" | "failed" | "removed";
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  applying: "bg-blue-100 text-blue-800",
  applied: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  removed: "bg-gray-100 text-gray-800",
};

export default function JobsPage() {
  const { status } = useAuth();
  const router = useRouter();
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/jobs");
      return;
    }
    if (status === "authenticated") {
      fetchJobs();
    }
  }, [status, router]);

  async function fetchJobs() {
    try {
      const res = await apiFetch("/api/jobs");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      if (Array.isArray(data)) setJobs(data);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteSelected() {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} selected job(s)? This cannot be undone.`)) return;

    const res = await apiFetch("/api/jobs", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobIds: Array.from(selected) }),
    });
    if (res.ok) {
      setJobs((prev) => prev.filter((j) => !selected.has(j._id)));
      setSelected(new Set());
    }
  }

  async function handleApplySelected() {
    if (selected.size === 0) return;
    setApplying(true);
    try {
      const res = await apiFetch("/api/jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobIds: Array.from(selected) }),
      });
      if (res.ok) {
        setJobs((prev) =>
          prev.map((j) =>
            selected.has(j._id) && j.status === "pending"
              ? { ...j, status: "applying" as const }
              : j
          )
        );
        setSelected(new Set());
      }
    } finally {
      setApplying(false);
    }
  }

  function toggleSelect(jobId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(jobId)) next.delete(jobId);
      else next.add(jobId);
      return next;
    });
  }

  const pendingJobs = jobs.filter((j) => j.status === "pending");

  function selectAll() {
    const filteredJobs = filter === "all" ? jobs : jobs.filter((j) => j.status === filter);
    setSelected(new Set(filteredJobs.map((j) => j._id)));
  }

  function deselectAll() {
    setSelected(new Set());
  }

  const filtered =
    filter === "all" ? jobs : jobs.filter((j) => j.status === filter);

  if (status === "loading" || loading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Jobs</h1>
        <Button variant="ghost" onClick={() => router.push("/dashboard")}>
          Back to Dashboard
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-3">
        {(["all", "pending", "applying", "applied", "failed"] as const).map(
          (s) => {
            const count =
              s === "all"
                ? jobs.length
                : jobs.filter((j) => j.status === s).length;
            return (
              <Card
                key={s}
                className={`p-3 text-center cursor-pointer transition-colors ${
                  filter === s ? "ring-2 ring-primary" : ""
                }`}
                onClick={() => setFilter(s)}
              >
                <p className="text-2xl font-bold">{count}</p>
                <p className="text-xs text-muted-foreground capitalize">{s}</p>
              </Card>
            );
          }
        )}
      </div>

      {/* Action bar */}
      {jobs.length > 0 && (
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="outline" size="sm" onClick={selectAll}>
            Select All
          </Button>
          <Button variant="outline" size="sm" onClick={deselectAll}>
            Deselect All
          </Button>
          <span className="text-sm text-muted-foreground">
            {selected.size} selected
          </span>
          {selected.size > 0 && (
            <>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleDeleteSelected}
              >
                Remove Selected ({selected.size})
              </Button>
              {pendingJobs.some((j) => selected.has(j._id)) && (
                <Button
                  size="sm"
                  disabled={applying}
                  onClick={handleApplySelected}
                >
                  {applying ? "Starting..." : "Apply to Selected"}
                </Button>
              )}
            </>
          )}
        </div>
      )}

      {/* Job list */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">
            {jobs.length === 0
              ? "No jobs yet. Use an AI tool with the MCP server to import jobs."
              : "No jobs match this filter."}
          </p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((job) => (
            <Card key={job._id} className="p-4">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selected.has(job._id)}
                  onChange={() => toggleSelect(job._id)}
                  className="mt-1 h-4 w-4 rounded border-gray-300"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-medium">{job.title}</h3>
                    <Badge
                      variant="secondary"
                      className={STATUS_COLORS[job.status]}
                    >
                      {job.status}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {job.source}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {job.company}
                    {job.location && ` · ${job.location}`}
                  </p>
                  {job.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {job.description}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Imported{" "}
                    {new Date(job.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {job.url && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(job.url, "_blank")}
                    >
                      View
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
