"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Contact } from "@/types/cv";

interface ContactFormProps {
  contact: Contact;
  onChange: (contact: Contact) => void;
}

export function ContactForm({ contact, onChange }: ContactFormProps) {
  const update = (field: keyof Contact, value: string) => {
    onChange({ ...contact, [field]: value });
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Contact
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Label htmlFor="name">Full Name</Label>
          <Input
            id="name"
            value={contact.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder="Jane Doe"
          />
        </div>
        <div className="col-span-2">
          <Label htmlFor="title">Professional Title</Label>
          <Input
            id="title"
            value={contact.title || ""}
            onChange={(e) => update("title", e.target.value)}
            placeholder="Senior Software Engineer | Full-Stack Developer"
          />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={contact.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="jane@example.com"
          />
        </div>
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            value={contact.phone}
            onChange={(e) => update("phone", e.target.value)}
            placeholder="+1 555-0123"
          />
        </div>
        <div>
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            value={contact.location}
            onChange={(e) => update("location", e.target.value)}
            placeholder="San Francisco, CA"
          />
        </div>
        <div>
          <Label htmlFor="linkedin">LinkedIn</Label>
          <Input
            id="linkedin"
            value={contact.linkedin || ""}
            onChange={(e) => update("linkedin", e.target.value)}
            placeholder="linkedin.com/in/janedoe"
          />
        </div>
        <div>
          <Label htmlFor="github">GitHub</Label>
          <Input
            id="github"
            value={contact.github || ""}
            onChange={(e) => update("github", e.target.value)}
            placeholder="github.com/janedoe"
          />
        </div>
        <div>
          <Label htmlFor="website">Website</Label>
          <Input
            id="website"
            value={contact.website || ""}
            onChange={(e) => update("website", e.target.value)}
            placeholder="janedoe.dev"
          />
        </div>
      </div>
    </div>
  );
}
