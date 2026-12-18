"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import styles from "./QuotationPreviewStudio.module.css";
import {
  PerformanceQuoteBreakdown,
  PerformanceQuoteConfig,
  QuoteDocumentFields,
  SavedPerfQuote,
  SavedPerfQuoteSystem,
} from "../../types";
import { SavePerfQuotePayload } from "../../hooks/usePerfQuotes";
import {
  buildFormalQuotePrintHtml,
  printFormalQuoteDocument,
} from "../../lib/printQuote";

export const DEFAULT_DOCUMENT_FIELDS: QuoteDocumentFields = {
  author: "Performance Feeders Sales Team",
  cover_letter:
    "Thank you for the opportunity to submit our quotation for your stainless steel vibratory parts feeding requirements. Performance Feeders (a Global Feeders Group company) is pleased to offer our custom-engineered feeding solution designed to meet your production demands.\n\nPlease review the commercial summary and technical specifications below. Should you have any questions or require modifications, please do not hesitate to contact us.",
  tech_specs: "",
  quality_commitment:
    "We have spent over two decades assessing components, refining our internal process, and evaluating customer requirements to provide the highest-reliability stainless steel vibratory feeding systems. Every unit is engineered, built, and factory-tested to fit the exact needs of our clients.",
  quote_expiry: "30 Days from issue",
  lead_time: "8–10 Weeks ARO",
  payment_terms: "Net 30 (50% Deposit / 50% Prior to Shipment)",
  show_line_breakdown: true,
};

export function buildTechSpecsFromConfig(cfg: PerformanceQuoteConfig): string {
  const lines: string[] = [];
  if (cfg.bowl_size && cfg.bowl_size !== "None") {
    lines.push(`Stainless Steel Vibratory Bowl: ${cfg.bowl_size} (${cfg.application_tier || "Standard"})`);
  }
  const basicOpts = [
    cfg.tab_mount_option && "Tab Mount",
    cfg.round_drive_unit && "Round Drive Unit",
    cfg.round_drive_basic && "Round Drive Basic",
    cfg.round_shrouds && "Round Shrouds",
  ].filter(Boolean);
  if (basicOpts.length > 0) {
    lines.push(`Bowl Mount & Drive Options: ${basicOpts.join(", ")}`);
  }

  if (cfg.air_jets_count > 0) {
    const meter =
      cfg.flow_meter_type && cfg.flow_meter_type !== "None"
        ? ` c/w ${cfg.flow_meter_type}`
        : "";
    lines.push(`Pneumatics: ${cfg.air_jets_count} Air Jet(s)${meter}`);
  }

  const specialApps = [
    cfg.coatings && "Coatings",
    cfg.cascade && "Cascade",
    cfg.double_bottom && "Double Bottom",
    cfg.skirt_1_turn && "Skirt (1 Turn)",
    cfg.skirt_full_track && "Skirt (Full Track)",
    cfg.perforated_bottom && "Perforated Bottom",
    cfg.perforated_track && "Perforated Track",
    cfg.tab_mount && "Tab Mount",
    cfg.top_weld_basic && "Top Weld Basic",
  ].filter(Boolean);
  if (specialApps.length > 0) {
    lines.push(`Special Bowl Applications: ${specialApps.join(", ")}`);
  }

  const accessories = [
    cfg.electro_polish && "Electro Polish",
    cfg.standard_teflon && "Standard Teflon",
    cfg.polished_double_bottom && "Polished Double Bottom",
    cfg.double_bowl_bottom_filled && "Double Bowl Bottom Filled",
    cfg.perforated_bottom_vacuum_port && "Perforated Bottom w/ Vacuum Port",
    cfg.coil_shroud && "Coil Shroud",
    cfg.purge_gate && "Purge Gate",
    cfg.medical_purge_gate && "Medical Purge Gate",
  ].filter(Boolean);
  if (accessories.length > 0) {
    lines.push(`Linings & Accessories: ${accessories.join(", ")}`);
  }

  if (cfg.coating_type && cfg.coating_type !== "None") {
    lines.push(`Optional Bowl Coating: ${cfg.coating_type}`);
  }

  if (cfg.vibratory_track_length && cfg.vibratory_track_length !== "None") {
    lines.push(`Vibratory Linear Track: Up to ${cfg.vibratory_track_length}`);
  }
  if (cfg.gravity_track_length && cfg.gravity_track_length !== "None") {
    lines.push(
      `Gravity Track: Up to ${cfg.gravity_track_length} (${cfg.gravity_track_orientation})`
    );
  }
  if (cfg.multi_hardening_length && cfg.multi_hardening_length !== "None") {
    lines.push(
      `Multi-Line & Hardening (${cfg.multi_hardening_length}): ${cfg.additional_lines_qty} additional line(s), ${cfg.hardened_lines_qty} ${cfg.hardening_type} hardened line(s)`
    );
  }
  if (cfg.conveyor_length && cfg.conveyor_length !== "None") {
    lines.push(`Center Drive Conveyor: ${cfg.conveyor_length} × ${cfg.conveyor_width}`);
  }
  if (cfg.motor_controller && cfg.motor_controller !== "None") {
    lines.push(`Conveyor Motor & Controller: ${cfg.motor_controller}`);
  }
  if (cfg.stand_type && cfg.stand_type !== "None" && cfg.stand_quantity > 0) {
    lines.push(`Conveyor Stands: ${cfg.stand_quantity} × ${cfg.stand_type}`);
  }
  if (cfg.guide_rail_type && cfg.guide_rail_type !== "None") {
    lines.push(`Conveyor Guide Rail: ${cfg.guide_rail_type}`);
  }

  lines.push(
    `Scope: ${cfg.system_scope || "Bowl Only"}${
      cfg.elevator_quoted ? " (Elevator Quoted)" : ""
    }`
  );
  return lines.join("\n");
}

export function buildTechSpecsFromSystems(systems: SavedPerfQuoteSystem[]): string {
  if (systems.length === 0) return "";
  return systems
    .map(
      (sys, idx) =>
        `Item ${idx + 1}) ${sys.system_name} (Qty: ${sys.quantity})\n${buildTechSpecsFromConfig(
          sys.config
        )}`
    )
    .join("\n\n");
}

export interface SystemBuildDetailRow {
  label: string;
  value: string;
}

export function getSystemBuildDetails(cfg: PerformanceQuoteConfig): SystemBuildDetailRow[] {
  const rows: SystemBuildDetailRow[] = [];

  if (cfg.bowl_size && cfg.bowl_size !== "None") {
    rows.push({
      label: "Vibratory Bowl",
      value: `${cfg.bowl_size} Stainless Steel (${cfg.application_tier || "Standard"})`,
    });
  }

  const basicOpts = [
    cfg.tab_mount_option && "Tab Mount",
    cfg.round_drive_unit && "Round Drive Unit",
    cfg.round_drive_basic && "Round Drive Basic",
    cfg.round_shrouds && "Round Shrouds",
  ].filter(Boolean) as string[];
  if (basicOpts.length > 0) {
    rows.push({ label: "Mounts & Drive", value: basicOpts.join(", ") });
  }

  if (cfg.air_jets_count > 0) {
    const meter =
      cfg.flow_meter_type && cfg.flow_meter_type !== "None"
        ? ` + ${cfg.flow_meter_type}`
        : "";
    rows.push({ label: "Air Jets & Pneumatics", value: `${cfg.air_jets_count} Jet(s)${meter}` });
  }

  const specialApps = [
    cfg.coatings && "Coatings",
    cfg.cascade && "Cascade",
    cfg.double_bottom && "Double Bottom",
    cfg.skirt_1_turn && "Skirt (1 Turn)",
    cfg.skirt_full_track && "Skirt (Full Track)",
    cfg.perforated_bottom && "Perforated Bottom",
    cfg.perforated_track && "Perforated Track",
    cfg.tab_mount && "Tab Mount",
    cfg.top_weld_basic && "Top Weld Basic",
  ].filter(Boolean) as string[];
  if (specialApps.length > 0) {
    rows.push({ label: "Special Applications", value: specialApps.join(", ") });
  }

  const accessories = [
    cfg.electro_polish && "Electro Polish",
    cfg.standard_teflon && "Standard Teflon",
    cfg.polished_double_bottom && "Polished Double Bottom",
    cfg.double_bowl_bottom_filled && "Double Bowl Bottom Filled",
    cfg.perforated_bottom_vacuum_port && "Perf. Bottom w/ Vacuum Port",
    cfg.coil_shroud && "Coil Shroud",
    cfg.purge_gate && "Purge Gate",
    cfg.medical_purge_gate && "Medical Purge Gate",
  ].filter(Boolean) as string[];
  if (accessories.length > 0) {
    rows.push({ label: "Linings & Accessories", value: accessories.join(", ") });
  }

  if (cfg.coating_type && cfg.coating_type !== "None") {
    rows.push({ label: "Optional Coating", value: cfg.coating_type });
  }

  if (cfg.vibratory_track_length && cfg.vibratory_track_length !== "None") {
    const vibExtras = [
      cfg.quick_release_handles && cfg.quick_release_handles !== "None" && `${cfg.quick_release_handles} QR Handles`,
      cfg.track_shroud && cfg.track_shroud !== "None" && cfg.track_shroud,
      cfg.polish_finish && "Polish Finish",
      cfg.no_cbp_purchased && "No CBP Purchased",
    ].filter(Boolean) as string[];
    rows.push({
      label: "Vibratory Track",
      value: `Up to ${cfg.vibratory_track_length}${vibExtras.length ? ` (${vibExtras.join(", ")})` : ""}`,
    });
  }

  if (cfg.gravity_track_length && cfg.gravity_track_length !== "None") {
    rows.push({
      label: "Gravity Track",
      value: `Up to ${cfg.gravity_track_length} (${cfg.gravity_track_orientation})`,
    });
  }

  if (cfg.multi_hardening_length && cfg.multi_hardening_length !== "None") {
    rows.push({
      label: "Multi-Line & Hardening",
      value: `${cfg.multi_hardening_length} — ${cfg.additional_lines_qty} addl line(s), ${cfg.hardened_lines_qty} ${cfg.hardening_type} hardened`,
    });
  }

  if (cfg.conveyor_length && cfg.conveyor_length !== "None") {
    const convParts = [`${cfg.conveyor_length} × ${cfg.conveyor_width}`];
    if (cfg.motor_controller && cfg.motor_controller !== "None") convParts.push(cfg.motor_controller);
    if (cfg.stand_type && cfg.stand_type !== "None" && cfg.stand_quantity > 0) {
      convParts.push(`${cfg.stand_quantity}× ${cfg.stand_type}`);
    }
    if (cfg.guide_rail_type && cfg.guide_rail_type !== "None") convParts.push(cfg.guide_rail_type);
    rows.push({ label: "Center Drive Conveyor", value: convParts.join(", ") });
  }

  rows.push({
    label: "Engineering & Runoff",
    value: `${cfg.system_scope || "Bowl Only"}${cfg.elevator_quoted ? ", Elevator Quoted" : ""}${
      cfg.extra_parts_fed > 0 ? `, +${cfg.extra_parts_fed} Extra Part(s)` : ""
    }`,
  });

  if (cfg.hopper_type && cfg.hopper_type !== "None") {
    const acc = cfg.hopper_accessories?.length ? ` (${cfg.hopper_accessories.join(", ")})` : "";
    rows.push({ label: "Auxiliary Hopper", value: `${cfg.hopper_type}${acc}` });
  }
  if (cfg.hoppmann_model && cfg.hoppmann_model !== "None") {
    const ext = cfg.hoppmann_extension && cfg.hoppmann_extension !== "None" ? `, ${cfg.hoppmann_extension} Ext` : "";
    rows.push({ label: "Hoppmann Prefeeder", value: `${cfg.hoppmann_model}${ext}` });
  }
  if (cfg.elevator_capacity && cfg.elevator_capacity !== "None") {
    rows.push({ label: "PF Vertical Elevator", value: cfg.elevator_capacity });
  }
  if (cfg.enclosure_style && cfg.enclosure_style !== "None") {
    rows.push({ label: "Sound Enclosure", value: cfg.enclosure_style });
  }
  if (cfg.cbp_style && cfg.cbp_style !== "None") {
    rows.push({ label: "Common Base Plate", value: cfg.cbp_style });
  }
  if (cfg.spring_separator_model && cfg.spring_separator_model !== "None") {
    rows.push({ label: "Spring Separator", value: cfg.spring_separator_model });
  }
  if (cfg.selected_controllers && cfg.selected_controllers.length > 0) {
    rows.push({
      label: "Controllers",
      value: cfg.selected_controllers.map((c) => c.replace("::", " ")).join(", "),
    });
  }
  if (cfg.catalog_items && cfg.catalog_items.length > 0) {
    const activeCatalog = cfg.catalog_items.filter((i) => i.quantity > 0);
    if (activeCatalog.length > 0) {
      rows.push({
        label: "Equipment & Options",
        value: activeCatalog.map((i) => `${i.quantity}× ${i.item_name}`).join(", "),
      });
    }
  }

  return rows;
}

function formatMoney(v: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);
}

const QUOTATION_DEFAULTS_KEY = "perf_quotation_defaults";

function loadStoredDefaults(): Partial<QuoteDocumentFields> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(QUOTATION_DEFAULTS_KEY);
    return raw ? (JSON.parse(raw) as Partial<QuoteDocumentFields>) : {};
  } catch {
    return {};
  }
}

function saveStoredDefaults(fields: QuoteDocumentFields): void {
  if (typeof window === "undefined") return;
  try {
    const toStore: Partial<QuoteDocumentFields> = {
      author: fields.author,
      cover_letter: fields.cover_letter,
      quality_commitment: fields.quality_commitment,
      quote_expiry: fields.quote_expiry,
      lead_time: fields.lead_time,
      payment_terms: fields.payment_terms,
      show_line_breakdown: fields.show_line_breakdown,
    };
    window.localStorage.setItem(QUOTATION_DEFAULTS_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore storage errors
  }
}

function mergeDocumentFields(saved?: Partial<QuoteDocumentFields>): QuoteDocumentFields {
  const stored = loadStoredDefaults();
  const hasSavedDoc = Boolean(saved && (saved.author || saved.cover_letter || saved.quote_expiry));
  return {
    author: saved?.author || stored.author || DEFAULT_DOCUMENT_FIELDS.author,
    cover_letter: saved?.cover_letter || stored.cover_letter || DEFAULT_DOCUMENT_FIELDS.cover_letter,
    tech_specs: saved?.tech_specs || "",
    quality_commitment:
      saved?.quality_commitment ||
      stored.quality_commitment ||
      DEFAULT_DOCUMENT_FIELDS.quality_commitment,
    quote_expiry: saved?.quote_expiry || stored.quote_expiry || DEFAULT_DOCUMENT_FIELDS.quote_expiry,
    lead_time: saved?.lead_time || stored.lead_time || DEFAULT_DOCUMENT_FIELDS.lead_time,
    payment_terms:
      saved?.payment_terms || stored.payment_terms || DEFAULT_DOCUMENT_FIELDS.payment_terms,
    show_line_breakdown: hasSavedDoc
      ? Boolean(saved?.show_line_breakdown)
      : stored.show_line_breakdown ?? DEFAULT_DOCUMENT_FIELDS.show_line_breakdown,
  };
}

interface QuotationPreviewStudioProps {
  quoteNumber?: string;
  customerName: string;
  projectName: string;
  contactName: string;
  status: string;
  notes: string;
  config: PerformanceQuoteConfig;
  breakdown: PerformanceQuoteBreakdown;
  systems?: SavedPerfQuoteSystem[];
  editingQuote: SavedPerfQuote | null;
  onSaveNew: (payload: SavePerfQuotePayload) => Promise<SavedPerfQuote>;
  onUpdateExisting: (id: string, payload: SavePerfQuotePayload) => Promise<void>;
}

export function QuotationPreviewStudio({
  quoteNumber,
  customerName,
  projectName,
  contactName,
  status,
  notes,
  config,
  breakdown,
  systems,
  editingQuote,
  onSaveNew,
  onUpdateExisting,
}: QuotationPreviewStudioProps) {
  const effectiveSystems: SavedPerfQuoteSystem[] = useMemo(
    () =>
      systems && systems.length > 0
        ? systems
        : [
            {
              sort_order: 1,
              system_name: projectName || "Stainless Steel Vibratory Bowl Feeder",
              quantity: 1,
              config,
              breakdown,
              unit_system_cost: breakdown.total_system_cost,
              unit_quote_price: breakdown.quote_price,
              line_total_price: breakdown.quote_price,
            },
          ],
    [systems, projectName, config, breakdown]
  );

  const totalQuotePrice = effectiveSystems.reduce((sum, s) => sum + s.line_total_price, 0);

  const [client, setClient] = useState(customerName);
  const [title, setTitle] = useState(projectName || "Stainless Steel Vibratory Bowl Feeder");
  const [contact, setContact] = useState(contactName);
  const [docFields, setDocFields] = useState<QuoteDocumentFields>(() =>
    mergeDocumentFields(editingQuote?.document_fields)
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setClient(customerName);
    setTitle(projectName || "Stainless Steel Vibratory Bowl Feeder");
    setContact(contactName);
  }, [customerName, projectName, contactName]);

  useEffect(() => {
    if (editingQuote?.document_fields) {
      setDocFields(mergeDocumentFields(editingQuote.document_fields));
    }
  }, [editingQuote]);

  const updateDocField = useCallback(
    <K extends keyof QuoteDocumentFields>(key: K, value: QuoteDocumentFields[K]) => {
      setFeedback(null);
      setDocFields((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleSaveQuotation = async () => {
    if (!client.trim()) {
      setFeedback("Customer name is required to save.");
      return;
    }
    setSaving(true);
    setFeedback(null);
    const payload: SavePerfQuotePayload = {
      customer_name: client.trim(),
      project_name: title.trim(),
      contact_name: contact.trim(),
      status: status || "draft",
      notes,
      config,
      systems: effectiveSystems.map((s) => ({
        system_name: s.system_name,
        quantity: s.quantity,
        config: s.config,
      })),
      document_fields: docFields,
    };
    try {
      saveStoredDefaults(docFields);
      if (editingQuote) {
        await onUpdateExisting(editingQuote.id, payload);
        setFeedback(`Saved formal quotation for ${editingQuote.quote_number}.`);
      } else {
        const created = await onSaveNew(payload);
        setFeedback(`Saved formal quotation ${created.quote_number}.`);
      }
    } catch (err) {
      console.error("Failed to save quotation:", err);
      setFeedback("Failed to save quotation.");
    } finally {
      setSaving(false);
    }
  };

  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const displayQuoteId = quoteNumber || editingQuote?.quote_number || "DRAFT-QUOTE";

  const handlePrint = useCallback(() => {
    const html = buildFormalQuotePrintHtml({
      quoteId: displayQuoteId,
      dateStr,
      client,
      title,
      contact,
      notes,
      docFields,
      systems: effectiveSystems,
      totalQuotePrice,
    });
    printFormalQuoteDocument(html);
  }, [
    displayQuoteId,
    dateStr,
    client,
    title,
    contact,
    notes,
    docFields,
    effectiveSystems,
    totalQuotePrice,
  ]);

  return (
    <div className={styles.studioLayout}>
      {/* Left: Formal Quotation Editor */}
      <aside className={styles.editorPane}>
        <div className={styles.editorHeader}>
          <h2 className={styles.editorTitle}>Formal Quotation Builder</h2>
          <button type="button" className="vtr-btn" onClick={handlePrint}>
            Print / PDF
          </button>
        </div>

        <div className={styles.field}>
          <label htmlFor="doc-client" className={styles.label}>
            Client / Company
          </label>
          <input
            id="doc-client"
            className={styles.input}
            value={client}
            onChange={(e) => setClient(e.target.value)}
            placeholder="Acme Packaging"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="doc-title" className={styles.label}>
            Proposal Title
          </label>
          <input
            id="doc-title"
            className={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className={styles.row2}>
          <div className={styles.field}>
            <label htmlFor="doc-contact" className={styles.label}>
              Attention / Contact
            </label>
            <input
              id="doc-contact"
              className={styles.input}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Engineering / Purchasing"
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="doc-author" className={styles.label}>
              Prepared By
            </label>
            <input
              id="doc-author"
              className={styles.input}
              value={docFields.author}
              onChange={(e) => updateDocField("author", e.target.value)}
            />
          </div>
        </div>

        <div className={styles.row2}>
          <div className={styles.field}>
            <label htmlFor="doc-expiry" className={styles.label}>
              Quote Expiry
            </label>
            <input
              id="doc-expiry"
              className={styles.input}
              value={docFields.quote_expiry}
              onChange={(e) => updateDocField("quote_expiry", e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="doc-lead-time" className={styles.label}>
              Estimated Lead Time
            </label>
            <input
              id="doc-lead-time"
              className={styles.input}
              value={docFields.lead_time}
              onChange={(e) => updateDocField("lead_time", e.target.value)}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="doc-payment" className={styles.label}>
            Payment Terms
          </label>
          <input
            id="doc-payment"
            className={styles.input}
            value={docFields.payment_terms}
            onChange={(e) => updateDocField("payment_terms", e.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="doc-cover-letter" className={styles.label}>
            Covering Letter
          </label>
          <textarea
            id="doc-cover-letter"
            rows={5}
            className={styles.textarea}
            value={docFields.cover_letter}
            onChange={(e) => updateDocField("cover_letter", e.target.value)}
          />
        </div>

        <div className={styles.field}>
          <div className={styles.labelRow}>
            <label htmlFor="doc-tech-specs" className={styles.label}>
              Application Notes &amp; Scope
            </label>
            <button
              type="button"
              onClick={() => updateDocField("tech_specs", buildTechSpecsFromSystems(effectiveSystems))}
              style={{
                background: "none",
                border: "none",
                color: "var(--vtr-theme-primary)",
                cursor: "pointer",
                fontSize: "0.72rem",
                fontFamily: "var(--font-mono)",
              }}
            >
              Insert Summary from Systems
            </button>
          </div>
          <textarea
            id="doc-tech-specs"
            rows={5}
            className={styles.textarea}
            value={docFields.tech_specs}
            onChange={(e) => updateDocField("tech_specs", e.target.value)}
            placeholder="Optional part orientation, feed rate (PPM), utility requirements, or custom scope notes..."
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="doc-quality" className={styles.label}>
            Quality Commitment
          </label>
          <textarea
            id="doc-quality"
            rows={3}
            className={styles.textarea}
            value={docFields.quality_commitment}
            onChange={(e) => updateDocField("quality_commitment", e.target.value)}
          />
        </div>

        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={docFields.show_line_breakdown}
            onChange={(e) => updateDocField("show_line_breakdown", e.target.checked)}
          />
          Include hours &amp; cost breakdown table per system
        </label>

        {feedback && (
          <div
            role="status"
            style={{
              fontSize: "0.8rem",
              fontFamily: "var(--font-mono)",
              color: "var(--vtr-theme-primary)",
            }}
          >
            {feedback}
          </div>
        )}

        <div className={styles.actions}>
          <button
            type="button"
            className="vtr-btn"
            style={{ flex: 1 }}
            disabled={saving}
            onClick={handleSaveQuotation}
          >
            {saving ? "Saving..." : editingQuote ? "Update Quotation" : "Save Quotation"}
          </button>
        </div>
      </aside>

      {/* Right: Live 5-Page Document Preview */}
      <div className={styles.previewPane} aria-label="Live Formal Quotation Preview">
        <div className={`${styles.previewToolbar} no-print`}>
          <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
            LIVE QUOTATION PREVIEW • 5 PAGES (US LETTER)
          </span>
          <button
            type="button"
            className="vtr-btn"
            onClick={handlePrint}
          >
            Print / Save PDF
          </button>
        </div>

        {/* PAGE 1: COVER PAGE */}
        <article className={`${styles.documentPage} ${styles.coverPage}`}>
          <div className={styles.brandBar}>
            <div>
              <div className={styles.brandName}>Performance Feeders</div>
              <div className={styles.brandSub}>Global Feeders Group • Stainless Steel Vibratory Bowls</div>
            </div>
            <div style={{ textAlign: "right", fontSize: "0.8rem", color: "#475569" }}>
              <strong>Quote #:</strong> {displayQuoteId}
              <br />
              <strong>Date:</strong> {dateStr}
            </div>
          </div>

          <div className={styles.coverHero}>
            <div className={styles.coverKicker}>Technical Proposal &amp; Formal Quotation</div>
            <h1 className={styles.coverTitle}>
              {title || "Stainless Steel Vibratory Bowl Feeder"}
            </h1>
            <div className={styles.coverClientBox}>
              <div>
                <strong>Prepared For:</strong> {client || "[Client Name]"}
              </div>
              {contact && (
                <div>
                  <strong>Attention:</strong> {contact}
                </div>
              )}
              <div>
                <strong>Systems Quoted:</strong> {effectiveSystems.length}
              </div>
              <div>
                <strong>Quoted Investment:</strong> {formatMoney(totalQuotePrice)} USD
              </div>
            </div>
          </div>

          <div className={styles.pageFooter}>
            <div>
              <strong>Prepared By:</strong> {docFields.author || "Performance Feeders Sales"}
              <br />
              <strong>Valid For:</strong> {docFields.quote_expiry}
            </div>
            <div style={{ textAlign: "right" }}>
              <strong>Quote #:</strong> {displayQuoteId}
              <br />
              Page 1 of 5
            </div>
          </div>
        </article>

        {/* PAGE 2: COVERING LETTER */}
        <article className={styles.documentPage}>
          <div>
            <div className={styles.pageHeader}>
              <div>
                <strong>Performance Feeders (GFG)</strong>
                <br />
                Stainless Steel Vibratory Feeding Division
              </div>
              <div style={{ textAlign: "right" }}>
                DATE: {dateStr}
                <br />
                Quote #: {displayQuoteId}
              </div>
            </div>

            <div style={{ marginBottom: "1.25rem", fontSize: "0.9rem", lineHeight: 1.5 }}>
              <strong>To:</strong> {client || "[Client Name]"}
              <br />
              <strong>Attn:</strong> {contact || "Project Management & Engineering"}
            </div>

            <h2 className={styles.sectionHeading}>Subject: Technical Proposal &amp; Quotation</h2>

            <p className={styles.letterBody}>Dear {contact || "Team"},</p>
            <div className={styles.letterBody}>{docFields.cover_letter}</div>

            <p className={styles.letterBody} style={{ marginTop: "1.5rem" }}>
              Sincerely,
              <br />
              <strong>{docFields.author || "Performance Feeders Sales Team"}</strong>
            </p>
          </div>

          <div className={styles.pageFooter}>
            <div>Quote #: {displayQuoteId}</div>
            <div>Page 2 of 5</div>
          </div>
        </article>

        {/* PAGE 3: COMMERCIAL QUOTATION */}
        <article className={styles.documentPage}>
          <div>
            <div className={styles.pageHeader}>
              <div>
                <strong>Section 1: Commercial Quotation &amp; Pricing Summary</strong>
              </div>
              <div>Quote #: {displayQuoteId}</div>
            </div>

            <table className={styles.commercialTable}>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>System Description</th>
                  <th style={{ textAlign: "right" }}>Qty</th>
                  <th style={{ textAlign: "right" }}>Unit Price</th>
                  <th style={{ textAlign: "right" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {effectiveSystems.map((sys, idx) => (
                  <tr key={`${sys.system_name}-${idx}`}>
                    <td>{idx + 1}</td>
                    <td>
                      <strong>{sys.system_name}</strong>
                    </td>
                    <td style={{ textAlign: "right" }}>{sys.quantity}</td>
                    <td style={{ textAlign: "right" }}>{formatMoney(sys.unit_quote_price)}</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>
                      {formatMoney(sys.line_total_price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className={styles.totalHighlight}>
              <span style={{ fontSize: "1rem", fontWeight: 600 }}>
                Total Quoted Investment (USD)
              </span>
              <span style={{ fontSize: "1.45rem", fontWeight: 800 }}>
                {formatMoney(totalQuotePrice)}
              </span>
            </div>

            <div className={styles.termsGrid}>
              <div className={styles.termCard}>
                <div className={styles.termLabel}>Validity</div>
                <div>{docFields.quote_expiry}</div>
              </div>
              <div className={styles.termCard}>
                <div className={styles.termLabel}>Lead Time</div>
                <div>{docFields.lead_time}</div>
              </div>
              <div className={styles.termCard}>
                <div className={styles.termLabel}>Payment Terms</div>
                <div>{docFields.payment_terms}</div>
              </div>
            </div>

            {notes && (
              <div style={{ marginTop: "1.25rem", fontSize: "0.875rem", color: "#334155" }}>
                <strong>Additional Notes:</strong> {notes}
              </div>
            )}
          </div>

          <div className={styles.pageFooter}>
            <div>Quote #: {displayQuoteId}</div>
            <div>Page 3 of 5</div>
          </div>
        </article>

        {/* PAGE 4: DETAILED SYSTEM BUILD BREAKDOWN */}
        <article className={styles.documentPage}>
          <div>
            <div className={styles.pageHeader}>
              <div>
                <strong>Section 2: Detailed System Build Breakdown</strong>
              </div>
              <div>Quote #: {displayQuoteId}</div>
            </div>

            {effectiveSystems.map((sys, idx) => {
              const buildDetails = getSystemBuildDetails(sys.config);
              const nonZeroItems = (sys.breakdown?.line_items || []).filter(
                (it) => it.total_cost > 0 || it.hours > 0
              );

              return (
                <div key={`breakdown-${sys.system_name}-${idx}`} className={styles.systemBreakdownCard}>
                  <div className={styles.systemBreakdownHeader}>
                    <div className={styles.systemBreakdownTitle}>
                      Item {idx + 1}: {sys.system_name}
                    </div>
                    <div className={styles.systemBreakdownMeta}>
                      Qty {sys.quantity} × {formatMoney(sys.unit_quote_price)} ={" "}
                      {formatMoney(sys.line_total_price)}
                    </div>
                  </div>

                  <div className={styles.buildSpecList}>
                    {buildDetails.map((detail) => (
                      <div key={detail.label} className={styles.buildSpecRow}>
                        <span className={styles.buildSpecLabel}>{detail.label}:</span>
                        <span>{detail.value}</span>
                      </div>
                    ))}
                  </div>

                  {docFields.show_line_breakdown && nonZeroItems.length > 0 && (
                    <table className={styles.breakdownSubTable}>
                      <thead>
                        <tr>
                          <th>Build Category</th>
                          <th style={{ textAlign: "right" }}>Hours</th>
                          <th style={{ textAlign: "right" }}>Material</th>
                          <th style={{ textAlign: "right" }}>System Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {nonZeroItems.map((it) => (
                          <tr key={it.category}>
                            <td>{it.category}</td>
                            <td style={{ textAlign: "right" }}>{it.hours}</td>
                            <td style={{ textAlign: "right" }}>{formatMoney(it.material_cost)}</td>
                            <td style={{ textAlign: "right", fontWeight: 600 }}>
                              {formatMoney(it.total_cost)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              );
            })}
          </div>

          <div className={styles.pageFooter}>
            <div>Quote #: {displayQuoteId}</div>
            <div>Page 4 of 5</div>
          </div>
        </article>

        {/* PAGE 5: TECHNICAL SPECIFICATIONS & QUALITY COMMITMENT */}
        <article className={styles.documentPage}>
          <div>
            <div className={styles.pageHeader}>
              <div>
                <strong>Section 3: Engineering Specifications &amp; Commitments</strong>
              </div>
              <div>Quote #: {displayQuoteId}</div>
            </div>

            {docFields.tech_specs.trim() && (
              <div style={{ marginBottom: "1.5rem" }}>
                <h2 className={styles.sectionHeading}>3.1 Application Notes &amp; Engineering Scope</h2>
                <div className={styles.specsBlock}>{docFields.tech_specs}</div>
              </div>
            )}

            <div style={{ marginBottom: "1.5rem" }}>
              <h2 className={styles.sectionHeading}>
                {docFields.tech_specs.trim() ? "3.2" : "3.1"} Factory Acceptance Testing (FAT)
              </h2>
              <p className={styles.letterBody}>
                All Performance Feeders systems undergo Factory Acceptance Testing prior to shipment
                to verify feed rate stability, orientation accuracy, and drive unit performance.
              </p>
            </div>

            <div>
              <h2 className={styles.sectionHeading}>
                {docFields.tech_specs.trim() ? "3.3" : "3.2"} Quality Commitment
              </h2>
              <p className={styles.letterBody}>{docFields.quality_commitment}</p>
            </div>
          </div>

          <div className={styles.confidentialFooter}>
            <div>***** CONFIDENTIAL *****</div>
            <div>Performance Feeders • A Global Feeders Group (GFG) Company</div>
            <div>
              Quote #: {displayQuoteId} • Page 5 of 5
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
