/**
 * =============================================================================
 * PDF GENERATOR — ORCHESTRATOR
 * =============================================================================
 *
 * This is the main entry point for PDF generation. It creates the jsPDF
 * document, delegates each page to its own renderer, and saves the file.
 *
 * AI BREADCRUMB: This file should stay SMALL. Each page's rendering logic
 * lives in its own file under src/lib/pdf/. If you need to modify a specific
 * page, edit the corresponding page file, NOT this orchestrator.
 *
 * Architecture:
 *   generate-pdf.ts (this file) — creates doc, calls page renderers, saves
 *   ├── pdf/config.ts    — colors, margins, font sizes, layout constants
 *   ├── pdf/utils.ts     — shared drawing helpers (header, footer, etc.)
 *   ├── pdf/page1-cover.ts    — Page 1: Cover page
 *   ├── pdf/page2-intro.ts    — Page 2: Introduction & Topics
 *   ├── pdf/page3-elearning.ts — Page 3: E-learning overview + course table
 *   ├── pdf/page4-maatwerk.ts  — Page 4: Maatwerk e-learning details (can span multiple pages)
 *   ├── pdf/page5-borging.ts   — Page 5: Borging & Ondersteuning (can span multiple pages)
 *   ├── pdf/page6-arbo.ts      — Page 6: Fysieke trainingen en ARBO ondersteuning (can span multiple pages)
 *   ├── pdf/page7-leerlijn-bouw.ts — Page 7: Voorbeeld leerlijn bouw (can span multiple pages)
 *   └── pdf/page8-leerlijn-modules.ts — Page 8: Leerlijn Modules 3-6 (can span multiple pages)
 *
 * Types & data live in: src/types/index.ts
 * =============================================================================
 */

import { jsPDF } from "jspdf";
import type { QuoteFormData } from "@/types";
import { drawFooter } from "./pdf/utils";
import { renderPage1 } from "./pdf/page1-cover";
import { renderPage2 } from "./pdf/page2-intro";
import { renderPage3 } from "./pdf/page3-elearning";
import { renderPage4 } from "./pdf/page4-maatwerk";
import { renderPage5 } from "./pdf/page5-borging";
import { renderPage6 } from "./pdf/page6-arbo";
import { renderPage7 } from "./pdf/page7-leerlijn-bouw";
import { renderPage8 } from "./pdf/page8-leerlijn-modules";

/**
 * Generates a PDF quote document and triggers a browser download.
 * The document has at least 8 pages, but any section can span multiple pages
 * if the content overflows.
 *
 * All footers are drawn at the very end once the true total page count is known,
 * so "Pagina X van Y" is always correct on every page.
 *
 * @param data - Form data from the QuoteForm component
 */
export async function generatePDF(data: QuoteFormData): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // PAGE 1: Cover page (first page is already created by jsPDF)
  renderPage1(doc, data);

  // PAGE 2: Introduction & Topics
  doc.addPage();
  renderPage2(doc, data);

  // PAGE 3: E-learning overview + course table (may overflow)
  doc.addPage();
  const { totalPages: page3Total } = renderPage3(doc, data, 3);

  // PAGE 4+: Maatwerk e-learning details (may overflow)
  doc.addPage();
  const { totalPages: page4Total } = renderPage4(doc, data, page3Total + 1);

  // PAGE 5+: Borging & Ondersteuning (starts after page 4's last page)
  doc.addPage();
  const { totalPages: page5Total } = renderPage5(doc, data, page4Total + 1);

  // PAGE 6+: Fysieke trainingen en ARBO ondersteuning
  doc.addPage();
  const { totalPages: page6Total } = renderPage6(doc, data, page5Total + 1);

  // PAGE 7+: Voorbeeld leerlijn bouw
  doc.addPage();
  const { totalPages: page7Total } = renderPage7(doc, data, page6Total + 1);

  // PAGE 8+: Leerlijn Modules 3-6
  doc.addPage();
  const { totalPages: page8Total } = renderPage8(doc, data, page7Total + 1);

  const totalPages = page8Total;

  // Draw footers on ALL pages with the correct total page count.
  // This runs last so every page — including overflow pages from any section —
  // shows the right "Pagina X van Y" value.
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawFooter(doc, i, data, totalPages);
  }

  // Save — triggers browser download
  doc.save(`Offerte_${data.offerte_nummer}_${data.klantnaam.replace(/\s+/g, "_")}.pdf`);
}
