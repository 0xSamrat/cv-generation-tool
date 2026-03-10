"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Education } from "@/types/cv";

interface EducationFormProps {
  education: Education[];
  onChange: (education: Education[]) => void;
}

export function EducationForm({ education, onChange }: EducationFormProps) {
  const updateItem = (index: number, field: keyof Education, value: string) => {
    const updated = [...education];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const addItem = () => {
    onChange([
      ...education,
      {
        id: `edu-${Date.now()}`,
        institution: "",
        degree: "",
        field: "",
        startDate: "",
        endDate: "",
      },
    ]);
  };

  const removeItem = (index: number) => {
    onChange(education.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Education
        </h3>
        <Button variant="outline" size="sm" onClick={addItem}>
          + Add
        </Button>
      </div>

      {education.map((edu, i) => (
        <Card key={edu.id} className="p-4 space-y-3">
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
              <Label>Institution</Label>
              <Input
                value={edu.institution}
                onChange={(e) => updateItem(i, "institution", e.target.value)}
                placeholder="University of California, Berkeley"
              />
            </div>
            <div>
              <Label>Degree</Label>
              <Input
                value={edu.degree}
                onChange={(e) => updateItem(i, "degree", e.target.value)}
                placeholder="Bachelor of Science"
              />
            </div>
            <div>
              <Label>Field</Label>
              <Input
                value={edu.field}
                onChange={(e) => updateItem(i, "field", e.target.value)}
                placeholder="Computer Science"
              />
            </div>
            <div>
              <Label>Start</Label>
              <Input
                value={edu.startDate}
                onChange={(e) => updateItem(i, "startDate", e.target.value)}
                placeholder="Aug 2015"
              />
            </div>
            <div>
              <Label>End</Label>
              <Input
                value={edu.endDate}
                onChange={(e) => updateItem(i, "endDate", e.target.value)}
                placeholder="May 2019"
              />
            </div>
            <div>
              <Label>GPA (optional)</Label>
              <Input
                value={edu.gpa || ""}
                onChange={(e) => updateItem(i, "gpa", e.target.value)}
                placeholder="3.8"
              />
            </div>
            <div>
              <Label>Notes (optional)</Label>
              <Input
                value={edu.notes || ""}
                onChange={(e) => updateItem(i, "notes", e.target.value)}
                placeholder="Dean's List, Honors..."
              />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
