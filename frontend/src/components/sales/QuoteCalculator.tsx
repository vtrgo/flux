"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import styles from "./QuoteCalculator.module.css";
import {
  PerfPricingMatrix,
  PerformanceQuoteBreakdown,
  PerformanceQuoteConfig,
  SavedPerfQuote,
  SavedPerfQuoteSystem,
} from "../../types";
import { SavePerfQuotePayload } from "../../hooks/usePerfQuotes";
import { ExtendedEquipmentSections } from "./ExtendedEquipmentSections";
import { Modal } from "../ui/Modal";

export const DEFAULT_QUOTE_CONFIG: PerformanceQuoteConfig = {
  bowl_size: '24"',
  application_tier: "Standard",
  tab_mount_option: false,
  round_drive_unit: false,
  round_drive_basic: false,
  round_shrouds: false,

  air_jets_count: 5,
  flow_meter_type: "None",

  coatings: false,
  cascade: false,
  double_bottom: false,
  skirt_1_turn: false,
  skirt_full_track: false,
  perforated_bottom: false,
  perforated_track: false,
  tab_mount: false,
  top_weld_basic: false,

  system_scope: "Bowl Only",
  extra_parts_fed: 0,
  elevator_quoted: true,
  engineering_hours_override: 0,
  inspection_hours_override: 0,
  crating_hours_override: 0,

  electro_polish: false,
  standard_teflon: false,
  polished_double_bottom: false,
  double_bowl_bottom_filled: false,
  perforated_bottom_vacuum_port: false,
  coil_shroud: false,
  purge_gate: false,
  medical_purge_gate: false,

  coating_type: "None",

  vibratory_track_length: "None",
  quick_release_handles: "None",
  track_shroud: "None",
  polish_finish: false,
  no_cbp_purchased: false,

  gravity_track_length: "None",
  gravity_track_orientation: "Straight",

  multi_hardening_length: "None",
  additional_lines_qty: 0,
  hardening_type: "None",
  hardened_lines_qty: 0,

  conveyor_length: "None",
  conveyor_width: "160mm",
  motor_controller: "None",
  stand_type: "None",
  stand_quantity: 0,
  guide_rail_type: "None",

  shop_hourly_rate: 115,
  margin_divisor: 0.74,
};

interface QuoteCalculatorProps {
  matrix: PerfPricingMatrix;
  editingQuote: SavedPerfQuote | null;
  onCalculate: (config: PerformanceQuoteConfig) => Promise<PerformanceQuoteBreakdown>;
  onSaveNew: (payload: SavePerfQuotePayload) => Promise<SavedPerfQuote>;
  onUpdateExisting: (id: string, payload: SavePerfQuotePayload) => Promise<void>;
  onClearEditing: () => void;
  onPrintBreakdown: (meta: {
    quoteNumber?: string;
    customerName: string;
    projectName: string;
    contactName: string;
    notes: string;
    breakdown: PerformanceQuoteBreakdown;
  }) => void;
  onOpenQuotationStudio: (meta: {
    quoteNumber?: string;
    customerName: string;
    projectName: string;
    contactName: string;
    status: string;
    notes: string;
    config: PerformanceQuoteConfig;
    breakdown: PerformanceQuoteBreakdown;
    systems: SavedPerfQuoteSystem[];
  }) => void;
}

function formatMoney(v: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);
}

export function QuoteCalculator({
  matrix,
  editingQuote,
  onCalculate,
  onSaveNew,
  onUpdateExisting,
  onClearEditing,
  onPrintBreakdown,
  onOpenQuotationStudio,
}: QuoteCalculatorProps) {
  const [customerName, setCustomerName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [contactName, setContactName] = useState("");
  const [status, setStatus] = useState("draft");
  const [notes, setNotes] = useState("");
  const [systemName, setSystemName] = useState("");
  const [systemQty, setSystemQty] = useState(1);
  const [systems, setSystems] = useState<SavedPerfQuoteSystem[]>([]);
  const [editingSystemIndex, setEditingSystemIndex] = useState<number | null>(null);
  const [config, setConfig] = useState<PerformanceQuoteConfig>(DEFAULT_QUOTE_CONFIG);
  const loadedQuoteIdRef = useRef<string | null>(null);
  const editingSystemIndexRef = useRef<number | null>(null);

  useEffect(() => {
    editingSystemIndexRef.current = editingSystemIndex;
  }, [editingSystemIndex]);

  const [breakdown, setBreakdown] = useState<PerformanceQuoteBreakdown | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isBreakdownModalOpen, setIsBreakdownModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!editingQuote) {
      loadedQuoteIdRef.current = null;
      return;
    }

    const isSameQuote = loadedQuoteIdRef.current === editingQuote.id;
    loadedQuoteIdRef.current = editingQuote.id;

    setCustomerName(editingQuote.customer_name);
    setProjectName(editingQuote.project_name || "");
    setContactName(editingQuote.contact_name || "");
    setStatus(editingQuote.status || "draft");
    setNotes(editingQuote.notes || "");

    const loadedSystems = editingQuote.systems || [];
    setSystems(loadedSystems);

    if (loadedSystems.length > 0) {
      const targetIdx =
        isSameQuote && editingSystemIndexRef.current !== null
          ? Math.min(editingSystemIndexRef.current, loadedSystems.length - 1)
          : 0;
      const activeSys = loadedSystems[targetIdx];
      setConfig({ ...DEFAULT_QUOTE_CONFIG, ...activeSys.config });
      setSystemName(activeSys.system_name);
      setSystemQty(activeSys.quantity);
      setEditingSystemIndex(targetIdx);
    } else {
      setConfig({ ...DEFAULT_QUOTE_CONFIG, ...editingQuote.config });
      setSystemName("");
      setSystemQty(1);
      setEditingSystemIndex(null);
    }
    if (!isSameQuote) {
      setFeedback(null);
    }
  }, [editingQuote]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setCalculating(true);
      try {
        const res = await onCalculate(config);
        if (active) setBreakdown(res);
      } catch (err) {
        console.error("Failed to calculate quote:", err);
      } finally {
        if (active) setCalculating(false);
      }
    }, 120);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [config, matrix, onCalculate]);

  const bowlSizes = useMemo(
    () => (matrix.perf_bowl_base_pricing || []).map((r) => String(r.bowl_size)),
    [matrix]
  );
  const vibTrackLengths = useMemo(
    () => (matrix.perf_track_vibratory || []).map((r) => String(r.length_up_to)),
    [matrix]
  );
  const gravTrackLengths = useMemo(
    () => (matrix.perf_track_gravity || []).map((r) => String(r.length_up_to)),
    [matrix]
  );
  const multiLengths = useMemo(
    () => (matrix.perf_multiple_hardening || []).map((r) => String(r.length_up_to)),
    [matrix]
  );
  const conveyorLengths = useMemo(
    () => (matrix.perf_center_drives || []).map((r) => String(r.length)),
    [matrix]
  );
  const centerDriveOptions = useMemo(
    () => (matrix.perf_center_drive_options || []).map((r) => String(r.option_name)),
    [matrix]
  );

  const motorOptions = useMemo(
    () => centerDriveOptions.filter((o) => o.toLowerCase().includes("motor")),
    [centerDriveOptions]
  );
  const standOptions = useMemo(
    () => centerDriveOptions.filter((o) => o.toLowerCase().includes("stand")),
    [centerDriveOptions]
  );
  const railOptions = useMemo(
    () => centerDriveOptions.filter((o) => o.toLowerCase().includes("guide rail")),
    [centerDriveOptions]
  );

  const updateField = useCallback(
    <K extends keyof PerformanceQuoteConfig>(key: K, value: PerformanceQuoteConfig[K]) => {
      setFeedback(null);
      setConfig((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleReset = () => {
    setCustomerName("");
    setProjectName("");
    setContactName("");
    setStatus("draft");
    setNotes("");
    setSystemName("");
    setSystemQty(1);
    setSystems([]);
    setEditingSystemIndex(null);
    setConfig(DEFAULT_QUOTE_CONFIG);
    setFeedback(null);
    onClearEditing();
  };

  const buildCurrentSystemItem = useCallback((): SavedPerfQuoteSystem | null => {
    if (!breakdown) return null;
    const label =
      systemName.trim() ||
      (config.bowl_size && config.bowl_size !== "None"
        ? `${config.bowl_size} Vibratory Bowl System`
        : "Feeder System");
    const qty = Math.max(1, systemQty || 1);
    const unitPrice = breakdown.quote_price;
    return {
      system_name: label,
      quantity: qty,
      config,
      breakdown,
      unit_system_cost: breakdown.total_system_cost,
      unit_quote_price: unitPrice,
      line_total_price: Math.round(unitPrice * qty * 100) / 100,
    };
  }, [breakdown, systemName, systemQty, config]);

  const handleAddNewSystem = () => {
    const item = buildCurrentSystemItem();
    if (!item) return;
    setFeedback(null);

    if (editingSystemIndex !== null) {
      // Commit live edits to the currently edited system before starting a new system
      setSystems(effectiveSystems);
      setEditingSystemIndex(null);
      setSystemName("");
      setSystemQty(1);
      setConfig(DEFAULT_QUOTE_CONFIG);
      setFeedback({ type: "success", text: `Updated System #${editingSystemIndex + 1}. Ready to configure next system.` });
    } else {
      setSystems((prev) => [...prev, { ...item, sort_order: prev.length + 1 }]);
      setSystemName("");
      setSystemQty(1);
      setConfig(DEFAULT_QUOTE_CONFIG);
      setFeedback({ type: "success", text: `Added "${item.system_name}" to quote.` });
    }
  };

  const handleSelectSystemForEdit = (idx: number) => {
    const target = effectiveSystems[idx];
    if (!target) return;
    setSystems(effectiveSystems);
    setSystemName(target.system_name);
    setSystemQty(target.quantity);
    setConfig({ ...DEFAULT_QUOTE_CONFIG, ...target.config });
    setEditingSystemIndex(idx);
    setFeedback(null);
  };

  const handleRemoveSystem = (idx: number) => {
    setSystems((prev) => prev.filter((_, i) => i !== idx));
    if (editingSystemIndex === idx) {
      setEditingSystemIndex(null);
      setSystemName("");
      setSystemQty(1);
    } else if (editingSystemIndex !== null && editingSystemIndex > idx) {
      setEditingSystemIndex(editingSystemIndex - 1);
    }
  };

  let currentSystemItem: SavedPerfQuoteSystem | null = null;
  if (breakdown) {
    const label =
      systemName.trim() ||
      (config.bowl_size && config.bowl_size !== "None"
        ? `${config.bowl_size} Vibratory Bowl System`
        : "Feeder System");
    const qty = Math.max(1, systemQty || 1);
    const unitPrice = breakdown.quote_price;
    currentSystemItem = {
      system_name: label,
      quantity: qty,
      config,
      breakdown,
      unit_system_cost: breakdown.total_system_cost,
      unit_quote_price: unitPrice,
      line_total_price: Math.round(unitPrice * qty * 100) / 100,
    };
  }

  const effectiveSystems: SavedPerfQuoteSystem[] =
    systems.length > 0
      ? editingSystemIndex !== null && currentSystemItem && editingSystemIndex < systems.length
        ? systems.map((s, idx) =>
            idx === editingSystemIndex ? { ...currentSystemItem, id: s.id, sort_order: idx + 1 } : s
          )
        : systems
      : currentSystemItem
      ? [currentSystemItem]
      : [];

  const quoteGrandTotal = effectiveSystems.reduce((sum, s) => sum + s.line_total_price, 0);

  const nonZeroLineItems = (breakdown?.line_items || []).filter(
    (it) => it.total_cost > 0 || it.hours > 0
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setFeedback({ type: "error", text: "Customer name is required to save a quote." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    const systemsToSave = effectiveSystems.map((s) => ({
      system_name: s.system_name,
      quantity: s.quantity,
      config: s.config,
    }));
    const payload: SavePerfQuotePayload = {
      customer_name: customerName.trim(),
      project_name: projectName.trim(),
      contact_name: contactName.trim(),
      status,
      notes: notes.trim(),
      config: systemsToSave[0]?.config || config,
      systems: systemsToSave,
      document_fields: editingQuote?.document_fields,
    };

    try {
      if (editingQuote) {
        await onUpdateExisting(editingQuote.id, payload);
        setFeedback({ type: "success", text: `Updated ${editingQuote.quote_number}.` });
      } else {
        const created = await onSaveNew(payload);
        setFeedback({ type: "success", text: `Saved ${created.quote_number}.` });
      }
    } catch (err) {
      console.error("Failed to save quote:", err);
      setFeedback({ type: "error", text: "Failed to save quote. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className={styles.layout}>
      <div className={styles.sections}>
        {/* Customer & Project */}
        <section className={styles.sectionCard}>
          <h2 className={styles.sectionTitle}>
            {editingQuote ? `Editing ${editingQuote.quote_number}` : "Quote Details — Performance Feeders"}
          </h2>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="quote-customer" className={styles.label}>
                Customer Name *
              </label>
              <input
                id="quote-customer"
                required
                className={styles.input}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Acme Packaging"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="quote-project" className={styles.label}>
                Project / Part Description
              </label>
              <input
                id="quote-project"
                className={styles.input}
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder='24" SS Bowl Feeder'
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="quote-contact" className={styles.label}>
                Contact Name
              </label>
              <input
                id="quote-contact"
                className={styles.input}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Jane Doe"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="quote-status" className={styles.label}>
                Status
              </label>
              <select
                id="quote-status"
                className={styles.input}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="accepted">Accepted</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div className={styles.field} style={{ marginTop: "0.75rem" }}>
            <label htmlFor="quote-notes" className={styles.label}>
              Notes
            </label>
            <input
              id="quote-notes"
              className={styles.input}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Lead time, delivery terms, or special instructions"
            />
          </div>
        </section>

        {/* Standard Basic */}
        <section className={styles.sectionCard}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.75rem",
              flexWrap: "wrap",
              marginBottom: "1rem",
            }}
          >
            <h2 className={styles.sectionTitle} style={{ margin: 0 }}>
              {editingSystemIndex !== null
                ? `Editing System #${editingSystemIndex + 1}`
                : "Configure Feeder System"}
            </h2>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.75rem",
                fontWeight: 700,
                padding: "0.25rem 0.65rem",
                borderRadius: "4px",
                border: "1px solid var(--vtr-theme-primary)",
                background: "rgba(245, 166, 35, 0.12)",
                color: "var(--vtr-theme-primary)",
              }}
            >
              {editingSystemIndex !== null
                ? `ACTIVE: SYSTEM #${editingSystemIndex + 1}${systemName ? ` — ${systemName}` : ""}`
                : systems.length > 0
                ? `NEW SYSTEM #${systems.length + 1}`
                : "ACTIVE: SYSTEM #1"}
            </span>
          </div>
          <div className={styles.grid} style={{ marginBottom: "1rem" }}>
            <div className={styles.field}>
              <label htmlFor="cfg-system-name" className={styles.label}>
                System Name / Tag
              </label>
              <input
                id="cfg-system-name"
                className={styles.input}
                value={systemName}
                onChange={(e) => setSystemName(e.target.value)}
                placeholder='e.g. 24" Cap Feeder Bowl'
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-system-qty" className={styles.label}>
                Quantity
              </label>
              <input
                id="cfg-system-qty"
                type="number"
                min={1}
                className={styles.input}
                value={systemQty}
                onChange={(e) => setSystemQty(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          </div>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="cfg-bowl-size" className={styles.label}>
                Bowl Size
              </label>
              <select
                id="cfg-bowl-size"
                className={styles.input}
                value={config.bowl_size}
                onChange={(e) => updateField("bowl_size", e.target.value)}
              >
                <option value="None">None</option>
                {bowlSizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-app-tier" className={styles.label}>
                Application Tier
              </label>
              <select
                id="cfg-app-tier"
                className={styles.input}
                value={config.application_tier}
                onChange={(e) => updateField("application_tier", e.target.value)}
              >
                <option value="Standard">Standard</option>
                <option value="Medical #4 & #3">Medical #4 &amp; #3</option>
                <option value="Medical #1 & #2">Medical #1 &amp; #2</option>
              </select>
            </div>
          </div>
          <div className={styles.checkboxGrid}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={config.tab_mount_option}
                onChange={(e) => updateField("tab_mount_option", e.target.checked)}
              />
              Tab Mount Option
            </label>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={config.round_drive_unit}
                onChange={(e) => updateField("round_drive_unit", e.target.checked)}
              />
              Round Drive Unit
            </label>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={config.round_drive_basic}
                onChange={(e) => updateField("round_drive_basic", e.target.checked)}
              />
              Round Drive Basic
            </label>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={config.round_shrouds}
                onChange={(e) => updateField("round_shrouds", e.target.checked)}
              />
              Round Shrouds
            </label>
          </div>
        </section>

        {/* Air Jets & Pneumatics */}
        <section className={styles.sectionCard}>
          <h2 className={styles.sectionTitle}>Air Jets &amp; Pneumatics</h2>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="cfg-air-jets" className={styles.label}>
                Air Jets Count (0–7)
              </label>
              <input
                id="cfg-air-jets"
                type="number"
                min={0}
                max={7}
                className={styles.input}
                value={config.air_jets_count}
                onChange={(e) =>
                  updateField("air_jets_count", Math.max(0, Math.min(7, Number(e.target.value) || 0)))
                }
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-flow-meter" className={styles.label}>
                Flow Meter Type
              </label>
              <select
                id="cfg-flow-meter"
                className={styles.input}
                value={config.flow_meter_type}
                onChange={(e) => updateField("flow_meter_type", e.target.value)}
              >
                <option value="None">None</option>
                <option value="Dryer Flow Meter">Dryer Flow Meter ($250 ea.)</option>
                <option value="SMC Digital Flow Meter">SMC Digital Flow Meter ($450 ea.)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Special Applications & Standard Labor */}
        <section className={styles.sectionCard}>
          <h2 className={styles.sectionTitle}>Special Applications &amp; Standard Labor</h2>
          <div className={styles.checkboxGrid} style={{ marginTop: 0, marginBottom: "1rem" }}>
            {[
              ["coatings", "Coatings (Adder Hrs)"],
              ["cascade", "Cascade"],
              ["double_bottom", "Double Bottom"],
              ["skirt_1_turn", "Skirt (1 Turn)"],
              ["skirt_full_track", "Skirt (Full Track)"],
              ["perforated_bottom", "Perforated Bottom"],
              ["perforated_track", "Perforated Track"],
              ["tab_mount", "Tab Mount (Adder Hrs)"],
              ["top_weld_basic", "Top Weld Basic"],
            ].map(([key, label]) => (
              <label key={key} className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={Boolean(config[key as keyof PerformanceQuoteConfig])}
                  onChange={(e) =>
                    updateField(key as keyof PerformanceQuoteConfig, e.target.checked as never)
                  }
                />
                {label}
              </label>
            ))}
          </div>

          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="cfg-scope" className={styles.label}>
                System Scope
              </label>
              <select
                id="cfg-scope"
                className={styles.input}
                value={config.system_scope}
                onChange={(e) => updateField("system_scope", e.target.value)}
              >
                <option value="Bowl Only">Bowl Only</option>
                <option value="Bowl With Track">Bowl With Track</option>
                <option value="System">System</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-extra-parts" className={styles.label}>
                Extra Parts Fed
              </label>
              <input
                id="cfg-extra-parts"
                type="number"
                min={0}
                className={styles.input}
                value={config.extra_parts_fed}
                onChange={(e) =>
                  updateField("extra_parts_fed", Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-eng-hrs" className={styles.label}>
                Extra Engineering Hrs
              </label>
              <input
                id="cfg-eng-hrs"
                type="number"
                min={0}
                step="any"
                className={styles.input}
                value={config.engineering_hours_override}
                onChange={(e) =>
                  updateField("engineering_hours_override", Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-insp-hrs" className={styles.label}>
                Extra Inspection Hrs
              </label>
              <input
                id="cfg-insp-hrs"
                type="number"
                min={0}
                step="any"
                className={styles.input}
                value={config.inspection_hours_override}
                onChange={(e) =>
                  updateField("inspection_hours_override", Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-crate-hrs" className={styles.label}>
                Extra Crating Hrs
              </label>
              <input
                id="cfg-crate-hrs"
                type="number"
                min={0}
                step="any"
                className={styles.input}
                value={config.crating_hours_override}
                onChange={(e) =>
                  updateField("crating_hours_override", Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
          </div>

          <div className={styles.checkboxGrid}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={config.elevator_quoted}
                onChange={(e) => updateField("elevator_quoted", e.target.checked)}
              />
              Elevator Quoted? (+2 Crating Hrs)
            </label>
          </div>
        </section>

        {/* Bowl Linings, Accessories & Coatings */}
        <section className={styles.sectionCard}>
          <h2 className={styles.sectionTitle}>Linings, Accessories &amp; Coatings</h2>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="cfg-coating" className={styles.label}>
                Optional Bowl Coating
              </label>
              <select
                id="cfg-coating"
                className={styles.input}
                value={config.coating_type}
                onChange={(e) => updateField("coating_type", e.target.value)}
              >
                <option value="None">None</option>
                <option value="FDA Surlyn">FDA Surlyn</option>
                <option value="Surlyn">Surlyn</option>
                <option value="600SS 100P">600SS 100P</option>
                <option value="100P FDA Teflon">100P FDA Teflon</option>
                <option value="Normac">Normac</option>
                <option value="Keco 600 TCC">Keco 600 TCC</option>
                <option value="Keco 600 SS">Keco 600 SS</option>
                <option value="Urethane Sheet 0.125 Inch">Urethane Sheet 0.125&quot;</option>
                <option value="Urethane Sheet 0.25 Inch">Urethane Sheet 0.25&quot;</option>
              </select>
            </div>
          </div>
          <div className={styles.checkboxGrid}>
            {[
              ["electro_polish", "Electro Polish"],
              ["standard_teflon", "Standard Teflon"],
              ["polished_double_bottom", "Polished Double Bottom"],
              ["double_bowl_bottom_filled", "Double Bowl Bottom Filled"],
              ["perforated_bottom_vacuum_port", "Perf. Bottom w/ Vacuum Port"],
              ["coil_shroud", "Coil Shroud"],
              ["purge_gate", "Purge Gate"],
              ["medical_purge_gate", "Medical Purge Gate"],
            ].map(([key, label]) => (
              <label key={key} className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={Boolean(config[key as keyof PerformanceQuoteConfig])}
                  onChange={(e) =>
                    updateField(key as keyof PerformanceQuoteConfig, e.target.checked as never)
                  }
                />
                {label}
              </label>
            ))}
          </div>
        </section>

        {/* Tracks & Hardening */}
        <section className={styles.sectionCard}>
          <h2 className={styles.sectionTitle}>Tracks &amp; Hardening</h2>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="cfg-vib-track" className={styles.label}>
                Vibratory Track Length
              </label>
              <select
                id="cfg-vib-track"
                className={styles.input}
                value={config.vibratory_track_length}
                onChange={(e) => updateField("vibratory_track_length", e.target.value)}
              >
                <option value="None">None</option>
                {vibTrackLengths.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-qr-handles" className={styles.label}>
                Quick Release Handles
              </label>
              <select
                id="cfg-qr-handles"
                className={styles.input}
                value={config.quick_release_handles}
                onChange={(e) => updateField("quick_release_handles", e.target.value)}
              >
                <option value="None">None</option>
                <option value="Standard">Standard</option>
                <option value="Stainless Steel">Stainless Steel</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-track-shroud" className={styles.label}>
                Track Shroud
              </label>
              <select
                id="cfg-track-shroud"
                className={styles.input}
                value={config.track_shroud}
                onChange={(e) => updateField("track_shroud", e.target.value)}
              >
                <option value="None">None</option>
                <option value="Coil Shroud">Coil Shroud</option>
                <option value="SS Drive Shroud">SS Drive Shroud</option>
              </select>
            </div>
          </div>
          <div className={styles.checkboxGrid} style={{ marginBottom: "1rem" }}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={config.polish_finish}
                onChange={(e) => updateField("polish_finish", e.target.checked)}
              />
              Track Polish Finish
            </label>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={config.no_cbp_purchased}
                onChange={(e) => updateField("no_cbp_purchased", e.target.checked)}
              />
              No CBP Purchased
            </label>
          </div>

          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="cfg-grav-len" className={styles.label}>
                Gravity Track Length
              </label>
              <select
                id="cfg-grav-len"
                className={styles.input}
                value={config.gravity_track_length}
                onChange={(e) => updateField("gravity_track_length", e.target.value)}
              >
                <option value="None">None</option>
                {gravTrackLengths.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-grav-orient" className={styles.label}>
                Gravity Orientation
              </label>
              <select
                id="cfg-grav-orient"
                className={styles.input}
                value={config.gravity_track_orientation}
                onChange={(e) => updateField("gravity_track_orientation", e.target.value)}
              >
                <option value="Straight">Straight</option>
                <option value="Down Angle">Down Angle</option>
                <option value="Tube 1 Line">Tube 1 Line</option>
                <option value="Tube 2 Lines">Tube 2 Lines</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-mh-len" className={styles.label}>
                Multi-Line / Hardening Length
              </label>
              <select
                id="cfg-mh-len"
                className={styles.input}
                value={config.multi_hardening_length}
                onChange={(e) => updateField("multi_hardening_length", e.target.value)}
              >
                <option value="None">None</option>
                {multiLengths.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-addl-lines" className={styles.label}>
                Additional Lines Qty
              </label>
              <input
                id="cfg-addl-lines"
                type="number"
                min={0}
                className={styles.input}
                value={config.additional_lines_qty}
                onChange={(e) =>
                  updateField("additional_lines_qty", Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-harden-type" className={styles.label}>
                Hardening Type
              </label>
              <select
                id="cfg-harden-type"
                className={styles.input}
                value={config.hardening_type}
                onChange={(e) => updateField("hardening_type", e.target.value)}
              >
                <option value="None">None</option>
                <option value="Simple">Simple</option>
                <option value="Complex">Complex</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-harden-qty" className={styles.label}>
                Hardened Lines Qty
              </label>
              <input
                id="cfg-harden-qty"
                type="number"
                min={0}
                className={styles.input}
                value={config.hardened_lines_qty}
                onChange={(e) =>
                  updateField("hardened_lines_qty", Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
          </div>
        </section>

        {/* Center Drive Conveyors & Rates */}
        <ExtendedEquipmentSections
          matrix={matrix}
          config={config}
          updateField={updateField}
        />

        <section className={styles.sectionCard}>
          <h2 className={styles.sectionTitle}>Center Drive Conveyor &amp; Rates</h2>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="cfg-conv-len" className={styles.label}>
                Conveyor Length
              </label>
              <select
                id="cfg-conv-len"
                className={styles.input}
                value={config.conveyor_length}
                onChange={(e) => updateField("conveyor_length", e.target.value)}
              >
                <option value="None">None</option>
                {conveyorLengths.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-conv-width" className={styles.label}>
                Conveyor Width
              </label>
              <select
                id="cfg-conv-width"
                className={styles.input}
                value={config.conveyor_width}
                onChange={(e) => updateField("conveyor_width", e.target.value)}
              >
                <option value="40mm">40mm</option>
                <option value="80mm">80mm</option>
                <option value="120mm">120mm</option>
                <option value="160mm">160mm</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-motor" className={styles.label}>
                Motor &amp; Controller
              </label>
              <select
                id="cfg-motor"
                className={styles.input}
                value={config.motor_controller}
                onChange={(e) => updateField("motor_controller", e.target.value)}
              >
                <option value="None">None</option>
                {motorOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-stand-type" className={styles.label}>
                Stand Type
              </label>
              <select
                id="cfg-stand-type"
                className={styles.input}
                value={config.stand_type}
                onChange={(e) => updateField("stand_type", e.target.value)}
              >
                <option value="None">None</option>
                {standOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-stand-qty" className={styles.label}>
                Stand Quantity
              </label>
              <input
                id="cfg-stand-qty"
                type="number"
                min={0}
                className={styles.input}
                value={config.stand_quantity}
                onChange={(e) =>
                  updateField("stand_quantity", Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-rail-type" className={styles.label}>
                Guide Rail Type
              </label>
              <select
                id="cfg-rail-type"
                className={styles.input}
                value={config.guide_rail_type}
                onChange={(e) => updateField("guide_rail_type", e.target.value)}
              >
                <option value="None">None</option>
                {railOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-rate" className={styles.label}>
                Shop Hourly Rate ($)
              </label>
              <input
                id="cfg-rate"
                type="number"
                min={1}
                step="any"
                className={styles.input}
                value={config.shop_hourly_rate}
                onChange={(e) =>
                  updateField("shop_hourly_rate", Math.max(1, Number(e.target.value) || 115))
                }
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="cfg-margin" className={styles.label}>
                Margin Divisor
              </label>
              <input
                id="cfg-margin"
                type="number"
                min={0.1}
                max={1}
                step="0.01"
                className={styles.input}
                value={config.margin_divisor}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (v > 0 && v <= 1) updateField("margin_divisor", v);
                }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Right Summary Panel (Totals, Subsystems & Actions) */}
      <aside className={styles.summaryPanel}>
        <div className={styles.summaryPinnedTop}>
          <h2 className={styles.summaryTitle}>Quote Summary</h2>

          {breakdown ? (
            <div className={styles.totalsBox}>
              <div className={styles.totalRow}>
                <span>Current System ({breakdown.total_hours} hrs)</span>
                <strong style={{ fontFamily: "var(--font-mono)" }}>
                  {formatMoney(breakdown.quote_price)}
                </strong>
              </div>
              <div className={styles.quotePriceRow}>
                <span>
                  Quote Total ({effectiveSystems.length}{" "}
                  {effectiveSystems.length === 1 ? "System" : "Systems"})
                </span>
                <span>{formatMoney(quoteGrandTotal)}</span>
              </div>
            </div>
          ) : (
            <div style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
              {calculating ? "Calculating..." : "Waiting for calculation..."}
            </div>
          )}

          {breakdown && effectiveSystems.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              <div className={styles.label}>
                Systems in This Quote ({effectiveSystems.length})
              </div>
              <div className={styles.systemsPinnedList}>
                {effectiveSystems.map((sys, idx) => {
                  const isActive =
                    editingSystemIndex === idx || (systems.length === 0 && idx === 0);
                  return (
                    <div
                      key={`${sys.system_name}-${idx}`}
                      style={{
                        background: isActive ? "rgba(245, 166, 35, 0.1)" : "var(--bg-primary)",
                        border: isActive
                          ? "1px solid var(--vtr-theme-primary)"
                          : "1px solid var(--border-color)",
                        borderLeft: isActive
                          ? "4px solid var(--vtr-theme-primary)"
                          : "1px solid var(--border-color)",
                        borderRadius: "4px",
                        padding: "0.45rem 0.6rem",
                        fontSize: "0.78rem",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.45rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <strong>
                            {idx + 1}. {sys.system_name}
                          </strong>
                          {isActive && (
                            <span
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                color: "var(--vtr-theme-primary)",
                              }}
                            >
                              &larr; Active
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            color: "var(--text-secondary)",
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.7rem",
                          }}
                        >
                          Qty {sys.quantity} &times; {formatMoney(sys.unit_quote_price)} ={" "}
                          {formatMoney(sys.line_total_price)}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "0.35rem" }}>
                        {systems.length > 0 && (
                          <>
                            <button
                              type="button"
                              className="vtr-btn vtr-btn-secondary"
                              style={{ padding: "0.2rem 0.45rem", fontSize: "0.72rem" }}
                              onClick={() => handleSelectSystemForEdit(idx)}
                            >
                              {isActive ? "Editing" : "Edit"}
                            </button>
                            <button
                              type="button"
                              className="vtr-btn vtr-btn-secondary"
                              style={{
                                padding: "0.2rem 0.45rem",
                                fontSize: "0.72rem",
                                color: "var(--accent-red)",
                                borderColor: "var(--accent-red)",
                              }}
                              onClick={() => handleRemoveSystem(idx)}
                            >
                              &times;
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className={styles.summaryPinnedBottom}>
          {feedback && (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              style={{
                fontSize: "0.82rem",
                fontFamily: "var(--font-mono)",
                color:
                  feedback.type === "error"
                    ? "var(--accent-red, #ff4d4d)"
                    : "var(--vtr-theme-primary)",
              }}
            >
              {feedback.text}
            </div>
          )}

          <div className={styles.actions}>
            {breakdown && (
              <>
                <button
                  type="button"
                  className="vtr-btn vtr-btn-secondary"
                  onClick={() => setIsBreakdownModalOpen(true)}
                >
                  View Cost Breakdown
                </button>
                <button
                  type="button"
                  className="vtr-btn vtr-btn-secondary"
                  onClick={handleAddNewSystem}
                >
                  + Add System to Quote
                </button>
              </>
            )}
            <button type="submit" className="vtr-btn" disabled={saving}>
              {saving ? "Saving..." : editingQuote ? "Update Saved Quote" : "Save Quote"}
            </button>
            <button
              type="button"
              className="vtr-btn vtr-btn-secondary"
              disabled={!breakdown}
              onClick={() => {
                if (!breakdown) return;
                onOpenQuotationStudio({
                  quoteNumber: editingQuote?.quote_number,
                  customerName: customerName || "Customer",
                  projectName,
                  contactName,
                  status,
                  notes,
                  config,
                  breakdown,
                  systems: effectiveSystems,
                });
              }}
            >
              Build Formal Quotation
            </button>
            <div className={styles.actionRow}>
              <button
                type="button"
                className="vtr-btn vtr-btn-secondary"
                style={{ flex: 1 }}
                disabled={!breakdown}
                onClick={() => {
                  if (!breakdown) return;
                  onPrintBreakdown({
                    quoteNumber: editingQuote?.quote_number,
                    customerName: customerName || "Customer",
                    projectName,
                    contactName,
                    notes,
                    breakdown,
                  });
                }}
              >
                Print Quote
              </button>
              <button
                type="button"
                className="vtr-btn vtr-btn-secondary"
                style={{ flex: 1 }}
                onClick={handleReset}
              >
                {editingQuote ? "New Quote" : "Reset"}
              </button>
            </div>
          </div>
        </div>
      </aside>

      <Modal
        isOpen={isBreakdownModalOpen && Boolean(breakdown)}
        onClose={() => setIsBreakdownModalOpen(false)}
        title="System Cost & Hours Breakdown"
        subtitle={
          editingSystemIndex !== null
            ? `System #${editingSystemIndex + 1}${systemName ? ` — ${systemName}` : ""}`
            : systemName || "Current System Configuration"
        }
        size="md"
      >
        {breakdown && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <table className={styles.summaryTable}>
              <thead>
                <tr>
                  <th>Category</th>
                  <th className={styles.numCell}>Hrs</th>
                  <th className={styles.numCell}>Material</th>
                  <th className={styles.numCell}>Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {nonZeroLineItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{ color: "var(--text-secondary)", padding: "0.75rem 0" }}
                    >
                      No options selected yet.
                    </td>
                  </tr>
                ) : (
                  nonZeroLineItems.map((item) => (
                    <tr key={item.category}>
                      <td>{item.category}</td>
                      <td className={styles.numCell}>{item.hours}</td>
                      <td className={styles.numCell}>{formatMoney(item.material_cost)}</td>
                      <td className={styles.numCell}>
                        <strong>{formatMoney(item.total_cost)}</strong>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className={styles.totalsBox}>
              <div className={styles.totalRow}>
                <span>Total Hours (@ ${breakdown.shop_hourly_rate}/hr)</span>
                <strong style={{ fontFamily: "var(--font-mono)" }}>
                  {breakdown.total_hours} hrs
                </strong>
              </div>
              <div className={styles.totalRow}>
                <span>Total System Cost</span>
                <strong style={{ fontFamily: "var(--font-mono)" }}>
                  {formatMoney(breakdown.total_system_cost)}
                </strong>
              </div>
              <div className={styles.quotePriceRow}>
                <span>Unit Quote Price (÷ {breakdown.margin_divisor})</span>
                <span>{formatMoney(breakdown.quote_price)}</span>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="vtr-btn vtr-btn-secondary"
                onClick={() => setIsBreakdownModalOpen(false)}
              >
                Close (Esc)
              </button>
            </div>
          </div>
        )}
      </Modal>
    </form>
  );
}
