# CLAUDE.md — 't WEB OfferteMaker

## Project Overview

A Next.js web app that generates branded PDF quotations (offertes) for **'t WEB Opleidingen en Adviezen**, a Dutch training company. Users fill out a form with client details and selected services, then download a multi-page PDF offerte via jsPDF (client-side, no backend).

**Language:** Dutch (UI, PDF content, variable names)
**Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, jsPDF 4

---

## Commands

```bash
# Development
npm run dev        # Start dev server (localhost:3000)

# Build & Production
npm run build      # Build for production
npm run start      # Start production server

# Quality Checks
npm run lint       # ESLint
npm run typecheck  # TypeScript check (no emit)
```

---

## Architecture

### Request Flow

```
User fills form (quote-form.tsx)
  → clicks "Download PDF"
  → generatePDF(formData) [generate-pdf.ts]
    → renders pages 1–8 sequentially
    → smart footer pass (calculates total page count)
  → browser downloads Offerte_{nummer}_{klantnaam}.pdf
```

### Key Directories

```
src/
├── app/                    # Next.js App Router
│   ├── page.tsx            # Home page (header + QuoteForm)
│   ├── layout.tsx          # Root layout, lang="nl"
│   └── globals.css         # Tailwind imports
├── components/
│   └── quote-form.tsx      # Client component — all form state, validation, PDF trigger
├── lib/
│   ├── generate-pdf.ts     # PDF orchestrator (creates doc, calls page renderers, saves)
│   ├── empty-module.ts     # Stub for unused libs (canvas, html2canvas, etc.)
│   └── pdf/
│       ├── config.ts       # Single source of truth for colors, margins, font sizes, layout constants
│       ├── utils.ts        # Shared drawing helpers (logo, header, footer, paragraph, curves)
│       ├── page1-cover.ts  # Cover page
│       ├── page2-intro.ts  # Greeting + dynamic topic list + hourly rate
│       ├── page3-elearning.ts   # Pyramid diagram + course availability table
│       ├── page4-maatwerk.ts    # Maatwerk e-learning details
│       ├── page5-borging.ts     # Compliance, HR, Pasjesapp
│       ├── page6-arbo.ts        # Physical trainings & ARBO
│       ├── page7-leerlijn-bouw.ts   # Construction learning path (tree)
│       └── page8-leerlijn-modules.ts # Modules 3–6
└── types/
    └── index.ts            # All types, constants, and initial data
```

---

## PDF Architecture

### Page Renderers

Each page file exports a single function with this signature:

```typescript
export function renderPageN(doc: jsPDF, data: QuoteFormData, pageNum: number): number
// Returns the final pageNum after rendering (may have added pages)
```

Pages that can overflow return a `RenderContext` or updated `pageNum`.

### RenderContext Pattern

Content pages (4–8) use a mutable context object to track position:

```typescript
interface RenderContext {
  doc: jsPDF;
  data: QuoteFormData;
  y: number;       // current Y position in mm
  pageNum: number; // current page number
}
```

Overflow detection via `checkOverflow(ctx, requiredHeight)`:
- If `ctx.y + requiredHeight >= 270`, adds a new page, resets `ctx.y`, increments `ctx.pageNum`

### Footer / Pagination

Footers are rendered **after** all pages complete so the total page count is known. `generate-pdf.ts` tracks `startPage` and `endPage` for each section, then loops back to stamp footers with `"Pagina X van {total}"`.

### Design Constants (config.ts)

| Constant | Value |
|---|---|
| Primary blue | `[0, 82, 147]` (#005293) |
| Dark blue | `[15, 60, 99]` (#0F3C63) |
| Orange | `[230, 126, 34]` (#E67E22) |
| Green (available) | `[0, 128, 0]` (#008000) |
| Beige | `[245, 242, 235]` (#F5F2EB) |
| Margins | 20mm left/right |
| Content width | 170mm |
| Standard line height | 6mm |
| Footer Y boundary | 270mm (overflow trigger) |

---

## Data & Types (src/types/index.ts)

### QuoteFormData

```typescript
interface QuoteFormData {
  offerte_nummer: string;           // Quote number
  klantnaam: string;                // Company name
  contactpersoon_volledig: string;  // Full contact name
  aanhef: string;                   // Salutation (Beste {aanhef},)
  sector: string;                   // Industry sector
  uurtarief_maatwerk: string;       // Hourly rate for custom e-learning
  datum: string;                    // Quote date
  selected_topics: string[];        // Checked topics from TOPIC_ITEMS
  selected_courses: string[];       // Checked courses from ELEARNING_COURSES
}
```

### Key Constants

- **TOPIC_ITEMS**: 3 categories — "Maatwerk E-learning", "Standaard E-learning", "Fysieke Trainingen"
- **ELEARNING_COURSES**: 15 courses with `{ name, nl, uk, pl }` language availability flags
- **SECTOR_OPTIONS**: 8 Dutch industry sectors for the dropdown

---

## How to Add a New PDF Page

1. Create `src/lib/pdf/pageN-name.ts`
2. Export a renderer function following the RenderContext pattern
3. Import and call it in `generate-pdf.ts` after the previous page
4. Update the footer loop range in `generate-pdf.ts` if needed

**Overflow template:**

```typescript
function checkOverflow(ctx: RenderContext, needed: number) {
  if (ctx.y + needed >= 270) {
    ctx.doc.addPage();
    ctx.pageNum++;
    drawSimpleHeader(ctx.doc);
    drawTopRightCurve(ctx.doc);
    drawLogo(ctx.doc, 'right');
    ctx.y = 45;
  }
}
```

---

## jsPDF Compatibility Notes

- **No Unicode tree/box symbols** — jsPDF's built-in fonts don't support them. Use ASCII alternatives (`+--`, `|`) or draw shapes manually.
- **No emoji** in PDF output.
- **Font families available:** `helvetica` (default). Bold via `doc.setFont('helvetica', 'bold')`.
- **Coordinates:** all in millimeters. A4 = 210×297mm. Content area: x=20 to x=190, y safe range: ~30 to ~270.

---

## next.config.ts — Module Aliases

Turbopack aliases stub out libraries that jsPDF optionally imports but are not needed in this project:

```typescript
// canvas, canvg, html2canvas, dompurify → src/lib/empty-module.ts
```

Do not remove these aliases — they prevent build/runtime errors.

---

## Form Validation

The form requires all fields except `selected_topics` and `selected_courses` (those are optional checkboxes). Validation runs on submit; errors display inline per field.

---

## Naming Conventions

- Files: kebab-case (`page3-elearning.ts`)
- Functions: camelCase (`renderPage3`, `drawTopRightCurve`)
- Constants: UPPER_SNAKE_CASE (`TOPIC_ITEMS`, `ELEARNING_COURSES`)
- Dutch variable names for business domain (`klantnaam`, `aanhef`, `uurtarief_maatwerk`)

---

## Company Info (hardcoded in footer)

```
't Web Opleidingen en Adviezen
www.tweb.nl | Tel.: +31 (0) 528 280 888
Zeppelinstraat 7 | 7903 BR Hoogeveen
```
