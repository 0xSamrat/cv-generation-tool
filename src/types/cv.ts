export interface Contact {
  name: string;
  title?: string;
  email: string;
  phone: string;
  location: string;
  linkedin?: string;
  github?: string;
  website?: string;
}

export interface Experience {
  id: string;
  company: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  gpa?: string;
  notes?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  url?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  date?: string;
  url?: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface CvData {
  contact: Contact;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: SkillGroup[];
  projects: Project[];
  hackathons: Achievement[];
  hackathonsSectionTitle: string;
  certifications: string[];
  languages: string[];
}

export interface CvTemplate {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  accentColors: string[];
}
