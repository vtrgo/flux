import {
  QuoteDocumentFields,
  SavedPerfQuoteSystem,
} from "../types";
import { getSystemBuildDetails } from "../components/sales/QuotationPreviewStudio";

export interface FormalQuotePrintInput {
  quoteId: string;
  dateStr: string;
  client: string;
  title: string;
  contact: string;
  notes: string;
  docFields: QuoteDocumentFields;
  systems: SavedPerfQuoteSystem[];
  totalQuotePrice: number;
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMoney(v: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);
}

/**
 * Builds a self-contained, 5-page US Letter Portrait HTML document for
 * Performance Feeders Formal Quotations, suitable for isolated iframe spooling.
 */
export function buildFormalQuotePrintHtml(input: FormalQuotePrintInput): string {
  const {
    quoteId,
    dateStr,
    client,
    title,
    contact,
    notes,
    docFields,
    systems,
    totalQuotePrice,
  } = input;

  const safeQuoteId = escapeHtml(quoteId || "DRAFT-QUOTE");
  const safeDate = escapeHtml(dateStr);
  const safeClient = escapeHtml(client || "[Client Name]");
  const safeTitle = escapeHtml(title || "Stainless Steel Vibratory Bowl Feeder");
  const safeContact = escapeHtml(contact);
  const safeAuthor = escapeHtml(docFields.author || "Performance Feeders Sales Team");
  const safeExpiry = escapeHtml(docFields.quote_expiry);
  const safeLeadTime = escapeHtml(docFields.lead_time);
  const safePayment = escapeHtml(docFields.payment_terms);
  const safeCoverLetter = escapeHtml(docFields.cover_letter);
  const safeTechSpecs = escapeHtml(docFields.tech_specs.trim());
  const safeQuality = escapeHtml(docFields.quality_commitment);
  const safeNotes = escapeHtml(notes.trim());

  const commercialRowsHtml = systems
    .map(
      (sys, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(sys.system_name)}</strong></td>
        <td class="num">${sys.quantity}</td>
        <td class="num">${formatMoney(sys.unit_quote_price)}</td>
        <td class="num"><strong>${formatMoney(sys.line_total_price)}</strong></td>
      </tr>`
    )
    .join("");

  const systemBreakdownsHtml = systems
    .map((sys, idx) => {
      const details = getSystemBuildDetails(sys.config);
      const detailsHtml = details
        .map(
          (d) => `
          <div class="spec-row">
            <span class="spec-label">${escapeHtml(d.label)}:</span>
            <span>${escapeHtml(d.value)}</span>
          </div>`
        )
        .join("");

      const nonZeroItems = (sys.breakdown?.line_items || []).filter(
        (it) => it.total_cost > 0 || it.hours > 0
      );

      const costTableHtml =
        docFields.show_line_breakdown && nonZeroItems.length > 0
          ? `
          <table class="sub-table">
            <thead>
              <tr>
                <th>Build Category</th>
                <th class="num">Hours</th>
                <th class="num">Material</th>
                <th class="num">System Cost</th>
              </tr>
            </thead>
            <tbody>
              ${nonZeroItems
                .map(
                  (it) => `
                <tr>
                  <td>${escapeHtml(it.category)}</td>
                  <td class="num">${it.hours}</td>
                  <td class="num">${formatMoney(it.material_cost)}</td>
                  <td class="num"><strong>${formatMoney(it.total_cost)}</strong></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>`
          : "";

      return `
        <div class="system-card">
          <div class="system-card-header">
            <div class="system-card-title">Item ${idx + 1}: ${escapeHtml(sys.system_name)}</div>
            <div class="system-card-meta">Qty ${sys.quantity} &times; ${formatMoney(
              sys.unit_quote_price
            )} = ${formatMoney(sys.line_total_price)}</div>
          </div>
          <div class="spec-list">${detailsHtml}</div>
          ${costTableHtml}
        </div>`;
    })
    .join("");

  const appNotesSection = safeTechSpecs
    ? `
      <div class="section">
        <h2 class="section-heading">3.1 Application Notes &amp; Engineering Scope</h2>
        <div class="specs-block">${safeTechSpecs}</div>
      </div>`
    : "";

  const fatNum = safeTechSpecs ? "3.2" : "3.1";
  const qualNum = safeTechSpecs ? "3.3" : "3.2";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Quote ${safeQuoteId} - ${safeClient}</title>
  <style>
    @page {
      size: letter portrait;
      margin: 0.5in;
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111827;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10.5pt;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .page {
      width: 100%;
      min-height: 9.75in;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-after: always;
      break-after: page;
    }

    .page:last-child {
      page-break-after: auto;
      break-after: auto;
    }

    .cover-page {
      border-top: 8px solid #0f172a;
      padding-top: 0.2in;
    }

    .brand-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 14px;
    }

    .brand-name {
      font-size: 18pt;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #0f172a;
      text-transform: uppercase;
    }

    .brand-sub {
      font-size: 9pt;
      color: #475569;
      margin-top: 3px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .meta-right {
      text-align: right;
      font-size: 9pt;
      color: #475569;
    }

    .cover-hero {
      margin: auto 0;
      padding: 24px 0;
    }

    .cover-kicker {
      font-size: 10pt;
      font-weight: 700;
      color: #0284c7;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      margin-bottom: 10px;
    }

    .cover-title {
      font-size: 26pt;
      line-height: 1.15;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 18px;
    }

    .cover-client-box {
      border-left: 4px solid #0284c7;
      padding-left: 14px;
      color: #334155;
      font-size: 11pt;
      line-height: 1.65;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 10px;
      margin-bottom: 18px;
      font-size: 9.5pt;
      color: #334155;
    }

    .page-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-top: 1px solid #cbd5e1;
      padding-top: 10px;
      margin-top: 16px;
      font-size: 8.5pt;
      color: #475569;
    }

    .section {
      margin-bottom: 18px;
    }

    .section-heading {
      font-size: 12pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 8px;
    }

    .letter-body {
      white-space: pre-wrap;
      line-height: 1.6;
      font-size: 10.5pt;
      color: #1e293b;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    .commercial-table {
      margin: 12px 0 18px;
      font-size: 10pt;
    }

    .commercial-table th {
      text-align: left;
      padding: 8px 10px;
      background: #f1f5f9;
      color: #0f172a;
      border-bottom: 2px solid #cbd5e1;
      font-size: 8.5pt;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .commercial-table td {
      padding: 8px 10px;
      border-bottom: 1px solid #e2e8f0;
    }

    .num {
      text-align: right !important;
      white-space: nowrap;
    }

    .total-highlight {
      background: #0f172a;
      color: #ffffff;
      padding: 12px 16px;
      border-radius: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 12px 0;
    }

    .terms-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 16px;
    }

    .term-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      padding: 10px;
      font-size: 9.5pt;
    }

    .term-label {
      font-size: 8pt;
      text-transform: uppercase;
      color: #64748b;
      font-weight: 700;
      margin-bottom: 3px;
    }

    .system-card {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 12px 14px;
      margin-bottom: 14px;
      background: #f8fafc;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .system-card-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 10px;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }

    .system-card-title {
      font-size: 10.5pt;
      font-weight: 700;
      color: #0f172a;
    }

    .system-card-meta {
      font-size: 9pt;
      color: #475569;
      font-weight: 600;
    }

    .spec-list {
      display: grid;
      grid-template-columns: 1fr;
      gap: 4px;
      font-size: 9pt;
      color: #1e293b;
      margin-bottom: 10px;
    }

    .spec-row {
      display: grid;
      grid-template-columns: 170px 1fr;
      gap: 8px;
    }

    .spec-label {
      font-weight: 600;
      color: #475569;
    }

    .sub-table {
      font-size: 8.5pt;
      background: #ffffff;
      border: 1px solid #e2e8f0;
    }

    .sub-table th {
      text-align: left;
      padding: 5px 8px;
      background: #f1f5f9;
      color: #334155;
      border-bottom: 1px solid #cbd5e1;
      font-size: 8pt;
      text-transform: uppercase;
    }

    .sub-table td {
      padding: 4px 8px;
      border-bottom: 1px solid #e2e8f0;
    }

    .specs-block {
      white-space: pre-wrap;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 12px 14px;
      font-size: 9.5pt;
      line-height: 1.5;
      color: #1e293b;
    }

    .confidential-footer {
      border-top: 1px solid #cbd5e1;
      padding-top: 10px;
      text-align: center;
      font-size: 8.5pt;
      color: #64748b;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <!-- PAGE 1: COVER PAGE -->
  <section class="page cover-page">
    <div class="brand-bar">
      <div>
        <div class="brand-name">Performance Feeders</div>
        <div class="brand-sub">Global Feeders Group &bull; Stainless Steel Vibratory Bowls</div>
      </div>
      <div class="meta-right">
        <strong>Quote #:</strong> ${safeQuoteId}<br />
        <strong>Date:</strong> ${safeDate}
      </div>
    </div>

    <div class="cover-hero">
      <div class="cover-kicker">Technical Proposal &amp; Formal Quotation</div>
      <h1 class="cover-title">${safeTitle}</h1>
      <div class="cover-client-box">
        <div><strong>Prepared For:</strong> ${safeClient}</div>
        ${safeContact ? `<div><strong>Attention:</strong> ${safeContact}</div>` : ""}
        <div><strong>Systems Quoted:</strong> ${systems.length}</div>
        <div><strong>Quoted Investment:</strong> ${formatMoney(totalQuotePrice)} USD</div>
      </div>
    </div>

    <div class="page-footer">
      <div>
        <strong>Prepared By:</strong> ${safeAuthor}<br />
        <strong>Valid For:</strong> ${safeExpiry}
      </div>
      <div style="text-align: right;">
        <strong>Quote #:</strong> ${safeQuoteId}<br />
        Page 1 of 5
      </div>
    </div>
  </section>

  <!-- PAGE 2: COVERING LETTER -->
  <section class="page">
    <div>
      <div class="page-header">
        <div>
          <strong>Performance Feeders (GFG)</strong><br />
          Stainless Steel Vibratory Feeding Division
        </div>
        <div class="meta-right">
          DATE: ${safeDate}<br />
          Quote #: ${safeQuoteId}
        </div>
      </div>

      <div style="margin-bottom: 16px; font-size: 10pt; line-height: 1.5;">
        <strong>To:</strong> ${safeClient}<br />
        <strong>Attn:</strong> ${safeContact || "Project Management &amp; Engineering"}
      </div>

      <h2 class="section-heading">Subject: Technical Proposal &amp; Quotation</h2>
      <p class="letter-body">Dear ${safeContact || "Team"},</p>
      <div class="letter-body">${safeCoverLetter}</div>
      <p class="letter-body" style="margin-top: 18px;">
        Sincerely,<br />
        <strong>${safeAuthor}</strong>
      </p>
    </div>

    <div class="page-footer">
      <div>Quote #: ${safeQuoteId}</div>
      <div>Page 2 of 5</div>
    </div>
  </section>

  <!-- PAGE 3: COMMERCIAL QUOTATION -->
  <section class="page">
    <div>
      <div class="page-header">
        <div><strong>Section 1: Commercial Quotation &amp; Pricing Summary</strong></div>
        <div>Quote #: ${safeQuoteId}</div>
      </div>

      <table class="commercial-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>System Description</th>
            <th class="num">Qty</th>
            <th class="num">Unit Price</th>
            <th class="num">Total</th>
          </tr>
        </thead>
        <tbody>
          ${commercialRowsHtml}
        </tbody>
      </table>

      <div class="total-highlight">
        <span style="font-size: 11pt; font-weight: 600;">Total Quoted Investment (USD)</span>
        <span style="font-size: 15pt; font-weight: 800;">${formatMoney(totalQuotePrice)}</span>
      </div>

      <div class="terms-grid">
        <div class="term-card">
          <div class="term-label">Validity</div>
          <div>${safeExpiry}</div>
        </div>
        <div class="term-card">
          <div class="term-label">Lead Time</div>
          <div>${safeLeadTime}</div>
        </div>
        <div class="term-card">
          <div class="term-label">Payment Terms</div>
          <div>${safePayment}</div>
        </div>
      </div>

      ${
        safeNotes
          ? `<div style="margin-top: 16px; font-size: 9.5pt; color: #334155;"><strong>Additional Notes:</strong> ${safeNotes}</div>`
          : ""
      }
    </div>

    <div class="page-footer">
      <div>Quote #: ${safeQuoteId}</div>
      <div>Page 3 of 5</div>
    </div>
  </section>

  <!-- PAGE 4: DETAILED SYSTEM BUILD BREAKDOWN -->
  <section class="page">
    <div>
      <div class="page-header">
        <div><strong>Section 2: Detailed System Build Breakdown</strong></div>
        <div>Quote #: ${safeQuoteId}</div>
      </div>
      ${systemBreakdownsHtml}
    </div>

    <div class="page-footer">
      <div>Quote #: ${safeQuoteId}</div>
      <div>Page 4 of 5</div>
    </div>
  </section>

  <!-- PAGE 5: ENGINEERING SPECIFICATIONS & COMMITMENTS -->
  <section class="page">
    <div>
      <div class="page-header">
        <div><strong>Section 3: Engineering Specifications &amp; Commitments</strong></div>
        <div>Quote #: ${safeQuoteId}</div>
      </div>

      ${appNotesSection}

      <div class="section">
        <h2 class="section-heading">${fatNum} Factory Acceptance Testing (FAT)</h2>
        <p class="letter-body">
          All Performance Feeders systems undergo Factory Acceptance Testing prior to shipment
          to verify feed rate stability, orientation accuracy, and drive unit performance.
        </p>
      </div>

      <div class="section">
        <h2 class="section-heading">${qualNum} Quality Commitment</h2>
        <p class="letter-body">${safeQuality}</p>
      </div>
    </div>

    <div class="confidential-footer">
      <div>***** CONFIDENTIAL *****</div>
      <div>Performance Feeders &bull; A Global Feeders Group (GFG) Company</div>
      <div>Quote #: ${safeQuoteId} &bull; Page 5 of 5</div>
    </div>
  </section>
</body>
</html>`;
}

/**
 * Spools the self-contained formal quotation HTML through an isolated hidden iframe
 * so the Next.js app shell never interferes with pagination or print styling.
 */
export function printFormalQuoteDocument(html: string): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  const iframe = document.createElement("iframe");
  iframe.setAttribute(
    "style",
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;"
  );
  iframe.setAttribute("aria-hidden", "true");
  iframe.setAttribute("tabindex", "-1");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    if (document.body.contains(iframe)) document.body.removeChild(iframe);
    window.print();
    return true;
  }

  doc.open();
  doc.write(html);
  doc.close();

  try {
    win.focus();
    win.print();
  } catch (err) {
    console.error("Isolated quote print failed, falling back to window.print:", err);
    window.print();
  } finally {
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 2000);
  }

  return true;
}
