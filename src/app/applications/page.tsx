"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/api-fetch";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AppSummary {
  _id: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  status: "generated" | "submitted" | "failed" | "withdrawn";
  appliedAt: string | null;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  generated: "bg-blue-100 text-blue-800",
  submitted: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  withdrawn: "bg-gray-100 text-gray-800",
};

export default function ApplicationsPage() {
  const { status } = useAuth();
  const router = useRouter();
  const [apps, setApps] = useState<AppSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/applications");
      return;
    }
    if (status === "authenticated") {
      apiFetch("/api/applications")
        .then((res) => {
          if (!res.ok) throw new Error("Failed to fetch");
          return res.json();
        })
        .then((data) => {
          if (Array.isArray(data)) setApps(data);
        })
        .catch(() => setApps([]))
        .finally(() => setLoading(false));
    }
  }, [status, router]);

  async function handleStatusChange(appId: string, newStatus: string) {
    const res = await apiFetch(`/api/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      const updated = await res.json();
      setApps((prev) =>
        prev.map((a) => (a._id === appId ? { ...a, ...updated } : a))
      );
    }
  }

  async function handleDelete(appId: string) {
    if (!confirm("Delete this application record?")) return;
    const res = await apiFetch(`/api/applications/${appId}`, { method: "DELETE" });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a._id !== appId));
    }
  }

  const filtered =
    filter === "all" ? apps : apps.filter((a) => a.status === filter);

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
        <h1 className="text-2xl font-bold">Applications</h1>
        <Button variant="ghost" onClick={() => router.push("/dashboard")}>
          Back to Dashboard
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {(["all", "generated", "submitted", "failed"] as const).map((s) => {
          const count = s === "all" ? apps.length : apps.filter((a) => a.status === s).length;
          return (
            <Card
              key={s}
              className={`p-3 text-center cursor-pointer transition-colors ${filter === s ? "ring-2 ring-primary" : ""}`}
              onClick={() => setFilter(s)}
            >
              <p className="text-2xl font-bold">{count}</p>
              <p className="text-xs text-muted-foreground capitalize">{s}</p>
            </Card>
          );
        })}
      </div>

      {/* Application list */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">
            {apps.length === 0
              ? "No applications yet. Applications will appear here when you apply to jobs."
              : "No applications match this filter."}
          </p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((app) => (
            <Card
              key={app._id}
              className="p-4 flex items-center justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">{app.jobTitle || "Untitled"}</h3>
                  <Badge
                    variant="secondary"
                    className={STATUS_COLORS[app.status]}
                  >
                    {app.status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {app.company || "Unknown company"}
                  {app.appliedAt &&
                    ` · Applied ${new Date(app.appliedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {app.jobUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(app.jobUrl, "_blank")}
                  >
                    View Job
                  </Button>
                )}
                <select
                  className="text-sm border rounded px-2 py-1"
                  value={app.status}
                  onChange={(e) => handleStatusChange(app._id, e.target.value)}
                >
                  <option value="generated">Generated</option>
                  <option value="submitted">Submitted</option>
                  <option value="failed">Failed</option>
                  <option value="withdrawn">Withdrawn</option>
                </select>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => handleDelete(app._id)}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
