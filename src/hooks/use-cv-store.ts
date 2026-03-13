"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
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

  // ── Auth (for persistence) ──────────────────────────
  const { data: session, status: sessionStatus } = useSession();
  const isAuthenticated = sessionStatus === "authenticated" && !!session?.user;
  const isAuthenticatedRef = useRef(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;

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

      const parsed = data as CvData;
      setCvData(parsed);
      setPhase("edit");

      // Save the original parsed CV to DB (authenticated users only)
      if (isAuthenticatedRef.current) {
        fetch("/api/user/cv", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cvData: parsed }),
        }).catch(() => {});
      }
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

  // ── Load base CV from DB on mount (authenticated users only) ──
  const hasLoadedRef = useRef(false);
  useEffect(() => {
    if (!isAuthenticated || hasLoadedRef.current) return;
    hasLoadedRef.current = true;

    (async () => {
      try {
        const res = await fetch("/api/user/profile");
        if (!res.ok) return;
        const profile = await res.json();
        if (profile.baseCvData && profile.baseCvData.contact) {
          setCvData(profile.baseCvData);
          setPhase("edit");
        }
        if (profile.preferredTemplateId) {
          setTemplateId(profile.preferredTemplateId);
        }
        if (profile.preferredAccentColor) {
          setAccentColor(profile.preferredAccentColor);
        }
      } catch {
        // Silently fail — user can still use the app without persistence
      }
    })();
  }, [isAuthenticated]);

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
