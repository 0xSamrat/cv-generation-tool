"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/api-fetch";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

interface Profile {
  name: string;
  email: string;
  image: string;
  targetRole: string;
  yearsOfExperience: number;
  workAuthorization: string;
  salaryExpectation: string;
  preferredTemplateId: string;
  preferredAccentColor: string;
}

interface ApiKeyInfo {
  _id: string;
  keyPrefix: string;
  label: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export default function SettingsPage() {
  const { status } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // API key state
  const [apiKeys, setApiKeys] = useState<ApiKeyInfo[]>([]);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [generatingKey, setGeneratingKey] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/settings");
      return;
    }
    if (status === "authenticated") {
      Promise.all([
        apiFetch("/api/user/profile").then((res) => res.json()),
        apiFetch("/api/user/api-key").then((res) => res.json()),
      ])
        .then(([profileData, keysData]) => {
          setProfile(profileData);
          if (Array.isArray(keysData)) setApiKeys(keysData);
        })
        .finally(() => setLoading(false));
    }
  }, [status, router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError("");
    setSuccess(false);

    try {
      const res = await apiFetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: profile.targetRole,
          yearsOfExperience: profile.yearsOfExperience,
          workAuthorization: profile.workAuthorization,
          salaryExpectation: profile.salaryExpectation,
          preferredTemplateId: profile.preferredTemplateId,
          preferredAccentColor: profile.preferredAccentColor,
        }),
      });
      if (!res.ok) {
        setError("Failed to save. Please try again.");
        return;
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !profile) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Settings</h1>
        <Button variant="ghost" onClick={() => router.push("/dashboard")}>
          Back to Dashboard
        </Button>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-4 mb-6">
          {profile.image ? (
            <img
              src={profile.image}
              alt={profile.name}
              className="h-16 w-16 rounded-full"
            />
          ) : (
            <div className="h-16 w-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold">
              {profile.name?.[0]?.toUpperCase()}
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold">{profile.name}</h2>
            <p className="text-sm text-muted-foreground">{profile.email}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="targetRole">Target Role</Label>
            <Input
              id="targetRole"
              value={profile.targetRole}
              onChange={(e) =>
                setProfile((p) => p && { ...p, targetRole: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="yearsOfExperience">Years of Experience</Label>
            <Input
              id="yearsOfExperience"
              type="number"
              min="0"
              max="50"
              value={profile.yearsOfExperience}
              onChange={(e) =>
                setProfile(
                  (p) =>
                    p && {
                      ...p,
                      yearsOfExperience: Number(e.target.value) || 0,
                    }
                )
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="workAuthorization">Work Authorization</Label>
            <Input
              id="workAuthorization"
              value={profile.workAuthorization}
              onChange={(e) =>
                setProfile(
                  (p) => p && { ...p, workAuthorization: e.target.value }
                )
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="salaryExpectation">Salary Expectation</Label>
            <Input
              id="salaryExpectation"
              value={profile.salaryExpectation}
              onChange={(e) =>
                setProfile(
                  (p) => p && { ...p, salaryExpectation: e.target.value }
                )
              }
            />
          </div>

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 p-3 rounded">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-green-600 bg-green-50 p-3 rounded">
              Settings saved successfully.
            </p>
          )}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </Card>
      {/* AI Integration — API Key Management */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">AI Integration</h2>
        <p className="text-sm text-muted-foreground">
          Generate an API key to connect AI tools (Claude, Cursor, etc.) to your account.
          Jobs found by AI will appear on your Jobs dashboard.
        </p>

        {/* Newly generated key — shown once */}
        {newKey && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-3">
            <p className="text-sm font-medium text-green-800">
              API key generated! Copy it now — you won&apos;t see it again.
            </p>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={newKey}
                className="font-mono text-sm"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(newKey);
                  setKeyCopied(true);
                  setTimeout(() => setKeyCopied(false), 2000);
                }}
              >
                {keyCopied ? "Copied!" : "Copy"}
              </Button>
            </div>
            <div className="bg-white border rounded-lg p-3 space-y-2">
              <p className="text-sm font-medium">Quick Setup for Claude Desktop:</p>
              <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Open Claude Desktop &rarr; Settings &rarr; Developer &rarr; Edit Config</li>
                <li>Add this to the &quot;mcpServers&quot; section:</li>
              </ol>
              <pre className="bg-gray-100 rounded p-2 text-xs overflow-x-auto">
{`{
  "mcpServers": {
    "cv-tool": {
      "url": "http://localhost:3001/mcp?apiKey=${newKey}"
    }
  }
}`}
              </pre>
              <ol start={3} className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Restart Claude Desktop</li>
                <li>Ask Claude: &quot;Find React developer jobs for me&quot;</li>
              </ol>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setNewKey(null)}>
              Dismiss
            </Button>
          </div>
        )}

        {/* Generate button */}
        {apiKeys.length < 3 && (
          <Button
            disabled={generatingKey}
            onClick={async () => {
              setGeneratingKey(true);
              try {
                const res = await apiFetch("/api/user/api-key", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ label: "Default" }),
                });
                if (res.ok) {
                  const data = await res.json();
                  setNewKey(data.key);
                  // Refresh key list
                  const listRes = await apiFetch("/api/user/api-key");
                  if (listRes.ok) {
                    const keys = await listRes.json();
                    if (Array.isArray(keys)) setApiKeys(keys);
                  }
                }
              } finally {
                setGeneratingKey(false);
              }
            }}
          >
            {generatingKey ? "Generating..." : "Generate API Key"}
          </Button>
        )}

        {/* Existing keys list */}
        {apiKeys.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Your API Keys</p>
            {apiKeys.map((k) => (
              <div
                key={k._id}
                className="flex items-center justify-between border rounded-lg p-3"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-mono">{k.keyPrefix}</p>
                  <p className="text-xs text-muted-foreground">
                    {k.label}
                    {k.lastUsedAt
                      ? ` · Last used ${new Date(k.lastUsedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                      : " · Never used"}
                    {` · Created ${new Date(k.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={async () => {
                    if (!confirm("Revoke this API key? Any AI tools using it will stop working.")) return;
                    const res = await apiFetch("/api/user/api-key", {
                      method: "DELETE",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ keyId: k._id }),
                    });
                    if (res.ok) {
                      setApiKeys((prev) => prev.filter((key) => key._id !== k._id));
                    }
                  }}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
