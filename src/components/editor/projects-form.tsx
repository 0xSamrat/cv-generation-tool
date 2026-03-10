"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import type { Project } from "@/types/cv";

interface ProjectsFormProps {
  projects: Project[];
  onChange: (projects: Project[]) => void;
}

export function ProjectsForm({ projects, onChange }: ProjectsFormProps) {
  const updateItem = (index: number, field: keyof Project, value: string | string[]) => {
    const updated = [...projects];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const addItem = () => {
    onChange([
      ...projects,
      {
        id: `proj-${Date.now()}`,
        name: "",
        description: "",
        technologies: [],
      },
    ]);
  };

  const removeItem = (index: number) => {
    onChange(projects.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Projects
        </h3>
        <Button variant="outline" size="sm" onClick={addItem}>
          + Add
        </Button>
      </div>

      {projects.map((proj, i) => (
        <Card key={proj.id} className="p-4 space-y-3">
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
              <Label>Project Name</Label>
              <Input
                value={proj.name}
                onChange={(e) => updateItem(i, "name", e.target.value)}
                placeholder="My Project"
              />
            </div>
            <div>
              <Label>URL (optional)</Label>
              <Input
                value={proj.url || ""}
                onChange={(e) => updateItem(i, "url", e.target.value)}
                placeholder="github.com/user/project"
              />
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea
                value={proj.description}
                onChange={(e) => updateItem(i, "description", e.target.value)}
                placeholder="What does this project do?"
                rows={2}
              />
            </div>
            <div className="col-span-2">
              <TechInput
                technologies={proj.technologies}
                onChange={(techs) => updateItem(i, "technologies", techs)}
              />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function TechInput({
  technologies,
  onChange,
}: {
  technologies: string[];
  onChange: (techs: string[]) => void;
}) {
  const [input, setInput] = useState("");

  const add = () => {
    const trimmed = input.trim();
    if (trimmed && !technologies.includes(trimmed)) {
      onChange([...technologies, trimmed]);
      setInput("");
    }
  };

  return (
    <div className="space-y-1">
      <Label>Technologies</Label>
      <div className="flex flex-wrap gap-1 mb-1">
        {technologies.map((tech, i) => (
          <Badge
            key={i}
            variant="secondary"
            className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
            onClick={() => onChange(technologies.filter((_, idx) => idx !== i))}
          >
            {tech} &times;
          </Badge>
        ))}
      </div>
      <Input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        placeholder="Type a technology and press Enter"
      />
    </div>
  );
}
