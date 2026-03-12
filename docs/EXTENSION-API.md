# Browser Extension API Guide

Your CV backend exposes a simple REST API. The extension needs **2 steps**:

1. **One-time setup**: Upload user's CV PDF → get structured `CvData` JSON → store it
2. **Per-application**: Send stored `CvData` + job description → get tailored PDF back

---

## Authentication

All requests need the `X-API-Key` header:

```
X-API-Key: your-api-key-here
```

Set `CV_API_KEY` in the backend's `.env` file.

---

## API Base URL

```
https://your-server.com/api
```

---

## Step 1: Parse CV (one-time)

Upload the user's PDF CV to extract structured data. Store the returned JSON in extension storage — you only need to do this once.

```
POST /api/parse-cv
Content-Type: multipart/form-data

Body: file = <PDF file>
Response: CvData JSON
```

**Example (JS):**
```js
const formData = new FormData();
formData.append("file", pdfFile);

const res = await fetch(`${API_BASE}/parse-cv`, {
  method: "POST",
  headers: { "X-API-Key": apiKey },
  body: formData,
});

const cvData = await res.json();
// Store cvData in chrome.storage.local
await chrome.storage.local.set({ cvData });
```

---

## Step 2: Tailor + Generate PDF (per job application)

**This is the main endpoint your extension will use.** One call does everything — tailors the CV to the job description AND returns a ready-to-download PDF.

```
POST /api/tailor-and-generate
Content-Type: application/json

Body: {
  "cvData": <stored CvData>,
  "jobDescription": "paste the full JD text here",
  "templateId": "professional",
  "accentColor": "#2563eb"  // optional
}

Response: application/pdf (binary)
```

**Example (JS):**
```js
const { cvData } = await chrome.storage.local.get("cvData");

const res = await fetch(`${API_BASE}/tailor-and-generate`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": apiKey,
  },
  body: JSON.stringify({
    cvData,
    jobDescription: extractedJobDescription,
    templateId: "professional",
  }),
});

const blob = await res.blob();
const url = URL.createObjectURL(blob);

// Trigger download
chrome.downloads.download({
  url,
  filename: "Tailored_CV.pdf",
});
```

---

## Available Templates

| ID | Description |
|---|---|
| `modern` | Clean sans-serif, uppercase headings |
| `minimal` | Black & white, compact |
| `sidebar` | Thick top border accent |
| `academic` | Serif font, education-first |
| `professional` | Blue headings, 90+ ATS score |

Get the list programmatically:
```
GET /api/templates
Response: [{ id, name, description, accentColors }, ...]
```

---

## Typical Extension Flow

```
┌─────────────────────────────────────────┐
│  Extension Popup / Options Page         │
│                                         │
│  1. User uploads PDF CV (once)          │
│     → POST /api/parse-cv               │
│     → Store CvData in extension storage │
│                                         │
│  2. User picks template + settings      │
│     → Store preferences                 │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  Content Script (on job listing pages)  │
│                                         │
│  1. Extract job description from page   │
│  2. User clicks "Generate Tailored CV"  │
│     → POST /api/tailor-and-generate     │
│       { cvData, jobDescription,         │
│         templateId }                    │
│     → Download returned PDF             │
└─────────────────────────────────────────┘
```

---

## Error Handling

All errors return JSON: `{ "error": "message" }`

| Status | Meaning |
|---|---|
| 400 | Missing/invalid fields |
| 401 | Bad or missing API key |
| 500 | Server error (AI or PDF generation failed) |

---

## CvData Shape (for reference)

The extension stores this JSON and sends it back with each request:

```json
{
  "contact": {
    "name": "Jane Doe",
    "title": "Senior Software Engineer",
    "email": "jane@example.com",
    "phone": "+1 555-0123",
    "location": "San Francisco, CA",
    "linkedin": "https://linkedin.com/in/janedoe",
    "github": "https://github.com/janedoe",
    "website": ""
  },
  "summary": "Full-stack engineer with 5+ years...",
  "experience": [
    {
      "id": "exp-1",
      "company": "Acme Corp",
      "title": "Senior Software Engineer",
      "location": "San Francisco, CA",
      "startDate": "Mar 2022",
      "endDate": "Present",
      "bullets": ["Led migration...", "Mentored 3 engineers..."]
    }
  ],
  "education": [
    {
      "id": "edu-1",
      "institution": "UC Berkeley",
      "degree": "Bachelor of Science",
      "field": "Computer Science",
      "startDate": "Aug 2015",
      "endDate": "May 2019",
      "gpa": "3.8",
      "notes": ""
    }
  ],
  "skills": [
    { "id": "skill-1", "category": "Languages", "items": ["TypeScript", "Python"] },
    { "id": "skill-2", "category": "Frameworks", "items": ["React", "Node.js"] }
  ],
  "projects": [
    {
      "id": "proj-1",
      "name": "DevTools CLI",
      "description": "Open-source CLI tool...",
      "technologies": ["TypeScript", "Node.js"],
      "url": "https://github.com/janedoe/devtools"
    }
  ],
  "hackathons": [
    {
      "id": "hack-1",
      "title": "ETHGlobal - 1st Place",
      "description": "Built a decentralized identity system...",
      "date": "March 2024",
      "url": "https://devpost.com/project"
    }
  ],
  "hackathonsSectionTitle": "Hackathons & Achievements",
  "certifications": ["AWS Solutions Architect"],
  "languages": ["English (Native)", "Spanish"]
}
```

The full OpenAPI spec is available at `GET /api/docs`.
