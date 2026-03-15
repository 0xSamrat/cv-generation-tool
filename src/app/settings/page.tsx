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

export default function SettingsPage() {
  const { status } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/settings");
      return;
    }
    if (status === "authenticated") {
      apiFetch("/api/user/profile")
        .then((res) => res.json())
        .then((data) => setProfile(data))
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
    </div>
  );
}
