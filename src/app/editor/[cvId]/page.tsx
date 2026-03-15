"use client";

import { useEffect, useState, useRef, useCallback, use } from "react";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/api-fetch";
import { useRouter } from "next/navigation";
import type { CvData } from "@/types/cv";
import { CvEditor } from "@/components/editor/cv-editor";
import { TemplatePicker } from "@/components/editor/template-picker";
import { PdfPreview } from "@/components/editor/pdf-preview";
import { TailorPanel } from "@/components/editor/tailor-panel";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function EditorPage({
  params,
}: {
  params: Promise<{ cvId: string }>;
}) {
  const { cvId } = use(params);
  const { status } = useAuth();
  const router = useRouter();

  const [cvData, setCvData] = useState<CvData | null>(null);
  const [cvName, setCvName] = useState("");
  const [templateId, setTemplateId] = useState("modern");
  const [accentColor, setAccentColor] = useState<string | undefined>("#2563eb");
  const [preTailorSnapshot, setPreTailorSnapshot] = useState<CvData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const cvDataRef = useRef(cvData);
  cvDataRef.current = cvData;

  // Auto-save debounce
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const autoSave = useCallback(
    (data: CvData) => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(async () => {
        setSaving(true);
        try {
          await apiFetch(`/api/cvs/${cvId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cvData: data }),
          });
        } finally {
          setSaving(false);
        }
      }, 1500);
    },
    [cvId]
  );

  const handleCvDataChange = useCallback(
    (data: CvData) => {
      setCvData(data);
      autoSave(data);
    },
    [autoSave]
  );

  // Load CV data
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/editor/" + cvId);
      return;
    }
    if (status !== "authenticated") return;

    (async () => {
      try {
        const res = await apiFetch(`/api/cvs/${cvId}`);
        if (!res.ok) {
          router.push("/dashboard");
          return;
        }
        const data = await res.json();
        setCvData(data.cvData);
        setCvName(data.name);
      } finally {
        setLoading(false);
      }
    })();
  }, [cvId, status, router]);

  if (loading || !cvData) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center">
        <p className="text-muted-foreground">Loading CV...</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b bg-background shrink-0">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">{cvName}</h2>
          {saving && (
            <span className="text-xs text-muted-foreground">Saving...</span>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard")}
          >
            Back to Dashboard
          </Button>
          {preTailorSnapshot && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCvData(preTailorSnapshot);
                setPreTailorSnapshot(null);
              }}
            >
              Revert to original
            </Button>
          )}
        </div>
        <Button
          size="sm"
          onClick={async () => {
            const res = await apiFetch("/api/generate-pdf", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                cvData,
                templateId,
                accentColor,
              }),
            });
            if (!res.ok) return;
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${cvData.contact.name || "cv"}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Download PDF
        </Button>
      </div>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <div className="w-[480px] shrink-0 border-r flex flex-col overflow-hidden">
          <div className="p-4 border-b shrink-0 overflow-y-auto max-h-[320px]">
            <TemplatePicker
              selectedId={templateId}
              accentColor={accentColor}
              onSelectTemplate={setTemplateId}
              onSelectColor={setAccentColor}
            />
          </div>

          <Separator />

          <div className="p-4 border-b shrink-0 max-h-[280px] overflow-y-auto">
            <TailorPanel
              cvData={cvData}
              onTailored={handleCvDataChange}
              onSaveSnapshot={() =>
                setPreTailorSnapshot(structuredClone(cvData))
              }
            />
          </div>

          <Separator />

          <div className="flex-1 overflow-y-auto min-h-0">
            <CvEditor cvData={cvData} onChange={handleCvDataChange} />
          </div>
        </div>

        {/* Right panel: PDF preview */}
        <div className="flex-1 p-4">
          <PdfPreview
            cvData={cvData}
            templateId={templateId}
            accentColor={accentColor}
          />
        </div>
      </div>
    </div>
  );
}
