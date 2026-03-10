"use client";

import { useCallback, useRef, useState } from "react";
import type { CvData } from "@/types/cv";

const emptyCv: CvData = {
  contact: { name: "", email: "", phone: "", location: "" },
  summary: "",
  experience: [],
  education: [],
  skills: [],
  projects: [],
  hackathons: [],
  hackathonsSectionTitle: "Hackathons & Achievements",
  certifications: [],
  languages: [],
};

export type AppPhase = "upload" | "edit";

export interface CvStore {
  // ── State ─────────────────────────────────────────────
  phase: AppPhase;
  cvData: CvData;
  templateId: string;
  accentColor: string | undefined;
  /** Snapshot taken before AI tailoring — used for revert */
  preTailorSnapshot: CvData | null;
  isLoading: boolean;
  error: string | null;

  // ── Actions ───────────────────────────────────────────
  setCvData: (data: CvData) => void;
  updateCvData: (partial: Partial<CvData>) => void;
  setTemplateId: (id: string) => void;
  setAccentColor: (color: string | undefined) => void;
  setPhase: (phase: AppPhase) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  /** Upload a PDF and parse it via the API */
  uploadAndParse: (file: File) => Promise<void>;

  /** Save current CV data as pre-tailor snapshot */
  saveSnapshot: () => void;
  /** Revert to the pre-tailor snapshot */
  revertToSnapshot: () => void;

  /** Reset everything back to upload phase */
  reset: () => void;
}

export function useCvStore(): CvStore {
  const [phase, setPhase] = useState<AppPhase>("upload");
  const [cvData, setCvData] = useState<CvData>(emptyCv);
  const [templateId, setTemplateId] = useState("modern");
  const [accentColor, setAccentColor] = useState<string | undefined>("#2563eb");
  const [preTailorSnapshot, setPreTailorSnapshot] = useState<CvData | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ref to always access latest cvData in callbacks without stale closures
  const cvDataRef = useRef(cvData);
  cvDataRef.current = cvData;

  const updateCvData = useCallback((partial: Partial<CvData>) => {
    setCvData((prev) => ({ ...prev, ...partial }));
  }, []);

  const uploadAndParse = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/parse-cv", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to parse CV");
      }

      setCvData(data as CvData);
      setPhase("edit");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  const saveSnapshot = useCallback(() => {
    setPreTailorSnapshot(structuredClone(cvDataRef.current));
  }, []);

  const revertToSnapshot = useCallback(() => {
    if (preTailorSnapshot) {
      setCvData(preTailorSnapshot);
      setPreTailorSnapshot(null);
    }
  }, [preTailorSnapshot]);

  const reset = useCallback(() => {
    setPhase("upload");
    setCvData(emptyCv);
    setPreTailorSnapshot(null);
    setError(null);
    setLoading(false);
  }, []);

  return {
    phase,
    cvData,
    templateId,
    accentColor,
    preTailorSnapshot,
    isLoading,
    error,
    setCvData,
    updateCvData,
    setTemplateId,
    setAccentColor,
    setPhase,
    setLoading,
    setError,
    uploadAndParse,
    saveSnapshot,
    revertToSnapshot,
    reset,
  };
}
