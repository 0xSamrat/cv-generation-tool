# CV Editor — Project Handoff Summary

## What is this?

A self-hosted web app where you upload a PDF CV, the AI parses it into structured data, you edit it through a form UI with live PDF preview, optionally tailor it to a specific job description, pick from multiple templates, and download a polished PDF.

**Current status:** Steps 1–13 of 17 complete. Core upload → parse → edit → preview flow is fully working. Remaining: job tailoring (Step 14), revert button (15), download button (16), and end-to-end testing (17).

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Framework | Next.js 16 (App Router, TypeScript) | Full-stack in one project |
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
│       └── generate-pdf/route.ts   # POST: CvData + template → PDF binary
├── components/
│   ├── upload-screen.tsx           # Drag-and-drop PDF upload with loading state
│   ├── editor/
│   │   ├── cv-editor.tsx           # Main editor composing all section forms
│   │   ├── contact-form.tsx        # Name, email, phone, location, links
│   │   ├── summary-form.tsx        # Professional summary textarea
│   │   ├── experience-form.tsx     # Jobs with editable bullet points
│   │   ├── education-form.tsx      # Institution, degree, dates, GPA
│   │   ├── skills-form.tsx         # Tag-style input (reused for skills/certs/languages)
│   │   ├── projects-form.tsx       # Projects with tech tag input
│   │   ├── template-picker.tsx     # 4 template cards + accent colour picker
│   │   └── pdf-preview.tsx         # Live PDF preview (debounced, iframe-based)
│   └── ui/                         # shadcn/ui components (button, input, card, etc.)
├── hooks/
│   └── use-cv-store.ts             # Central state management hook
├── lib/
│   ├── pdf-extract.ts              # pdfjs wrapper: Buffer → text
│   ├── typst-compile.ts            # Typst wrapper: CvData + template → PDF Buffer
│   ├── utils.ts                    # shadcn cn() utility
│   └── ai/
│       ├── types.ts                # AiProvider interface (parseCv, tailorCv)
│       ├── schema.ts               # CvData JSON schema (shared across providers)
│       ├── openai-provider.ts      # OpenAI implementation
│       └── index.ts                # Exports active provider (change 1 line to swap)
├── templates/
│   ├── registry.ts                 # Template metadata (id, name, colours)
│   ├── fixture.json                # Sample CV data for testing
│   ├── modern.typ                  # Clean sans-serif, accent colour header
│   ├── minimal.typ                 # Black & white, ATS-optimised
│   ├── sidebar.typ                 # Two-column with coloured sidebar
│   └── academic.typ                # Serif, formal, education-first
└── types/
    └── cv.ts                       # CvData, CvTemplate, Contact, Experience, etc.
```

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

1. Create a new file like `src/lib/ai/anthropic-provider.ts` (or gemini, mistral, etc.)
2. Implement the `AiProvider` interface using that SDK
3. Change one line in `src/lib/ai/index.ts`:
   ```typescript
   // Before
   import { OpenAiProvider } from "./openai-provider";
   export const ai = new OpenAiProvider();

   // After
   import { AnthropicProvider } from "./anthropic-provider";
   export const ai = new AnthropicProvider();
   ```

The shared JSON schema in `schema.ts` works with any provider that supports structured output / function calling.

**Environment variable:** Set the appropriate API key in `.env`:
- OpenAI: `OPENAI_API_KEY=sk-...`
- Anthropic: `ANTHROPIC_API_KEY=sk-ant-...`
- etc.

---

## How to run

```bash
cd cv-generation
npm install
cp .env.example .env   # Add your API key
npm run dev             # http://localhost:3000
```

---

## What's left to build (Steps 14–17)

| Step | What | Details |
|---|---|---|
| **14** | Job tailoring | New `/api/tailor-cv` route + textarea panel in the editor UI. AI rewrites summary & bullets to match a pasted job description. |
| **15** | Revert button | One-click revert to pre-tailored CV (snapshot already stored in `use-cv-store.ts`) |
| **16** | Download button | Fetches PDF from `/api/generate-pdf` and triggers browser download as `cv.pdf` |
| **17** | End-to-end test | Upload a real CV → tailor → edit → download. Verify all templates. |

---

## Key design decisions

- **pdfjs-dist v3** (not v5) — v5 has `structuredClone` issues in Node.js server environments
- **Typst over LaTeX** — ~200ms compile vs 2-5s, no system-level TeX installation needed, ships as a single npm package
- **`json.decode()` in Typst** — CV data passed as JSON string via `sys.inputs`, not string interpolation (no escaping issues)
- **Debounced preview (500ms)** — prevents excessive API calls while typing; aborts in-flight requests on new changes
- **No external state library** — simple `useState` hook is sufficient; the app has one screen with one data shape

---

## Similar existing tools

| Tool | Open Source | AI Parsing | AI Tailoring | PDF Engine |
|---|---|---|---|---|
| **Reactive Resume** (rxresu.me) | Yes | No | No | HTML/CSS → PDF |
| **FlowCV** | No | No | No | Proprietary |
| **Teal** | No | No | Yes | Proprietary |
| **Resumake** | Yes | No | No | LaTeX |
| **This project** | Yes | Yes | Yes (WIP) | Typst |
