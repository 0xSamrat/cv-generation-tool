"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SkillGroup } from "@/types/cv";

/* ── TagListForm: flat string[] input (for certifications, languages) ── */

interface TagListFormProps {
  skills: string[];
  onChange: (skills: string[]) => void;
  label?: string;
}

export function TagListForm({ skills, onChange, label = "Skills" }: TagListFormProps) {
  const [input, setInput] = useState("");

  const addSkill = () => {
    const trimmed = input.trim();
    if (trimmed && !skills.includes(trimmed)) {
      onChange([...skills, trimmed]);
      setInput("");
    }
  };

  const removeSkill = (index: number) => {
    onChange(skills.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill();
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </h3>
      <div className="flex flex-wrap gap-2">
        {skills.map((skill, i) => (
          <Badge
            key={i}
            variant="secondary"
            className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
            onClick={() => removeSkill(i)}
          >
            {skill} &times;
          </Badge>
        ))}
      </div>
      <Input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={`Type a ${label.toLowerCase().replace(/s$/, "")} and press Enter`}
      />
    </div>
  );
}

/* ── SkillGroupsForm: categorized skill groups ── */

interface SkillGroupsFormProps {
  skills: SkillGroup[];
  onChange: (skills: SkillGroup[]) => void;
}

export function SkillGroupsForm({ skills, onChange }: SkillGroupsFormProps) {
  const addGroup = () => {
    onChange([
      ...skills,
      { id: `skill-${Date.now()}`, category: "", items: [] },
    ]);
  };

  const removeGroup = (index: number) => {
    onChange(skills.filter((_, i) => i !== index));
  };

  const updateCategory = (index: number, category: string) => {
    const updated = [...skills];
    updated[index] = { ...updated[index], category };
    onChange(updated);
  };

  const updateItems = (index: number, items: string[]) => {
    const updated = [...skills];
    updated[index] = { ...updated[index], items };
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Skills
        </h3>
        <Button variant="outline" size="sm" onClick={addGroup}>
          + Add Group
        </Button>
      </div>

      {skills.map((group, gi) => (
        <SkillGroupCard
          key={group.id}
          group={group}
          onCategoryChange={(cat) => updateCategory(gi, cat)}
          onItemsChange={(items) => updateItems(gi, items)}
          onRemove={() => removeGroup(gi)}
        />
      ))}
    </div>
  );
}

/* ── Single skill group card ── */

interface SkillGroupCardProps {
  group: SkillGroup;
  onCategoryChange: (category: string) => void;
  onItemsChange: (items: string[]) => void;
  onRemove: () => void;
}

function SkillGroupCard({ group, onCategoryChange, onItemsChange, onRemove }: SkillGroupCardProps) {
  const [input, setInput] = useState("");

  const addItem = () => {
    const trimmed = input.trim();
    if (trimmed && !group.items.includes(trimmed)) {
      onItemsChange([...group.items, trimmed]);
      setInput("");
    }
  };

  const removeItem = (index: number) => {
    onItemsChange(group.items.filter((_, i) => i !== index));
  };

  return (
    <div className="border rounded-md p-3 space-y-2">
      <div className="flex items-center gap-2">
        <Input
          value={group.category}
          onChange={(e) => onCategoryChange(e.target.value)}
          placeholder="Category name (e.g. Programming Languages)"
          className="font-semibold"
        />
        <Button variant="ghost" size="sm" onClick={onRemove}>
          &times;
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {group.items.map((item, i) => (
          <Badge
            key={i}
            variant="secondary"
            className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground text-xs"
            onClick={() => removeItem(i)}
          >
            {item} &times;
          </Badge>
        ))}
      </div>
      <Input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addItem();
          }
        }}
        placeholder="Type a skill and press Enter"
        className="text-sm"
      />
    </div>
  );
}
