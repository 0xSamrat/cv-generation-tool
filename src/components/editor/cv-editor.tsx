"use client";

import { Separator } from "@/components/ui/separator";
import { ContactForm } from "./contact-form";
import { SummaryForm } from "./summary-form";
import { ExperienceForm } from "./experience-form";
import { EducationForm } from "./education-form";
import { SkillsForm } from "./skills-form";
import { ProjectsForm } from "./projects-form";
import type { CvData } from "@/types/cv";

interface CvEditorProps {
  cvData: CvData;
  onChange: (data: CvData) => void;
}

export function CvEditor({ cvData, onChange }: CvEditorProps) {
  const update = (partial: Partial<CvData>) => {
    onChange({ ...cvData, ...partial });
  };

  return (
    <div className="space-y-6 p-4 overflow-y-auto h-full">
      <ContactForm
        contact={cvData.contact}
        onChange={(contact) => update({ contact })}
      />
      <Separator />

      <SummaryForm
        summary={cvData.summary}
        onChange={(summary) => update({ summary })}
      />
      <Separator />

      <ExperienceForm
        experience={cvData.experience}
        onChange={(experience) => update({ experience })}
      />
      <Separator />

      <EducationForm
        education={cvData.education}
        onChange={(education) => update({ education })}
      />
      <Separator />

      <SkillsForm
        skills={cvData.skills}
        onChange={(skills) => update({ skills })}
      />
      <Separator />

      <ProjectsForm
        projects={cvData.projects}
        onChange={(projects) => update({ projects })}
      />
      <Separator />

      <SkillsForm
        skills={cvData.certifications}
        onChange={(certifications) => update({ certifications })}
        label="Certifications"
      />
      <Separator />

      <SkillsForm
        skills={cvData.languages}
        onChange={(languages) => update({ languages })}
        label="Languages"
      />
    </div>
  );
}
