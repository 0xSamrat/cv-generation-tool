"use client";

import { useCvStore } from "@/hooks/use-cv-store";
import { UploadScreen } from "@/components/upload-screen";
import { CvEditor } from "@/components/editor/cv-editor";
import { TemplatePicker } from "@/components/editor/template-picker";
import { PdfPreview } from "@/components/editor/pdf-preview";
import { TailorPanel } from "@/components/editor/tailor-panel";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function Home() {
  const store = useCvStore();

  // ── Upload phase ─────────────────────────────────────
  if (store.phase === "upload") {
    return (
      <UploadScreen
        isLoading={store.isLoading}
        error={store.error}
        onUpload={(file) => store.uploadAndParse(file)}
      />
    );
  }

  // ── Edit phase ───────────────────────────────────────
  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-2 border-b bg-background shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold">CV Editor</h1>
          <Button variant="ghost" size="sm" onClick={store.reset}>
            Upload new CV
          </Button>
          {store.preTailorSnapshot && (
            <Button
              variant="outline"
              size="sm"
              onClick={store.revertToSnapshot}
            >
              Revert to original
            </Button>
          )}
        </div>
        <Button
          size="sm"
          onClick={async () => {
            const res = await fetch("/api/generate-pdf", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                cvData: store.cvData,
                templateId: store.templateId,
                accentColor: store.accentColor,
              }),
            });
            if (!res.ok) return;
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${store.cvData.contact.name || "cv"}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Download PDF
        </Button>
      </header>

      {/* Main layout: sidebar (editor + template) | preview */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel: editor + template picker */}
        <div className="w-[480px] shrink-0 border-r flex flex-col overflow-hidden">
          {/* Template picker at top */}
          <div className="p-4 border-b shrink-0 overflow-y-auto max-h-[320px]">
            <TemplatePicker
              selectedId={store.templateId}
              accentColor={store.accentColor}
              onSelectTemplate={store.setTemplateId}
              onSelectColor={store.setAccentColor}
            />
          </div>

          <Separator />

          {/* Tailor to job description */}
          <div className="p-4 border-b shrink-0 max-h-[280px] overflow-y-auto">
            <TailorPanel
              cvData={store.cvData}
              onTailored={store.setCvData}
              onSaveSnapshot={store.saveSnapshot}
            />
          </div>

          <Separator />

          {/* Editor forms scroll area */}
          <div className="flex-1 overflow-y-auto min-h-0">
            <CvEditor
              cvData={store.cvData}
              onChange={store.setCvData}
            />
          </div>
        </div>

        {/* Right panel: live PDF preview */}
        <div className="flex-1 p-4">
          <PdfPreview
            cvData={store.cvData}
            templateId={store.templateId}
            accentColor={store.accentColor}
          />
        </div>
      </div>
    </div>
  );
}
