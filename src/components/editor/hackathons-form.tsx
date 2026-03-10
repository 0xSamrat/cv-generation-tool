"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Achievement } from "@/types/cv";

interface HackathonsFormProps {
  hackathons: Achievement[];
  sectionTitle: string;
  onChange: (hackathons: Achievement[]) => void;
  onTitleChange: (title: string) => void;
}

export function HackathonsForm({
  hackathons,
  sectionTitle,
  onChange,
  onTitleChange,
}: HackathonsFormProps) {
  const updateItem = (index: number, field: keyof Achievement, value: string) => {
    const updated = [...hackathons];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const addItem = () => {
    onChange([
      ...hackathons,
      {
        id: `hack-${Date.now()}`,
        title: "",
        description: "",
        date: "",
        url: "",
      },
    ]);
  };

  const removeItem = (index: number) => {
    onChange(hackathons.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Hackathons & Achievements
        </h3>
        <Button variant="outline" size="sm" onClick={addItem}>
          + Add
        </Button>
      </div>

      {/* Editable section title */}
      <div>
        <Label className="text-xs text-muted-foreground">Section Title (shown in PDF)</Label>
        <Input
          value={sectionTitle}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Hackathons & Achievements"
        />
      </div>

      {hackathons.map((item, i) => (
        <Card key={item.id} className="p-4 space-y-3">
          <div className="flex items-start justify-between">
            <span className="text-xs text-muted-foreground">#{i + 1}</span>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive h-6 px-2"
              onClick={() => removeItem(i)}
            >
              Remove
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Title</Label>
              <Input
                value={item.title}
                onChange={(e) => updateItem(i, "title", e.target.value)}
                placeholder="Hackathon Name / Achievement"
              />
            </div>
            <div>
              <Label>Date</Label>
              <Input
                value={item.date || ""}
                onChange={(e) => updateItem(i, "date", e.target.value)}
                placeholder="March 2024"
              />
            </div>
            <div>
              <Label>URL (optional)</Label>
              <Input
                value={item.url || ""}
                onChange={(e) => updateItem(i, "url", e.target.value)}
                placeholder="https://devpost.com/..."
              />
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              value={item.description}
              onChange={(e) => updateItem(i, "description", e.target.value)}
              placeholder="What you built or achieved..."
              rows={2}
            />
          </div>
        </Card>
      ))}

      {hackathons.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">
          No hackathons or achievements yet. Click &quot;+ Add&quot; to add one.
        </p>
      )}
    </div>
  );
}
