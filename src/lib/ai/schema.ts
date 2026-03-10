/**
 * JSON Schema for CvData — shared across all AI providers.
 * Used for structured output / function-calling to guarantee valid JSON.
 */
export const cvDataSchema = {
  type: "object" as const,
  properties: {
    contact: {
      type: "object",
      properties: {
        name: { type: "string", description: "Full name" },
        title: { type: "string", description: "Professional title/tagline, e.g. 'Senior Software Engineer' or empty string if not available" },
        email: { type: "string", description: "Email address" },
        phone: { type: "string", description: "Phone number" },
        location: { type: "string", description: "City, State/Country" },
        linkedin: { type: "string", description: "LinkedIn URL or empty string if not available" },
        github: { type: "string", description: "GitHub URL or empty string if not available" },
        website: { type: "string", description: "Personal website URL or empty string if not available" },
      },
      required: ["name", "title", "email", "phone", "location", "linkedin", "github", "website"],
      additionalProperties: false,
    },
    summary: {
      type: "string",
      description:
        "Professional summary or objective. If none exists, write a brief one based on the CV content.",
    },
    experience: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "Unique identifier (use format: exp-1, exp-2, etc.)",
          },
          company: { type: "string" },
          title: { type: "string", description: "Job title" },
          location: { type: "string" },
          startDate: {
            type: "string",
            description: "Start date (e.g. Jan 2023)",
          },
          endDate: {
            type: "string",
            description: "End date or 'Present'",
          },
          bullets: {
            type: "array",
            items: { type: "string" },
            description: "Achievement/responsibility bullet points",
          },
        },
        required: [
          "id",
          "company",
          "title",
          "location",
          "startDate",
          "endDate",
          "bullets",
        ],
        additionalProperties: false,
      },
    },
    education: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "Unique identifier (use format: edu-1, edu-2, etc.)",
          },
          institution: { type: "string" },
          degree: { type: "string", description: "e.g. Bachelor of Science" },
          field: { type: "string", description: "e.g. Computer Science" },
          startDate: { type: "string" },
          endDate: { type: "string" },
          gpa: { type: "string", description: "GPA or empty string if not available" },
          notes: {
            type: "string",
            description: "Honors, relevant coursework, etc. or empty string if not available",
          },
        },
        required: [
          "id",
          "institution",
          "degree",
          "field",
          "startDate",
          "endDate",
          "gpa",
          "notes",
        ],
        additionalProperties: false,
      },
    },
    skills: {
      type: "array",
      description: "Skills organized into 3-6 categories (e.g. 'Programming Languages', 'Frameworks & Tools', 'Cloud & Infrastructure'). Group related skills together.",
      items: {
        type: "object",
        properties: {
          id: { type: "string", description: "Unique identifier (use format: skill-1, skill-2, etc.)" },
          category: { type: "string", description: "Category name, e.g. 'Programming Languages'" },
          items: { type: "array", items: { type: "string" }, description: "Individual skills in this category" },
        },
        required: ["id", "category", "items"],
        additionalProperties: false,
      },
    },
    projects: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description:
              "Unique identifier (use format: proj-1, proj-2, etc.)",
          },
          name: { type: "string" },
          description: { type: "string" },
          technologies: {
            type: "array",
            items: { type: "string" },
          },
          url: { type: "string", description: "Project URL or empty string if not available" },
        },
        required: ["id", "name", "description", "technologies", "url"],
        additionalProperties: false,
      },
    },
    hackathons: {
      type: "array",
      description: "Hackathons, competitions, awards, and achievements",
      items: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "Unique identifier (use format: hack-1, hack-2, etc.)",
          },
          title: { type: "string", description: "Title of the hackathon, competition, or achievement" },
          description: { type: "string", description: "Description of what was achieved or built" },
          date: { type: "string", description: "Date or date range (e.g. 'March 2024' or 'Jan 2024 - Feb 2024') or empty string if not available" },
          url: { type: "string", description: "URL to project/certificate/achievement or empty string if not available" },
        },
        required: ["id", "title", "description", "date", "url"],
        additionalProperties: false,
      },
    },
    hackathonsSectionTitle: {
      type: "string",
      description: "Custom title for the hackathons/achievements section. Default to 'Hackathons & Achievements' if not specified in CV.",
    },
    certifications: {
      type: "array",
      items: { type: "string" },
      description: "List of certifications",
    },
    languages: {
      type: "array",
      items: { type: "string" },
      description: "Spoken/written languages",
    },
  },
  required: [
    "contact",
    "summary",
    "experience",
    "education",
    "skills",
    "projects",
    "hackathons",
    "hackathonsSectionTitle",
    "certifications",
    "languages",
  ],
  additionalProperties: false,
};
