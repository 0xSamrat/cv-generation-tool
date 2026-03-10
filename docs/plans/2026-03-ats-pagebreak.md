# ATS Optimization & Page-Break Control

## Context
Generated CVs have two issues:
1. **Low ATS parse rate** — templates use features that Applicant Tracking Systems can't reliably parse (two-column layouts, custom fonts, missing PDF metadata, colored backgrounds, grids for simple content)
2. **Sections split across pages** — no page-break control exists, so a section heading can appear at the bottom of one page with its content on the next

---

## Changes

### 1. Add PDF metadata to all templates
**File:** each `.typ` template
Add at the top of every template:
```typst
#set document(title: cv.contact.name + " — CV", author: cv.contact.name)
```
ATS systems read PDF metadata for candidate identification.

### 2. Add `#show heading: it => { ... }` with page-break protection
**File:** each `.typ` template
Typst supports widow/orphan-style control. Add to every template:
```typst
// Keep section heading with at least the next block
#show heading: it => block(breakable: false, below: 0.8em)[#it]
```
And wrap each section's heading + first content item in a `block(breakable: false)` so they stay together. For experience/education entries, wrap each full entry (title + bullets) in `block(breakable: false)` so individual entries don't split across pages.

### 3. Fix sidebar template for ATS
**File:** `src/templates/sidebar.typ`
The two-column grid layout is the biggest ATS killer. Changes:
- Replace the full-page `grid(columns: (sidebar-width, 1fr))` with a **single-column layout** — move contact/skills from the sidebar into the header area (horizontal, pipe-separated like other templates)
- Keep the visual accent (colored left border or top bar) but remove the column structure
- This makes it ATS-parseable while keeping it visually distinct from modern/minimal

### 4. Replace grid layouts with simpler markup in experience/education
**File:** all `.typ` templates
Currently experience entries use `grid(columns: (1fr, auto))` to align dates right. ATS parsers read grids left-to-right, row-by-row, which can jumble content. Replace with:
```typst
// Instead of grid:
#block(breakable: false)[
  *Title* at *Company* #h(1fr) _Start – End_ \
  _Location_
  #for bullet in entry.bullets [
    - #bullet
  ]
]
```
`#h(1fr)` pushes the date right visually but keeps the text in natural reading order for ATS.

### 5. Use standard system fonts
**File:** all `.typ` templates
Change from Noto Sans/Noto Serif (which may not embed properly) to:
- Sans-serif templates: `"Arial", "Helvetica", "sans-serif"` fallback chain
- Academic template: `"Times New Roman", "Georgia", "serif"` fallback chain

These are universally available and ATS-safe. Typst will use the first available font.

### 6. Remove `smallcaps()` from academic template
**File:** `src/templates/academic.typ`
Replace `smallcaps(heading)` with `upper(heading)` or just bold text — smallcaps can extract as garbled text in some ATS.

### 7. Simplify separators
**File:** all `.typ` templates
Replace Unicode separators (·, •) with simple pipes `|` which are universally parsed.

---

## Files to modify

| File | Changes |
|------|---------|
| `src/templates/modern.typ` | PDF metadata, page-break blocks, `h(1fr)` instead of grid, system fonts, simple separators |
| `src/templates/minimal.typ` | PDF metadata, page-break blocks, `h(1fr)` instead of grid, system fonts, simple separators |
| `src/templates/sidebar.typ` | **Major rewrite** — single-column layout, PDF metadata, page-break blocks, system fonts |
| `src/templates/academic.typ` | PDF metadata, page-break blocks, `h(1fr)` instead of grid, system fonts, remove smallcaps, simple separators |

---

## Verification

1. Generate a multi-page CV (use fixture data with many entries) → no section heading appears orphaned at page bottom
2. Each experience/education entry stays together on one page (unless it alone exceeds a page)
3. Upload generated PDFs to an ATS parser tool (e.g. paste into a plain text extractor) → all sections readable in correct order
4. PDF properties show title and author metadata
5. All 4 templates still render without Typst compile errors
6. Live preview still works correctly
