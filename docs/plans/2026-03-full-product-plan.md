# Full Product: Auth + Database + Browser Extension

## Context

The CV editing tool is a working MVP (Steps 1–16 complete) but has no persistence (data lost on refresh), no user auth, and no database. The user wants to evolve it into a full product:

1. **Google OAuth** — users sign up with Gmail before accessing web app or extension
2. **MongoDB** — shared database for user profiles, CV data, application tracking
3. **Web app as product** — current editor behind auth at a dedicated URL
4. **Browser extension** — Chrome MV3 extension that detects job pages, extracts JDs, generates tailored CVs, autofills forms, tracks applications
5. **Progressive field learning** — AI resolves unknown form fields, stores answers for reuse

**Architecture decision:** Keep everything in the existing Next.js app. No separate Express server — it adds deployment complexity and CORS issues for zero benefit. The extension calls the same `/api/*` endpoints.

```
cv-generation/          ← Next.js app (web product + API backend)
extension/              ← Chrome MV3 extension (separate Vite project, same repo)
```

---

## Phase 1: MongoDB + Auth (foundation, no breaking changes)

### Step 1.1 — MongoDB connection

**Install:** `mongoose`

**Create** `src/lib/db.ts` — cached Mongoose connection singleton using `global._mongoose` pattern (survives Next.js hot reload).

**Env var:** `MONGODB_URI=mongodb://localhost:27017/cv-editor`

### Step 1.2 — Mongoose models

All in `src/models/`:

**User** (`src/models/user.ts`):
```typescript
{
  email: string,                // from Google OAuth
  name: string,
  image: string,                // Google avatar
  googleId: string,
  // Onboarding profile
  targetRole: string,           // "Senior Frontend Engineer"
  workAuthorization: string,    // "US Citizen" | "Green Card" | "H1B" | ...
  yearsOfExperience: number,
  salaryExpectation: string,
  // Base CV
  baseCvData: CvData,           // embedded document (reuses existing interface)
  preferredTemplateId: string,  // default "professional"
  preferredAccentColor: string,
  // Progressive field learning
  knownFields: Map<string, string>,  // "diversity_veteran" → "No"
  onboardingComplete: boolean,
  createdAt, updatedAt
}
```

**Application** (`src/models/application.ts`):
```typescript
{
  userId: ObjectId (ref User),
  jobTitle: string,
  company: string,
  jobUrl: string,
  jobDescription: string,
  status: "generated" | "submitted" | "failed" | "withdrawn",
  tailoredCvData: CvData,       // embedded snapshot
  resumePdfUrl: string,         // S3/GridFS key for stored PDF
  errorLog: string[],
  appliedAt: Date,
  createdAt, updatedAt
}
```

**JobBoardConfig** (`src/models/job-board-config.ts`):
```typescript
{
  name: string,                  // "LinkedIn", "Greenhouse"
  urlPatterns: string[],         // regex: ["linkedin\\.com/jobs/view"]
  selectors: {
    jobDescription: string,      // CSS selector for JD text
    jobTitle: string,
    company: string,
    applyButton: string,
  },
  formFieldMappings: [{
    selector: string,            // CSS selector or name attribute
    profileField: string,        // maps to User field: "name", "email", "workAuthorization"
  }],
  active: boolean,
  createdAt, updatedAt
}
```

### Step 1.3 — Auth.js (NextAuth v5) setup

**Install:** `next-auth@5`, `@auth/mongodb-adapter`

**Create:**
- `src/lib/auth.ts` — Auth.js config with Google provider + MongoDB adapter
- `src/app/api/auth/[...nextauth]/route.ts` — catch-all auth route
- `src/middleware.ts` — protects `/app/*` and `/api/*` routes (except `/api/auth/*`, `/api/docs`)

**Env vars:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`

**Extension auth flow:**
1. User clicks "Login" in extension popup
2. Opens `{BASE_URL}/auth/extension-login` in new tab
3. Google OAuth completes on web
4. Callback page generates JWT, passes to extension via `chrome.runtime.sendMessage` (content script on that page)
5. Extension stores JWT in `chrome.storage.local`
6. All API calls from extension use `Authorization: Bearer <jwt>`

### Step 1.4 — Auth guard for API routes

**Replace** `src/lib/api-auth.ts` with `src/lib/auth-guard.ts`:
- Checks NextAuth session cookie (web app)
- Falls back to `Authorization: Bearer <jwt>` (extension)
- Returns authenticated `userId` or 401
- **Backward compat:** if `NEXTAUTH_SECRET` not set, allows unauthenticated access (dev mode)

### Step 1.5 — User profile API routes

**Create:**
- `GET /api/user/profile` — returns user profile + baseCvData
- `PATCH /api/user/profile` — updates profile fields (including knownFields)
- `PATCH /api/user/cv` — saves current CvData as baseCvData

### Step 1.6 — Persist CV data in use-cv-store

**Modify** `src/hooks/use-cv-store.ts`:
- On mount (after auth), load `user.baseCvData` from `GET /api/user/profile`
- Add debounced auto-save (500ms) via `PATCH /api/user/cv` after edits
- Core `useState` structure stays identical — persistence is a `useEffect` layer on top

---

## Phase 2: Web App as Product

### Step 2.1 — Route structure

```
src/app/
  page.tsx                          ← landing page (public)
  login/page.tsx                    ← Google sign-in button
  auth/extension-login/page.tsx     ← OAuth callback for extension JWT
  app/                              ← protected by middleware
    layout.tsx                      ← sidebar nav, user menu
    page.tsx                        ← dashboard (recent apps, stats)
    onboarding/page.tsx             ← post-signup profile wizard
    editor/page.tsx                 ← current CV editor (moved here)
    applications/page.tsx           ← application history table
    settings/page.tsx               ← profile, preferences
```

### Step 2.2 — Onboarding flow (`/app/onboarding`)

Multi-step form:
1. **Upload CV** — reuses existing `UploadScreen` component → calls `POST /api/parse-cv` → saves as `baseCvData`
2. **Review contact** — pre-filled from parsed CV, user corrects
3. **Job preferences** — target role, work authorization, years of experience, salary expectations
4. **Done** — sets `onboardingComplete = true`, redirects to `/app/editor`

If `user.onboardingComplete === false`, middleware redirects all `/app/*` to `/app/onboarding`.

### Step 2.3 — Application history

**New API routes:**
- `GET /api/applications` — list user's applications (paginated, filterable by status/date)
- `GET /api/applications/:id` — single application detail
- `POST /api/applications` — create (called by extension or tailor-and-generate)
- `PATCH /api/applications/:id` — update status

**Page** `/app/applications` — table with: date, company, job title, status badge, job URL link, download tailored PDF.

### Step 2.4 — Update existing API routes

Each route in `src/app/api/*/route.ts`:
- Replace `validateApiKey()` with `authGuard()` — returns `{ userId }` or 401
- `POST /api/tailor-and-generate` — optionally load `baseCvData` from user's profile if `cvData` not in request body; auto-create Application record

---

## Phase 3: Browser Extension

### Step 3.1 — Extension project scaffold

```
extension/
  manifest.json
  vite.config.ts
  tsconfig.json
  src/
    background/
      service-worker.ts       ← auth token management, message routing
    content/
      detector.ts             ← job page detection + JD extraction
      autofill.ts             ← form filling (React/Angular-safe)
      overlay.ts              ← review overlay (green/yellow/red fields)
      inject.ts               ← floating "Apply with AI" button
    popup/
      App.tsx                 ← React popup
      pages/
        Login.tsx             ← triggers OAuth flow
        Dashboard.tsx         ← application tracker
        Settings.tsx          ← template, preferences
    shared/
      api-client.ts           ← fetch wrapper with auth token
      types.ts                ← re-exports from main app types
```

**manifest.json:**
- `permissions`: `activeTab`, `storage`, `tabs`
- `host_permissions`: `["https://your-domain.com/*"]`
- `content_scripts`: matches job board URLs (loaded from configs)
- `background.service_worker`: handles auth, message routing

### Step 3.2 — Job detection + JD extraction (`content/detector.ts`)

1. On page load, fetch `GET /api/job-board-configs` (cached in `chrome.storage.local`, 24h TTL)
2. Match `window.location.href` against each config's `urlPatterns` (regex)
3. If matched → extract JD using `config.selectors.jobDescription` (querySelector + innerText)
4. **Generic fallback** for unknown sites:
   - Parse `<script type="application/ld+json">` with `@type: "JobPosting"`
   - Fall back to OpenGraph meta tags
   - Last resort: largest text block > 200 chars
5. If JD found → inject floating "Apply with AI" button

**New API route:** `GET /api/job-board-configs` — returns active configs

### Step 3.3 — Tailor + autofill pipeline

When user clicks "Apply with AI":

1. **Generate:** Send `{ jobDescription, templateId }` to `POST /api/tailor-and-generate` (server loads `baseCvData` from user profile)
2. **Track:** Server auto-creates Application record with status `"generated"`
3. **Autofill** via `content/autofill.ts`:
   - Load user profile from `chrome.storage.local` (synced from API)
   - Load form field mappings from matched JobBoardConfig
   - For each mapping `{ selector, profileField }` → find element, set value
   - **React/Angular safe value setting:**
     ```typescript
     function fillField(el: HTMLInputElement, value: string) {
       const nativeSet = Object.getOwnPropertyDescriptor(
         HTMLInputElement.prototype, 'value'
       )!.set!;
       nativeSet.call(el, value);
       el.dispatchEvent(new Event('input', { bubbles: true }));
       el.dispatchEvent(new Event('change', { bubbles: true }));
       el.dispatchEvent(new Event('blur', { bubbles: true }));
     }
     ```
   - For `<select>`: set `.value` + dispatch `change`
   - For file inputs (resume): inject PDF blob via `DataTransfer` API
   - For radio/checkbox: match value text against profile data

4. **Review overlay** (`content/overlay.ts`):
   - Green = filled successfully
   - Yellow = AI-guessed or low confidence
   - Red = unfilled required field
   - User reviews and clicks "Submit" or "Cancel"

### Step 3.4 — Unknown field resolution

When autofill encounters a field with no mapping:

1. Extract label text (via `<label>`, `aria-label`, `placeholder`, preceding text node)
2. Check `user.knownFields[labelText]` → if found, use it
3. If not found → `POST /api/resolve-field`:
   ```typescript
   // Request
   { fieldLabel: string, fieldType: "text"|"select"|"radio", options?: string[] }
   // Response
   { value: string, confidence: number }
   ```
   - Server uses AI + user profile context to suggest a value
4. If `confidence > 0.8` → auto-fill, mark yellow in overlay
5. If `confidence <= 0.8` → show inline prompt: "This form asks for '{label}'. What should we fill?"
6. Save answer to `user.knownFields` via `PATCH /api/user/profile`

**New API route:** `POST /api/resolve-field`

### Step 3.5 — Extension popup dashboard

- Shows today's application count on badge
- Filterable list of applications (status, date, company)
- Failed applications show error + "Retry" button
- Simple analytics: applications/week chart

---

## Phase 4: Polish + Production

- Rate limiting on AI endpoints (prevent abuse)
- PDF storage in S3 or GridFS (for application history downloads)
- Error tracking (Sentry)
- Chrome Web Store publishing
- Landing page at root `/`
- Stripe integration for paid tiers (future)

---

## Phase Sequencing

```
Phase 1.1-1.2 (MongoDB + Models)
  → Phase 1.3 (Auth)
    → Phase 1.4 (Auth guard)
    → Phase 1.5 (Profile API)
    → Phase 1.6 (Persist store)
      → Phase 2 (Web product)  ─┐
      → Phase 3 (Extension)    ─┤  can run in parallel
                                └→ Phase 4 (Polish)
```

---

## New files to create

| File | Purpose |
|------|---------|
| `src/lib/db.ts` | MongoDB connection singleton |
| `src/models/user.ts` | User model with profile + baseCvData |
| `src/models/application.ts` | Application tracking model |
| `src/models/job-board-config.ts` | Job board detection configs |
| `src/lib/auth.ts` | Auth.js config (Google + MongoDB adapter) |
| `src/lib/auth-guard.ts` | Replaces api-auth.ts (session + JWT) |
| `src/middleware.ts` | Route protection |
| `src/app/api/auth/[...nextauth]/route.ts` | Auth catch-all |
| `src/app/api/user/profile/route.ts` | User profile CRUD |
| `src/app/api/user/cv/route.ts` | Save CV data |
| `src/app/api/applications/route.ts` | Application list + create |
| `src/app/api/applications/[id]/route.ts` | Single application |
| `src/app/api/job-board-configs/route.ts` | Job board configs |
| `src/app/api/resolve-field/route.ts` | AI field resolution |
| `src/app/auth/extension-login/page.tsx` | Extension OAuth callback |
| `src/app/login/page.tsx` | Login page |
| `src/app/app/layout.tsx` | Authenticated layout |
| `src/app/app/page.tsx` | Dashboard |
| `src/app/app/onboarding/page.tsx` | Onboarding wizard |
| `src/app/app/editor/page.tsx` | CV editor (moved) |
| `src/app/app/applications/page.tsx` | Application history |
| `src/app/app/settings/page.tsx` | Settings |
| `extension/` | Entire extension directory |

## Files to modify

| File | Changes |
|------|---------|
| `src/hooks/use-cv-store.ts` | Add persistence layer (load from DB, debounced save) |
| `src/lib/api-auth.ts` | Replaced by auth-guard.ts |
| `src/app/api/tailor-and-generate/route.ts` | Load cvData from user profile, auto-create Application |
| `src/app/api/parse-cv/route.ts` | Use auth guard |
| `src/app/api/tailor-cv/route.ts` | Use auth guard |
| `src/app/api/generate-pdf/route.ts` | Use auth guard |
| `src/app/page.tsx` | Becomes landing page (move editor to /app/editor) |
| `package.json` | Add mongoose, next-auth, @auth/mongodb-adapter |
| `.env` | Add MONGODB_URI, GOOGLE_CLIENT_ID/SECRET, NEXTAUTH_SECRET/URL |

---

## Verification

1. **Phase 1:** Sign in with Google → profile created in MongoDB → CV data persists across page refreshes
2. **Phase 2:** New user redirected to onboarding → fill profile → editor works at `/app/editor` → application history page shows entries
3. **Phase 3:** Install extension → login via popup → navigate to LinkedIn job → "Apply with AI" button appears → click → PDF generated → form autofilled → review overlay shows → submit → application tracked
4. **Phase 3 (unknown fields):** Navigate to a form with unusual field → AI suggests value → user confirms → next time same field auto-fills
