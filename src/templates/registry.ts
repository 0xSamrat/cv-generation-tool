import type { CvTemplate } from "@/types/cv";

export const templates: CvTemplate[] = [
  {
    id: "modern",
    name: "Modern",
    description: "Clean header with accent colour, sans-serif",
    thumbnail: "/templates/modern.png",
    accentColors: ["#2563eb", "#059669", "#dc2626", "#7c3aed", "#ea580c"],
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Black & white, compact, ATS-optimised",
    thumbnail: "/templates/minimal.png",
    accentColors: [],
  },
  {
    id: "sidebar",
    name: "Sidebar",
    description: "Coloured left panel for contact & skills",
    thumbnail: "/templates/sidebar.png",
    accentColors: ["#1e3a5f", "#2d3748", "#4a1942", "#1a3c34", "#3b1f0b"],
  },
  {
    id: "academic",
    name: "Academic",
    description: "Serif, formal, suitable for research roles",
    thumbnail: "/templates/academic.png",
    accentColors: ["#1e3a5f", "#8b0000"],
  },
  {
    id: "professional",
    name: "Professional",
    description: "Traditional ATS-friendly layout, centered headings, 90+ ATS score",
    thumbnail: "/templates/professional.png",
    accentColors: [],
  },
];

export function getTemplate(id: string): CvTemplate | undefined {
  return templates.find((t) => t.id === id);
}
