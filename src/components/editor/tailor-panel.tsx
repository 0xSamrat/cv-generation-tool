"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { CvData } from "@/types/cv";

interface TailorPanelProps {
  cvData: CvData;
  onTailored: (tailored: CvData) => void;
  onSaveSnapshot: () => void;
}

export function TailorPanel({ cvData, onTailored, onSaveSnapshot }: TailorPanelProps) {
  const [jobDescription, setJobDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTailor = async () => {
    if (!jobDescription.trim()) return;

    setIsLoading(true);
    setError(null);

    // Save snapshot before tailoring so user can revert
    onSaveSnapshot();

    try {
      const res = await fetch("/api/tailor-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvData, jobDescription }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to tailor CV");
      }

      onTailored(data as CvData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Tailor to Job
      </h3>
      <Textarea
        value={jobDescription}
        onChange={(e) => setJobDescription(e.target.value)}
        placeholder="Paste the job description here..."
        rows={5}
        disabled={isLoading}
        className="max-h-[120px] overflow-y-auto resize-none"
      />
      <Button
        onClick={handleTailor}
        disabled={isLoading || !jobDescription.trim()}
        className="w-full"
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
            Tailoring...
          </span>
        ) : (
          "Tailor CV"
        )}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="text-xs text-muted-foreground space-y-1">
        <p className="font-medium">AI will optimise your CV for ATS matching:</p>
        <ul className="list-disc list-inside space-y-0.5 ml-1">
          <li>Match keywords from the job description</li>
          <li>Rewrite summary, bullets &amp; project descriptions</li>
          <li>Adjust professional title to target role</li>
          <li>Reorder skills by relevance</li>
        </ul>
        <p>Factual details (companies, dates, education) won&apos;t change.</p>
      </div>
    </div>
  );
}
