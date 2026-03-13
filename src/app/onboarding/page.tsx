"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export default function OnboardingPage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();

  const [form, setForm] = useState({
    targetRole: "",
    yearsOfExperience: "",
    workAuthorization: "",
    salaryExpectation: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (status === "loading") {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    router.push("/login?callbackUrl=/onboarding");
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          yearsOfExperience: Number(form.yearsOfExperience) || 0,
          onboardingComplete: true,
        }),
      });

      if (!res.ok) {
        setError("Failed to save profile. Please try again.");
        return;
      }

      // Update the session so middleware knows onboarding is complete
      await update();
      router.push("/dashboard");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
      <Card className="max-w-lg w-full p-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold">
            Welcome, {session?.user?.name?.split(" ")[0]}!
          </h1>
          <p className="text-sm text-muted-foreground">
            Tell us a bit about yourself so we can tailor your experience.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="targetRole">Target Role</Label>
            <Input
              id="targetRole"
              placeholder="e.g. Frontend Developer, Data Scientist"
              value={form.targetRole}
              onChange={(e) =>
                setForm((f) => ({ ...f, targetRole: e.target.value }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="yearsOfExperience">Years of Experience</Label>
            <Input
              id="yearsOfExperience"
              type="number"
              min="0"
              max="50"
              placeholder="e.g. 3"
              value={form.yearsOfExperience}
              onChange={(e) =>
                setForm((f) => ({ ...f, yearsOfExperience: e.target.value }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="workAuthorization">Work Authorization</Label>
            <Input
              id="workAuthorization"
              placeholder="e.g. US Citizen, H1B, EU Work Permit"
              value={form.workAuthorization}
              onChange={(e) =>
                setForm((f) => ({ ...f, workAuthorization: e.target.value }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="salaryExpectation">
              Salary Expectation (optional)
            </Label>
            <Input
              id="salaryExpectation"
              placeholder="e.g. $120k-150k"
              value={form.salaryExpectation}
              onChange={(e) =>
                setForm((f) => ({ ...f, salaryExpectation: e.target.value }))
              }
            />
          </div>

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 p-3 rounded">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving ? "Saving..." : "Continue"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                // Allow skipping — mark onboarding complete with empty fields
                fetch("/api/user/profile", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ onboardingComplete: true }),
                }).then(() => {
                  update();
                  router.push("/dashboard");
                });
              }}
            >
              Skip
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
