"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Experience } from "@/types/cv";

interface ExperienceFormProps {
  experience: Experience[];
  onChange: (experience: Experience[]) => void;
}

export function ExperienceForm({ experience, onChange }: ExperienceFormProps) {
  const updateItem = (index: number, field: keyof Experience, value: string | string[]) => {
    const updated = [...experience];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const addItem = () => {
    onChange([
      ...experience,
      {
        id: `exp-${Date.now()}`,
        company: "",
        title: "",
        location: "",
        startDate: "",
        endDate: "",
        bullets: [""],
      },
    ]);
  };

  const removeItem = (index: number) => {
    onChange(experience.filter((_, i) => i !== index));
  };

  const updateBullet = (expIndex: number, bulletIndex: number, value: string) => {
    const updated = [...experience];
    const bullets = [...updated[expIndex].bullets];
    bullets[bulletIndex] = value;
    updated[expIndex] = { ...updated[expIndex], bullets };
    onChange(updated);
  };

  const addBullet = (expIndex: number) => {
    const updated = [...experience];
    updated[expIndex] = {
      ...updated[expIndex],
      bullets: [...updated[expIndex].bullets, ""],
    };
    onChange(updated);
  };

  const removeBullet = (expIndex: number, bulletIndex: number) => {
    const updated = [...experience];
    updated[expIndex] = {
      ...updated[expIndex],
      bullets: updated[expIndex].bullets.filter((_, i) => i !== bulletIndex),
    };
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Experience
        </h3>
        <Button variant="outline" size="sm" onClick={addItem}>
          + Add
        </Button>
      </div>

      {experience.map((job, i) => (
        <Card key={job.id} className="p-4 space-y-3">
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
            <div>
              <Label>Job Title</Label>
              <Input
                value={job.title}
                onChange={(e) => updateItem(i, "title", e.target.value)}
                placeholder="Software Engineer"
              />
            </div>
            <div>
              <Label>Company</Label>
              <Input
                value={job.company}
                onChange={(e) => updateItem(i, "company", e.target.value)}
                placeholder="Acme Corp"
              />
            </div>
            <div>
              <Label>Location</Label>
              <Input
                value={job.location}
                onChange={(e) => updateItem(i, "location", e.target.value)}
                placeholder="San Francisco, CA"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Start</Label>
                <Input
                  value={job.startDate}
                  onChange={(e) => updateItem(i, "startDate", e.target.value)}
                  placeholder="Jan 2023"
                />
              </div>
              <div>
                <Label>End</Label>
                <Input
                  value={job.endDate}
                  onChange={(e) => updateItem(i, "endDate", e.target.value)}
                  placeholder="Present"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Bullet Points</Label>
            {job.bullets.map((bullet, bi) => (
              <div key={bi} className="flex gap-2">
                <Textarea
                  value={bullet}
                  onChange={(e) => updateBullet(i, bi, e.target.value)}
                  placeholder="Describe an achievement..."
                  rows={2}
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive self-start mt-1"
                  onClick={() => removeBullet(i, bi)}
                >
                  x
                </Button>
              </div>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => addBullet(i)}
            >
              + Add bullet
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
