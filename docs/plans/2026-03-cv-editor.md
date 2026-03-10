# CV Editing Tool — Implementation Plan

## Context
Build a web app where a user uploads their existing CV as a PDF, edits it through a structured UI, optionally tailors it to a specific job description using AI, picks from multiple visual templates, and downloads the result as a professional PDF.

The core insight: most people have one master CV but need a targeted version for each application. This tool makes that fast — upload once, tailor per job, download in seconds.

---

## Tech Stack

| Concern | Choice | Reason |
|---|---|---|
| Framework | **Next.js 15** | Full-stack in one project — API + UI together |
| PDF Parsing | **pdfjs-dist** | Extracts text from uploaded PDFs server-side |
| AI (parsing + tailoring) | **OpenAI API** (`openai`) — swappable via provider abstraction | Structures raw CV text into typed data; rewrites content to match job descriptions |
| PDF Generation | **Typst** (`@myriaddreamin/typst-ts-node-compiler`) | ~200ms compile, near-LaTeX quality, no system dependencies |
| UI | **shadcn/ui + Tailwind CSS** | Polished components, no runtime overhead |
| Drag-to-reorder | **@dnd-kit/sortable** | Reorder bullet points and sections |

---

## Data Model

```typescript
// Core CV structure
interface CvData {
  contact: {
    name, email, phone, location,
    linkedin?, github?, website?
  }
  summary: string
  experience: Array<{
    id, company, title, location,
    startDate, endDate,
    bullets: string[]
  }>
  education: Array<{
    id, institution, degree, field,
    startDate, endDate, gpa?, notes?
  }>
  skills: string[]
  projects: Array<{
    id, name, description,
    technologies: string[], url?
  }>
  certifications: string[]
  languages: string[]
}

// Template descriptor
interface CvTemplate {
  id: string
  name: string
  description: string
  thumbnail: string        // static preview image
  accentColors: string[]   // supported colour options
}
```

---

## User Flow

```
Upload PDF
    ↓
AI parses CV → structured data
    ↓
Pick a template (can change anytime)
    ↓
┌─────────────────────────────┐
│  [Optional] Paste job desc  │
│  → AI tailors CV content    │
└─────────────────────────────┘
    ↓
Edit in form editor  ←→  Live PDF preview
    ↓
Download PDF
```

**Step by step:**

1. **Upload** — Drag-and-drop or click to upload a PDF CV (≤10 MB)
2. **Parse** — Server extracts text with pdfjs, sends to AI → returns structured `CvData`
3. **Pick template** — Choose from 4 templates shown as thumbnail cards. Can switch at any time.
4. **Tailor** *(optional)* — Paste a job description and click "Tailor CV". AI rewrites the summary, rewords bullet points, and reorders skills to match the role — without fabricating any experience. User reviews all changes in the editor before downloading.
5. **Edit** — Two-column layout: form editor on the left, live PDF preview on the right (auto-refreshes ~500ms after changes)
6. **Download** — Click Download → server compiles with Typst → browser saves `cv.pdf`

---

## API Endpoints

### `POST /api/parse-cv`
Accepts an uploaded PDF. Extracts raw text with pdfjs, then sends it to the AI provider with the full `CvData` JSON schema — guarantees well-formed output. Returns the structured CV data.

### `POST /api/tailor-cv`
Accepts the current `CvData` and a `jobDescription` string. Sends both to the AI provider with a tailoring prompt. The AI:
- Rewrites the **summary** to target the specific role
- Rewords **experience bullet points** to surface relevant achievements and use JD keywords
- Reorders **skills** to put the most relevant ones first
- **Does not** invent experience, fabricate dates, or change factual fields (company, title, dates)

Returns a new `CvData` object. The user sees the tailored content in the editor and can continue to make manual changes.

### `POST /api/generate-pdf`
Accepts `CvData`, a `templateId`, and an optional `accentColor`. Compiles the Typst template with the CV data injected as JSON, returns a PDF binary. Used for both live preview and final download.

---

## Templates (4 options)

Bundled as local Typst source files — no network fetch at compile time. Each reads CV data from the compiler's input system.

| Name | Style | Layout |
|---|---|---|
| **Modern** | Clean header with accent colour, sans-serif | Single column |
| **Minimal** | Black & white, compact, ATS-optimised | Single column |
| **Sidebar** | Coloured left panel for contact/skills | Two column |
| **Academic** | Serif, formal, suitable for research roles | Single column |

Each template reads injected CV data with:
```typst
#let cv = json(sys.inputs.at("data"))
```

Template thumbnails are static PNG previews generated once during development and committed to the repo.

---

## Key Implementation Notes

**Typst data injection** — CV data is passed as a JSON string via the compiler's `sys.inputs` mechanism. No string interpolation, no escaping concerns.

**Structured output** — Both parse and tailor endpoints use the AI provider's structured output / JSON schema mode with the `CvData` schema. This guarantees valid, schema-conforming JSON every time. The AI provider is swappable via a simple interface — change one line in `src/lib/ai/index.ts` to switch between OpenAI, Anthropic, Gemini, etc.

**Tailoring prompt constraints** — The system prompt for tailoring must explicitly say: *"Rewrite only the summary and bullet points. Do not change names, titles, companies, dates, or any factual field. Do not invent skills or experience that are not already present."* This keeps the output honest and trustworthy.

**Live preview** — The preview panel sends the current CV data to `/api/generate-pdf` debounced at 500ms. The returned PDF blob is displayed in an iframe via a blob URL. Template switches trigger an immediate re-compile (no debounce).

**pdfjs in Node** — Must use the legacy build with the worker disabled. Requires `transpilePackages: ["pdfjs-dist"]` in Next.js config.

---

## Fallbacks & Edge Cases

- **Scanned/image PDFs** — pdfjs returns empty text. Show: *"This looks like a scanned PDF. Please paste your CV text manually."* with a textarea fallback.
- **Tailoring preserves originals** — Store a copy of the pre-tailored `CvData` so the user can revert with one click if they don't like the result.
- **Typst compile error** — Surface as a toast notification; keep the last successful preview visible.
- **File size** — Validate client-side before upload (reject >10 MB).
- **Accent colour picker** — Only shown for templates that declare supported colours in their registry entry.

---

## Dependencies

```json
{
  "dependencies": {
    "next": "^15",
    "react": "^19",
    "react-dom": "^19",
    "openai": "^4",
    "pdfjs-dist": "^3.11",
    "@myriaddreamin/typst-ts-node-compiler": "latest",
    "@dnd-kit/core": "^6.3",
    "@dnd-kit/sortable": "^8"
  }
}
```

shadcn/ui components added via CLI (no runtime dependency).

---

## Build Order

1. Scaffold Next.js project, install dependencies, init shadcn/ui
2. Define the `CvData` and `CvTemplate` TypeScript interfaces
3. Build PDF text extraction (pdfjs wrapper)
4. Build AI provider abstraction + OpenAI implementation — test with a real CV text sample
5. Build `/api/parse-cv` route wiring steps 3 + 4
6. Write all 4 Typst template files with hardcoded fixture data; verify PDF output locally
7. Build Typst compiler wrapper
8. Build `/api/generate-pdf` route — test with curl
9. Build CV state management hook (holds `CvData`, selected template, accent colour, and a pre-tailor snapshot for revert)
10. Build editor form components (contact, summary, experience, education, skills, projects)
11. Build template picker UI with thumbnail cards
12. Build live preview panel (debounced, iframe-based)
13. Wire the full upload → parse → edit flow
14. Build job description panel + `/api/tailor-cv` route
15. Add revert-to-original button after tailoring
16. Add download button
17. End-to-end test: upload → tailor → edit → download

---

## Verification

- Upload a standard PDF CV → all sections appear correctly in the editor
- Switch between all 4 templates → preview updates with a distinct layout each time
- Paste a job description and tailor → summary and bullets change, factual fields unchanged
- Revert after tailoring → original content restored exactly
- Edit a field manually → preview refreshes within ~500ms
- Click Download → PDF has selectable text, matches the preview
- Upload a scanned PDF → friendly fallback message shown
