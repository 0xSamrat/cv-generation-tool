"use client";

import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface UploadScreenProps {
  isLoading: boolean;
  error: string | null;
  onUpload: (file: File) => void;
}

export function UploadScreen({ isLoading, error, onUpload }: UploadScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(
    (file: File) => {
      if (file.type !== "application/pdf") {
        return;
      }
      onUpload(file);
    },
    [onUpload]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-lg space-y-6 text-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">CV Editor</h1>
          <p className="text-muted-foreground mt-2">
            Upload your CV as a PDF, edit it, tailor it to a job description,
            and download a polished version.
          </p>
        </div>

        <Card
          className={`
            p-10 border-2 border-dashed cursor-pointer transition-colors
            ${isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"}
          `}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />

          {isLoading ? (
            <div className="space-y-2">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-muted-foreground">
                Parsing your CV with AI...
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-4xl">&#128196;</div>
              <p className="font-medium">Drop your PDF here or click to browse</p>
              <p className="text-xs text-muted-foreground">PDF files only, up to 10 MB</p>
            </div>
          )}
        </Card>

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}
      </div>
    </div>
  );
}
