# CV Editor — Project Handoff Summary

## What is this?

A self-hosted web app where you upload a PDF CV, the AI parses it into structured data, you edit it through a form UI with live PDF preview, optionally tailor it to a specific job description, pick from 5 Typst CV templates, and download a polished PDF.

**Current status:** Steps 1–16 of 17 complete. The full flow is working end-to-end: upload → AI parse → edit → tailor to job → template selection → live preview → download PDF. Only Step 17 (end-to-end testing) remains.

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Framework | Next.js 15 (App Router, TypeScript) | Full-stack in one project |
| UI | shadcn/ui + Tailwind CSS v4 | Polished components, no runtime overhead |
| PDF Parsing | pdfjs-dist v3.11 (legacy CJS build) | Extracts text from uploaded PDFs server-side |
| AI | OpenAI SDK (`openai`) via swappable provider | Structured output for CV parsing & tailoring |
| PDF Generation | Typst (`@myriaddreamin/typst-ts-node-compiler`) | ~200ms compile, near-LaTeX quality |
| Drag-to-reorder | @dnd-kit/core + @dnd-kit/sortable | (Installed, not yet wired) |

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Main page (upload + edit phases)
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Tailwind + shadcn theme
│   └── api/
│       ├── parse-cv/route.ts       # POST: upload PDF → AI → structured CvData
│       ├── tailor-cv/route.ts      # POST: CvData + jobDescription → AI → tailored CvData
│       ├── generate-pdf/route.ts   # POST: CvData + templateId → PDF binary
│       ├── templates/route.ts      # GET: list available templates
│       └── docs/route.ts           # GET: OpenAPI spec (JSON)
├── components/
│   ├── upload-screen.tsx           # Drag-and-drop PDF upload with loading state
│   ├── editor/
│   │   ├── cv-editor.tsx           # Main editor composing all section forms
│   │   ├── contact-form.tsx        # Name, professional title, email, phone, location, links
│   │   ├── summary-form.tsx        # Professional summary textarea
│   │   ├── experience-form.tsx     # Jobs with editable bullet points
│   │   ├── education-form.tsx      # Institution, degree, dates, GPA
│   │   ├── skills-form.tsx         # Exports SkillGroupsForm (categorized) + TagListForm (flat)
│   │   ├── projects-form.tsx       # Projects with tech tag input
│   │   ├── hackathons-form.tsx     # Hackathons/achievements with editable section title
│   │   ├── template-picker.tsx     # 5 template cards + accent colour picker
│   │   ├── tailor-panel.tsx        # Paste job description → AI tailors CV
│   │   └── pdf-preview.tsx         # Live PDF preview (debounced, iframe-based)
│   └── ui/                         # shadcn/ui components (button, input, card, badge, etc.)
├── hooks/
│   └── use-cv-store.ts             # Central state management hook (useState-based)
├── lib/
│   ├── pdf-extract.ts              # pdfjs wrapper: Buffer → text
│   ├── typst-compile.ts            # Typst wrapper: CvData + template → PDF Buffer
│   ├── api-auth.ts                 # API key validation for external access
│   ├── openapi-spec.ts             # OpenAPI 3.1 spec object
│   ├── utils.ts                    # shadcn cn() utility
│   └── ai/
│       ├── types.ts                # AiProvider interface (parseCv, tailorCv)
│       ├── schema.ts               # CvData JSON schema (shared across providers)
│       ├── openai-provider.ts      # OpenAI implementation with structured output
│       └── index.ts                # Exports active provider (change 1 line to swap)
├── templates/
│   ├── registry.ts                 # Template metadata (id, name, colours, descriptions)
│   ├── fixture.json                # Sample CV data for testing
│   ├── modern.typ                  # Clean sans-serif, accent colour lines
│   ├── minimal.typ                 # Black & white, ATS-optimised, left-aligned
│   ├── sidebar.typ                 # Single-column with thick top border accent
│   ├── academic.typ                # Serif font, formal, education-first
│   └── professional.typ            # ATS-optimised (90+), blue headings, matches real-world CV
└── types/
    └── cv.ts                       # CvData, CvTemplate, Contact, Experience, SkillGroup, etc.
```

---

## Data Model (CvData)

The central data shape flows through the entire app — AI parsing, editor UI, Typst templates, and API endpoints all use the same structure:

```typescript
interface Contact {
  name: string;
  title?: string;       // Professional title/tagline (e.g. "Smart Contract Engineer")
  email: string;
  phone: string;
  location: string;
  linkedin?: string;
  github?: string;
  website?: string;
}

interface SkillGroup {
  id: string;
  category: string;     // e.g. "Programming Languages"
  items: string[];       // e.g. ["TypeScript", "Python", "Go"]
}

interface Achievement {
  id: string;
  title: string;          // e.g. "ETHGlobal Hackathon - 1st Place"
  description: string;
  date?: string;           // e.g. "March 2024"
  url?: string;            // Clickable link in PDF
}

interface CvData {
  contact: Contact;
  summary: string;
  experience: Experience[];        // Each has: id, company, title, location, startDate, endDate, bullets[]
  education: Education[];          // Each has: id, institution, degree, field, startDate, endDate, gpa?, notes?
  skills: SkillGroup[];            // Categorized skill groups (NOT flat string[])
  projects: Project[];             // Each has: id, name, description, technologies[], url?
  hackathons: Achievement[];       // Hackathons, competitions, awards
  hackathonsSectionTitle: string;  // Editable section heading (default: "Hackathons & Achievements")
  certifications: string[];
  languages: string[];
}
```

**Important notes:**
- Skills use categorized groups (`SkillGroup[]`), not a flat `string[]` array. This significantly improves ATS scoring.
- `hackathonsSectionTitle` is user-editable — they can rename it to "Awards", "Competitions", etc.
- All URLs (project, hackathon, LinkedIn, GitHub, website) are rendered as clickable `#link()` elements in the PDF.

---

## Templates

5 Typst templates available, all ATS-optimised:

| Template | Font | Description | Accent |
|---|---|---|---|
| `modern` | Liberation Sans | Clean header with accent colour lines | 5 colours |
| `minimal` | Liberation Sans | Black & white, uppercase tracked headings | None |
| `sidebar` | Liberation Sans | Thick top border, single-column (NOT two-column) | 5 colours |
| `academic` | Liberation Serif | Serif, formal, education before experience | 2 colours |
| `professional` | Liberation Sans | Blue section headings, `\|` separated contact, 90+ ATS | None |

### ATS Optimisation Notes

All templates follow these rules for high ATS parse rates:
- **Fonts:** Liberation Sans or Liberation Serif only (metrically identical to Arial/Times New Roman; these are the fonts installed on the system — Arial/Helvetica are NOT available)
- **Text colour:** All body text is black/near-black (`#222222`, `#333333`, `#555555`). ATS parsers skip non-black text
- **Layout:** Single-column only. No `grid()` or two-column layouts (ATS can't parse them)
- **Lines:** Decorative lines use `rgb("#333333")` or `rgb("#dddddd")`, not accent colours (except professional which uses blue headings — proven to score 90+ on ATS checkers)
- **Page breaks:** All entries wrapped in `block(breakable: false)` to prevent splitting across pages
- **PDF metadata:** `#set document(title, author)` set in all templates
- **Right-aligned dates:** Use `#h(1fr)` (ATS-safe) instead of `grid()` columns

### Typst Template Data Flow

Templates receive CV data as JSON via `sys.inputs`:
```typst
#let cv = json.decode(sys.inputs.at("data"))
// Access: cv.contact.name, cv.experience, cv.skills, etc.
```

Accent colour (if supported) comes as a separate input:
```typst
#let accent = rgb(sys.inputs.at("accent", default: "#2563eb"))
```

---

## API Endpoints

All endpoints are under `/api/`. Full OpenAPI 3.1 spec available at `GET /api/docs`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/parse-cv` | Upload PDF (multipart/form-data) → AI → structured CvData JSON |
| POST | `/api/tailor-cv` | Send `{ cvData, jobDescription }` → AI → tailored CvData JSON |
| POST | `/api/generate-pdf` | Send `{ cvData, templateId, accentColor? }` → PDF binary |
| GET | `/api/templates` | List all templates with metadata |
| GET | `/api/docs` | OpenAPI spec |

External API access requires `X-API-Key` header (set `API_KEY` in `.env`). Same-origin browser requests don't need it.

---

## UI Flow

1. **Upload phase** (`page.tsx` → `UploadScreen`): User drags/drops or selects a PDF
2. **Parsing**: PDF text extracted via pdfjs-dist, sent to OpenAI for structured parsing
3. **Edit phase** (`page.tsx` → editor layout):
   - **Left panel (480px):**
     - Template picker (5 templates + accent colour swatches)
     - Tailor panel (paste job description → AI rewrites summary & bullets)
     - Editor forms (contact, summary, experience, education, skills, projects, certifications, languages)
   - **Right panel:** Live PDF preview (debounced 500ms, iframe-based)
4. **Header actions:**
   - "Upload new CV" — reset to upload phase
   - "Revert to original" — appears after tailoring, restores pre-tailor snapshot
   - "Download PDF" — fetches PDF and triggers browser download

---

## How to swap AI providers

The AI layer is abstracted behind the `AiProvider` interface in `src/lib/ai/types.ts`:

```typescript
interface AiProvider {
  parseCv(rawText: string): Promise<CvData>;
  tailorCv(cvData: CvData, jobDescription: string): Promise<CvData>;
}
```

**To use a different model/provider:**

1. Create a new file like `src/lib/ai/anthropic-provider.ts`
2. Implement the `AiProvider` interface using that SDK
3. Change one line in `src/lib/ai/index.ts`:
   ```typescript
   import { AnthropicProvider } from "./anthropic-provider";
   export const ai = new AnthropicProvider();
   ```

The shared JSON schema in `schema.ts` works with any provider that supports structured output / function calling. The AI is instructed to:
- Group skills into 3–6 meaningful categories (not flat list)
- Extract professional title/tagline from under the name
- When tailoring: rewrite summary & bullets to match job description, reorder skill groups, but never change factual fields (names, dates, companies)

**Environment variable:** Set the appropriate API key in `.env`:
- OpenAI: `OPENAI_API_KEY=sk-...`
- Anthropic: `ANTHROPIC_API_KEY=sk-ant-...`

---

## How to run

```bash
cd cv-generation
npm install
cp .env.example .env   # Add your OPENAI_API_KEY
npm run dev             # http://localhost:3000
```

**System requirements:**
- Node.js 18+
- Liberation Sans and Liberation Serif fonts installed (pre-installed on most Linux distros; on macOS/Windows install the `liberation-fonts` package)

---

## What's been completed (Steps 1–16)

| Step | What | Status |
|---|---|---|
| 1 | Project scaffold (Next.js, shadcn, Tailwind) | Done |
| 2 | CvData types & interfaces | Done |
| 3 | PDF text extraction (pdfjs-dist) | Done |
| 4 | AI parsing (OpenAI structured output) | Done |
| 5 | Upload screen UI | Done |
| 6 | Parse CV API route | Done |
| 7 | Editor forms (all sections) | Done |
| 8 | Typst PDF compilation | Done |
| 9 | Generate PDF API route | Done |
| 10 | Template system (registry + 4 templates) | Done |
| 11 | Live PDF preview | Done |
| 12 | Template picker UI | Done |
| 13 | State management (use-cv-store) | Done |
| 14 | Job tailoring (AI + tailor panel UI) | Done |
| 15 | Revert-to-original button | Done |
| 16 | Download PDF button | Done |

### Post-step improvements already completed:
- **ATS optimisation across all templates** — fixed fonts (Liberation Sans/Serif), removed coloured text, single-column layouts only, proper PDF metadata
- **Page-break prevention** — all entries/sections wrapped in `block(breakable: false)`
- **Skills restructured** from flat `string[]` to categorized `SkillGroup[]` (schema, AI prompts, editor UI, all templates)
- **Professional title** field added to Contact (type, schema, AI parsing, editor, templates)
- **5th template ("Professional")** added — pixel-matched to a real CV scoring 90+ on ATS checkers. Blue section headings, `|` separated contact, flat skills with `•` separator
- **OpenAPI spec** and API docs endpoint added
- **API key authentication** for external access

---

## What's left to build

| Step | What | Details |
|---|---|---|
| **17** | End-to-end test | Upload a real CV → tailor → edit → download. Verify all 5 templates render correctly. Test ATS scores. |

### Nice-to-have improvements (not required):
- Drag-to-reorder for experience/education/skills entries (@dnd-kit already installed)
- Template thumbnail previews (currently placeholder paths)
- Dark mode support
- Export to DOCX
- Multiple CV profiles/saves (currently single session only, no persistence)

---

## Key design decisions

- **pdfjs-dist v3** (not v5) — v5 has `structuredClone` issues in Node.js server environments
- **Typst over LaTeX** — ~200ms compile vs 2–5s, no system-level TeX installation needed, ships as a single npm package
- **`json.decode()` in Typst** — CV data passed as JSON string via `sys.inputs`, not string interpolation (no escaping issues)
- **Debounced preview (500ms)** — prevents excessive API calls while typing; aborts in-flight requests on new changes
- **No external state library** — simple `useState` hook is sufficient; the app has one screen with one data shape
- **Liberation fonts** — metrically identical to Arial/Times New Roman but actually available on Linux; Typst silently falls back to unknown defaults if fonts aren't found, which kills ATS parsing
- **Single-column templates only** — ATS parsers cannot reliably parse two-column grid layouts; the sidebar template was converted from two-column to single-column for this reason
- **Categorized skills** — ATS parsers score categorized skill groups significantly higher than flat comma/pipe-separated lists
- **`#h(1fr)` for date alignment** — ATS-safe alternative to `grid()` columns for right-aligning dates

---

## Known issues / gotchas

1. **Font availability matters** — if Liberation Sans/Serif are not installed, Typst silently falls back and ATS parse rates drop to 75–80%. Always verify fonts are available.
2. **Typst `#if` inside `#text[...]`** can cause paragraph splits (text renders on separate lines). Fix: use `let` bindings in code blocks first, then render in a single `text()` call.
3. **Template accent colours** — `modern`, `sidebar`, and `academic` support accent colours. `minimal` and `professional` don't (hardcoded black/blue). The accent colour picker only shows for templates with `accentColors.length > 0`.
4. **AI structured output** requires `strict: true` in OpenAI's response format. The schema must use `additionalProperties: false` on all object types.

---

## Similar existing tools

| Tool | Open Source | AI Parsing | AI Tailoring | PDF Engine |
|---|---|---|---|---|
| **Reactive Resume** (rxresu.me) | Yes | No | No | HTML/CSS → PDF |
| **FlowCV** | No | No | No | Proprietary |
| **Teal** | No | No | Yes | Proprietary |
| **Resumake** | Yes | No | No | LaTeX |
| **This project** | Yes | Yes | Yes | Typst |
