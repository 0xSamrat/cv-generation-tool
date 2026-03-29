# CV Tool

An AI-powered CV editing and job application platform. Upload your CV, tailor it to specific job descriptions, generate ATS-optimized PDFs, and auto-apply to jobs with the browser extension.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![MongoDB](https://img.shields.io/badge/MongoDB-9-green?logo=mongodb)
![Typst](https://img.shields.io/badge/PDF-Typst-orange)
![Chrome Extension](https://img.shields.io/badge/Chrome-MV3-yellow?logo=googlechrome)

## Features

- **PDF Parsing** — Upload any PDF CV and extract structured data using AI
- **AI Tailoring** — Paste a job description and get your CV rewritten to match the role
- **5 ATS-Optimized Templates** — Modern, Minimal, Sidebar, Academic, Professional (90+ ATS scores)
- **Live Preview** — Real-time PDF preview as you edit
- **Browser Extension** — Detect job postings, auto-fill applications, track submissions
- **MCP Server** — Let AI assistants (Claude, ChatGPT) search and import jobs to your queue

## Architecture

```
cv-generation/
├── src/                    # Next.js web app (API + UI)
├── extension/              # Chrome MV3 extension
└── mcp-server/             # Model Context Protocol server
```

| Component | Technology | Purpose |
|-----------|------------|---------|
| Web App | Next.js 16, React 19, TypeScript | CV editor, dashboard, API |
| Database | MongoDB + Mongoose | Users, CVs, applications |
| Auth | Firebase Auth (Google OAuth) | User authentication |
| PDF Parse | pdfjs-dist | Extract text from uploaded PDFs |
| AI | OpenAI API | Parse CVs, tailor content |
| PDF Gen | Typst | Compile CVs to PDF (~200ms) |
| Storage | Cloudflare R2 | Store generated PDFs |
| Extension | Chrome MV3, IndexedDB | Job detection, form filling |
| MCP | Express + MCP SDK | AI assistant integration |

## Quick Start

### Prerequisites

- Node.js 20+
- MongoDB (local or Atlas)
- Firebase project (for auth)
- OpenAI API key
- Cloudflare R2 bucket (for PDF storage)

### 1. Clone and Install

```bash
git clone https://github.com/your-org/cv-tool.git
cd cv-tool

# Install web app dependencies
npm install

# Install extension dependencies
cd extension && npm install && cd ..

# Install MCP server dependencies
cd mcp-server && npm install && cd ..
```

### 2. Configure Environment

Create `.env` in the root directory:

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/cv-tool

# Firebase (server-side)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Firebase (client-side)
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123

# OpenAI
OPENAI_API_KEY=sk-...

# Cloudflare R2
R2_ENDPOINT=https://your-account.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=your-access-key
R2_SECRET_ACCESS_KEY=your-secret-key
R2_BUCKET_NAME=cv-tool-pdfs

# Optional: API key for external access (extension, MCP)
CV_API_KEY=your-secure-api-key
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Reference

Full OpenAPI 3.1 spec available at `GET /api/docs`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/parse-cv` | Upload PDF → AI → structured JSON |
| `POST` | `/api/tailor-cv` | CV + job description → tailored CV |
| `POST` | `/api/generate-pdf` | CV + template → PDF binary |
| `POST` | `/api/tailor-and-generate` | CV + job → tailored PDF (combined) |
| `GET` | `/api/templates` | List available templates |
| `GET` | `/api/cvs` | List user's saved CVs |
| `POST` | `/api/cvs` | Upload and parse new CV |
| `GET` | `/api/applications` | List job applications |
| `POST` | `/api/jobs` | Create/import jobs |

### Authentication

- **Web app**: Firebase session cookie (`__session`)
- **API clients**: `Authorization: Bearer <firebase-id-token>`
- **Legacy**: `X-API-Key` header (for backward compatibility)

### Example: Tailor and Generate PDF

```bash
curl -X POST http://localhost:3000/api/tailor-and-generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "cvData": { ... },
    "jobDescription": "We are looking for a Senior React Developer...",
    "templateId": "professional"
  }' \
  --output tailored-cv.pdf
```

## Templates

| Template | Style | ATS Score | Accent Colors |
|----------|-------|-----------|---------------|
| **Modern** | Clean sans-serif, accent lines | 85+ | 5 options |
| **Minimal** | Black & white, compact | 95+ | None |
| **Sidebar** | Thick top border accent | 80+ | 5 options |
| **Academic** | Serif, formal | 90+ | 2 options |
| **Professional** | Traditional, centered headings | 90+ | None |

All templates use Liberation Sans/Serif fonts (metrically identical to Arial/Times) and follow ATS best practices:
- Single-column layouts only
- Black text for body content
- No tables or multi-column grids
- PDF metadata embedded

## Browser Extension

The Chrome extension detects job postings, extracts descriptions, and auto-fills applications.

### Build Extension

```bash
cd extension
npm run build        # Production build
npm run dev          # Development (watch mode)
```

Load the `extension/dist` folder as an unpacked extension in Chrome.

### Extension Features

- **Job Detection** — Recognizes job pages on LinkedIn, Greenhouse, Lever, etc.
- **One-Click Tailor** — Generate a tailored CV without leaving the job page
- **Auto-Fill** — Fill application forms with your profile data
- **Application Tracking** — Track submitted applications
- **MCP Integration** — Sync jobs from AI assistants

## MCP Server

The MCP (Model Context Protocol) server lets AI assistants like Claude search for jobs and push them to your queue.

### Run MCP Server

```bash
cd mcp-server
npm run build
npm start
```

The server runs on port 3001 by default.

### MCP Tools

| Tool | Description |
|------|-------------|
| `search_jobs` | Search for job listings (guides AI to find jobs) |
| `import_jobs` | Push jobs to user's web dashboard |
| `apply_to_job` | Trigger application workflow |
| `get_applications` | Retrieve application history |

### Configure in Claude Desktop

Add to `~/.config/claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "cv-tool": {
      "command": "node",
      "args": ["/path/to/cv-tool/mcp-server/dist/index.js"],
      "env": {
        "CV_TOOL_API_URL": "http://localhost:3000",
        "CV_TOOL_API_KEY": "your-api-key"
      }
    }
  }
}
```

## Data Model

```typescript
interface CvData {
  contact: {
    name: string;
    title?: string;
    email: string;
    phone: string;
    location: string;
    linkedin?: string;
    github?: string;
    website?: string;
  };
  summary: string;
  experience: Array<{
    id: string;
    company: string;
    title: string;
    location: string;
    startDate: string;
    endDate: string;
    bullets: string[];
  }>;
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate: string;
    gpa?: string;
  }>;
  skills: Array<{
    id: string;
    category: string;
    items: string[];
  }>;
  projects: Array<{
    id: string;
    name: string;
    description: string;
    technologies: string[];
    url?: string;
  }>;
  hackathons: Array<{
    id: string;
    title: string;
    description: string;
    date?: string;
    url?: string;
  }>;
  certifications: string[];
  languages: string[];
}
```

## Project Structure

```
src/
├── app/
│   ├── page.tsx                 # Landing page
│   ├── login/                   # Google OAuth login
│   ├── dashboard/               # CV management
│   ├── editor/[cvId]/           # CV editor with live preview
│   ├── jobs/                    # Job queue
│   ├── applications/            # Application history
│   └── api/                     # REST API endpoints
├── components/
│   ├── editor/                  # CV form components
│   └── ui/                      # shadcn/ui components
├── hooks/
│   ├── use-auth.ts              # Firebase auth hook
│   └── use-cv-store.ts          # CV state management
├── lib/
│   ├── ai/                      # AI provider abstraction
│   ├── db.ts                    # MongoDB connection
│   ├── firebase-*.ts            # Firebase client/admin
│   ├── pdf-extract.ts           # PDF text extraction
│   ├── typst-compile.ts         # Typst PDF compilation
│   └── r2.ts                    # Cloudflare R2 storage
├── models/                      # Mongoose schemas
├── templates/                   # Typst CV templates
└── types/                       # TypeScript interfaces

extension/
├── src/
│   ├── background/              # Service worker
│   ├── content-scripts/         # Job detection, form filling
│   ├── db/                      # IndexedDB stores
│   ├── engine/                  # Application orchestrator
│   └── sidepanel/               # Extension UI
└── manifest.json

mcp-server/
└── src/
    └── index.ts                 # MCP server with tools
```

## Deployment

### Web App (Vercel)

```bash
vercel deploy --prod
```

Required environment variables in Vercel dashboard:
- All variables from `.env`
- Set `MONGODB_URI` to your Atlas connection string

### Extension (Chrome Web Store)

1. Run `cd extension && npm run build`
2. Zip the `dist` folder
3. Upload to [Chrome Developer Dashboard](https://chrome.google.com/webstore/devconsole)

## Development

### Scripts

```bash
# Web app
npm run dev          # Start dev server
npm run build        # Production build
npm run lint         # ESLint

# Extension
cd extension
npm run dev          # Watch mode
npm run build        # Production build

# MCP server
cd mcp-server
npm run build        # Compile TypeScript
npm start            # Run server
```

### Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript 5
- **UI**: React 19, Tailwind CSS 4, shadcn/ui
- **Database**: MongoDB 9 + Mongoose
- **Auth**: Firebase Auth
- **AI**: OpenAI API (GPT-4)
- **PDF**: Typst compiler, pdfjs-dist
- **Storage**: Cloudflare R2 (S3-compatible)
- **Extension**: Chrome MV3, Webpack
- **MCP**: Express, @modelcontextprotocol/sdk

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License. See [LICENSE](LICENSE) for details.

---

Built with ❤️ for job seekers everywhere.
