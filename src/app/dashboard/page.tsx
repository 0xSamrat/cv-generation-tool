"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api-fetch";

interface CvSummary {
  _id: string;
  name: string;
  pdfKey: string;
  createdAt: string;
  updatedAt: string;
}

const MAX_CVS = 5;

export default function DashboardPage() {
  const { user, status } = useAuth();
  const router = useRouter();
  const [cvs, setCvs] = useState<CvSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/dashboard");
      return;
    }
    if (status === "authenticated") {
      fetchCvs();
    }
  }, [status, router]);

  async function fetchCvs() {
    setLoading(true);
    try {
      const res = await apiFetch("/api/cvs");
      if (res.ok) {
        setCvs(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload(file: File) {
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch("/api/cvs", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Upload failed");
        return;
      }
      await res.json();
      await fetchCvs();
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRename(cvId: string, newName: string) {
    if (!newName.trim()) return;
    const res = await apiFetch(`/api/cvs/${cvId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    if (res.ok) {
      setCvs((prev) =>
        prev.map((cv) =>
          cv._id === cvId ? { ...cv, name: newName.trim() } : cv
        )
      );
    }
    setRenamingId(null);
  }

  async function handleDelete(cvId: string) {
    if (!confirm("Are you sure you want to delete this CV?")) return;
    const res = await apiFetch(`/api/cvs/${cvId}`, { method: "DELETE" });
    if (res.ok) {
      setCvs((prev) => prev.filter((cv) => cv._id !== cvId));
    }
  }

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
        <h1 className="text-2xl font-bold">My CVs</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {cvs.length}/{MAX_CVS}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleUpload(file);
              e.target.value = "";
            }}
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || cvs.length >= MAX_CVS}
          >
            {uploading ? "Uploading..." : "Upload CV"}
          </Button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => router.push("/jobs")}>
          Jobs
        </Button>
        <Button variant="outline" size="sm" onClick={() => router.push("/applications")}>
          Applications
        </Button>
        <Button variant="outline" size="sm" onClick={() => router.push("/settings")}>
          Settings
        </Button>
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 p-3 rounded">
          {error}
        </p>
      )}

      {cvs.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground text-lg">
            No CVs uploaded yet. Upload your first CV to get started.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {cvs.map((cv) => (
            <Card
              key={cv._id}
              className="p-4 flex items-center justify-between"
            >
              <div>
                {renamingId === cv._id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleRename(cv._id, renameValue);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      autoFocus
                      className="text-sm border rounded px-2 py-1"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={() => handleRename(cv._id, renameValue)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setRenamingId(null);
                      }}
                    />
                  </form>
                ) : (
                  <h3
                    className="font-medium cursor-pointer hover:underline"
                    onClick={() => {
                      setRenamingId(cv._id);
                      setRenameValue(cv.name);
                    }}
                    title="Click to rename"
                  >
                    {cv.name}
                  </h3>
                )}
                <p className="text-sm text-muted-foreground">
                  Uploaded{" "}
                  {new Date(cv.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {cv.pdfKey && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      window.open(`/api/cvs/${cv._id}/pdf`, "_blank")
                    }
                  >
                    View PDF
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`/editor/${cv._id}`)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => handleDelete(cv._id)}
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
