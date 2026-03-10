"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { CvData } from "@/types/cv";

interface PdfPreviewProps {
  cvData: CvData;
  templateId: string;
  accentColor: string | undefined;
}

export function PdfPreview({ cvData, templateId, accentColor }: PdfPreviewProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchPdf = useCallback(async () => {
    // Abort any in-flight request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // Don't fetch if no name yet
    if (!cvData.contact.name.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvData, templateId, accentColor }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to generate preview");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      // Revoke the previous blob URL
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setIsLoading(false);
    }
  }, [cvData, templateId, accentColor]);

  // Debounced fetch on data changes (500ms), immediate on template/colour changes
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(fetchPdf, 500);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [fetchPdf]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="h-full flex flex-col bg-muted/30 rounded-lg border">
      <div className="flex items-center justify-between px-3 py-2 border-b">
        <span className="text-sm font-medium">Preview</span>
        {isLoading && (
          <span className="text-xs text-muted-foreground animate-pulse">
            Generating...
          </span>
        )}
      </div>

      <div className="flex-1 relative">
        {error && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <p className="text-sm text-destructive text-center">{error}</p>
          </div>
        )}

        {pdfUrl && !error && (
          <iframe
            src={pdfUrl}
            className="w-full h-full rounded-b-lg"
            title="CV Preview"
          />
        )}

        {!pdfUrl && !error && !isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Start editing to see a live preview
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
