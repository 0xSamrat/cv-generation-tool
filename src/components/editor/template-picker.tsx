"use client";

import { Card } from "@/components/ui/card";
import { templates } from "@/templates/registry";
import { cn } from "@/lib/utils";

interface TemplatePickerProps {
  selectedId: string;
  accentColor: string | undefined;
  onSelectTemplate: (id: string) => void;
  onSelectColor: (color: string | undefined) => void;
}

export function TemplatePicker({
  selectedId,
  accentColor,
  onSelectTemplate,
  onSelectColor,
}: TemplatePickerProps) {
  const selected = templates.find((t) => t.id === selectedId);

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Template
      </h3>

      {/* Template cards */}
      <div className="grid grid-cols-2 gap-2">
        {templates.map((t) => (
          <Card
            key={t.id}
            className={cn(
              "cursor-pointer p-3 transition-all hover:ring-2 hover:ring-primary/50",
              selectedId === t.id && "ring-2 ring-primary bg-primary/5"
            )}
            onClick={() => onSelectTemplate(t.id)}
          >
            {/* Placeholder thumbnail */}
            <div
              className={cn(
                "h-16 rounded mb-2 flex items-center justify-center text-xs font-medium",
                t.id === "modern" && "bg-blue-50 text-blue-600",
                t.id === "minimal" && "bg-gray-100 text-gray-600",
                t.id === "sidebar" && "bg-indigo-50 text-indigo-600",
                t.id === "academic" && "bg-amber-50 text-amber-700"
              )}
            >
              {t.name}
            </div>
            <p className="text-xs font-medium">{t.name}</p>
            <p className="text-xs text-muted-foreground">{t.description}</p>
          </Card>
        ))}
      </div>

      {/* Accent colour picker — only for templates that support it */}
      {selected && selected.accentColors.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Accent Colour
          </h3>
          <div className="flex gap-2 flex-wrap">
            {selected.accentColors.map((color) => (
              <button
                key={color}
                className={cn(
                  "w-7 h-7 rounded-full border-2 transition-all",
                  accentColor === color
                    ? "border-foreground scale-110"
                    : "border-transparent hover:border-muted-foreground/50"
                )}
                style={{ backgroundColor: color }}
                onClick={() => onSelectColor(color)}
                title={color}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
