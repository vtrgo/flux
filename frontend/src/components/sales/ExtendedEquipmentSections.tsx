"use client";

import React, { useMemo } from "react";
import styles from "./QuoteCalculator.module.css";
import {
  PerfCatalogSelection,
  PerfPricingMatrix,
  PerformanceQuoteConfig,
} from "../../types";

interface ExtendedEquipmentSectionsProps {
  matrix: PerfPricingMatrix;
  config: PerformanceQuoteConfig;
  updateField: <K extends keyof PerformanceQuoteConfig>(
    key: K,
    value: PerformanceQuoteConfig[K]
  ) => void;
}

const HOPPER_CAPACITIES = [
  { key: "cu_ft_025", label: "1/4 cu. ft." },
  { key: "cu_ft_050", label: "1/2 cu. ft." },
  { key: "cu_ft_100", label: "1 cu. ft." },
  { key: "cu_ft_200", label: "2 cu. ft." },
  { key: "cu_ft_300", label: "3 cu. ft." },
  { key: "cu_ft_500", label: "5 cu. ft." },
];

const CATALOG_CATEGORIES = [
  { key: "packaged_hopper", label: "Packaged Conveyor Hoppers" },
  { key: "step_feeder", label: "Step Feeders" },
  { key: "sensor_coil", label: "Sensors & Vibratory Coils" },
  { key: "mechanism", label: "Escapements, Shuttles & Mechanisms" },
  { key: "table_hardware", label: "Legs, Castors, Pads & Hardware" },
  { key: "vision_system", label: "Vision Systems (Keyence / Cognex)" },
];

export function ExtendedEquipmentSections({
  matrix,
  config,
  updateField,
}: ExtendedEquipmentSectionsProps) {
  const hopperTypes = useMemo(
    () =>
      (matrix.perf_hopper_pricing || [])
        .filter((r) => r.category === "hopper")
        .map((r) => String(r.item_name)),
    [matrix]
  );

  const hopperAccessoryOptions = useMemo(
    () =>
      (matrix.perf_hopper_pricing || [])
        .filter((r) => r.category === "accessory")
        .map((r) => String(r.item_name)),
    [matrix]
  );

  const hoppmannModels = useMemo(
    () => (matrix.perf_hoppmann_prefeeders || []).map((r) => String(r.model_name)),
    [matrix]
  );

  const elevatorCapacities = useMemo(
    () => (matrix.perf_vertical_elevators || []).map((r) => String(r.capacity)),
    [matrix]
  );

  const springModels = useMemo(
    () => (matrix.perf_spring_separators || []).map((r) => String(r.model_name)),
    [matrix]
  );

  const controllerOptions = useMemo(
    () =>
      (matrix.perf_controllers || []).map((r) => ({
        key: `${r.brand}::${r.model_name}`,
        label: `[${r.brand}] ${r.model_name} ($${Number(r.price).toLocaleString()})`,
      })),
    [matrix]
  );

  const catalogByCategory = useMemo(() => {
    const map = new Map<string, { item_name: string; price: number }[]>();
    for (const r of matrix.perf_catalog_items || []) {
      const cat = String(r.category);
      const list = map.get(cat) || [];
      list.push({ item_name: String(r.item_name), price: Number(r.price) });
      map.set(cat, list);
    }
    return map;
  }, [matrix]);

  const toggleHopperAcc = (name: string, checked: boolean) => {
    const prev = config.hopper_accessories || [];
    updateField(
      "hopper_accessories",
      checked ? [...prev, name] : prev.filter((x) => x !== name)
    );
  };

  const toggleController = (key: string, checked: boolean) => {
    const prev = config.selected_controllers || [];
    updateField(
      "selected_controllers",
      checked ? [...prev, key] : prev.filter((x) => x !== key)
    );
  };

  const getCatalogQty = (category: string, itemName: string): number => {
    const found = (config.catalog_items || []).find(
      (c) => c.category === category && c.item_name === itemName
    );
    return found ? found.quantity : 0;
  };

  const setCatalogQty = (category: string, itemName: string, qty: number) => {
    const cleanQty = Math.max(0, qty || 0);
    const prev = (config.catalog_items || []).filter(
      (c) => !(c.category === category && c.item_name === itemName)
    );
    const next: PerfCatalogSelection[] =
      cleanQty > 0
        ? [...prev, { category, item_name: itemName, quantity: cleanQty }]
        : prev;
    updateField("catalog_items", next);
  };

  return (
    <>
      {/* Hoppers, Hoppmann Prefeeders & Vertical Elevators */}
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Hoppers, Prefeeders &amp; Elevators</h2>
        <div className={styles.grid}>
          <div className={styles.field}>
            <label htmlFor="cfg-hopper-type" className={styles.label}>
              Auxiliary Hopper
            </label>
            <select
              id="cfg-hopper-type"
              className={styles.input}
              value={config.hopper_type || "None"}
              onChange={(e) => updateField("hopper_type", e.target.value)}
            >
              <option value="None">None</option>
              {hopperTypes.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="cfg-hopper-cap" className={styles.label}>
              Hopper Capacity
            </label>
            <select
              id="cfg-hopper-cap"
              className={styles.input}
              value={config.hopper_capacity || "cu_ft_100"}
              onChange={(e) => updateField("hopper_capacity", e.target.value)}
            >
              {HOPPER_CAPACITIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hopperAccessoryOptions.length > 0 && (
          <div className={styles.checkboxGrid} style={{ marginBottom: "1rem" }}>
            {hopperAccessoryOptions.map((acc) => (
              <label key={acc} className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={(config.hopper_accessories || []).includes(acc)}
                  onChange={(e) => toggleHopperAcc(acc, e.target.checked)}
                />
                {acc}
              </label>
            ))}
          </div>
        )}

        <div className={styles.grid}>
          <div className={styles.field}>
            <label htmlFor="cfg-hoppmann-model" className={styles.label}>
              Hoppmann Prefeeder
            </label>
            <select
              id="cfg-hoppmann-model"
              className={styles.input}
              value={config.hoppmann_model || "None"}
              onChange={(e) => updateField("hoppmann_model", e.target.value)}
            >
              <option value="None">None</option>
              {hoppmannModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="cfg-hoppmann-ext" className={styles.label}>
              Hoppmann Extension
            </label>
            <select
              id="cfg-hoppmann-ext"
              className={styles.input}
              value={config.hoppmann_extension || "None"}
              onChange={(e) => updateField("hoppmann_extension", e.target.value)}
            >
              <option value="None">None</option>
              <option value='18"'>18&quot;</option>
              <option value='24"'>24&quot;</option>
              <option value='36"'>36&quot;</option>
              <option value='54"'>54&quot;</option>
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="cfg-elev-cap" className={styles.label}>
              PF Vertical Elevator
            </label>
            <select
              id="cfg-elev-cap"
              className={styles.input}
              value={config.elevator_capacity || "None"}
              onChange={(e) => updateField("elevator_capacity", e.target.value)}
            >
              <option value="None">None</option>
              {elevatorCapacities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="cfg-elev-level" className={styles.label}>
              Elevator Leveling
            </label>
            <select
              id="cfg-elev-level"
              className={styles.input}
              value={config.elevator_leveling || "None"}
              onChange={(e) => updateField("elevator_leveling", e.target.value)}
            >
              <option value="None">None</option>
              <option value="Leveling 1">Leveling 1</option>
              <option value="Leveling 2">Leveling 2</option>
            </select>
          </div>
        </div>

        <div className={styles.checkboxGrid}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.hoppmann_cleats_cover)}
              onChange={(e) => updateField("hoppmann_cleats_cover", e.target.checked)}
            />
            Hoppmann Cleats Cover
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.hoppmann_bin_cover)}
              onChange={(e) => updateField("hoppmann_bin_cover", e.target.checked)}
            />
            Hoppmann Bin Cover
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.elevator_low_bin)}
              onChange={(e) => updateField("elevator_low_bin", e.target.checked)}
            />
            Elevator Low Bin
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.elevator_polycarb)}
              onChange={(e) => updateField("elevator_polycarb", e.target.checked)}
            />
            Elevator Polycarb
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.elevator_ss_bearing)}
              onChange={(e) => updateField("elevator_ss_bearing", e.target.checked)}
            />
            Elevator SS Bearing
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.elevator_electro_polish)}
              onChange={(e) => updateField("elevator_electro_polish", e.target.checked)}
            />
            Elevator Electro-Polish
          </label>
        </div>
      </section>

      {/* Sound Enclosures & Common Base Plates */}
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Sound Enclosures &amp; Common Base Plates</h2>
        <div className={styles.grid}>
          <div className={styles.field}>
            <label htmlFor="cfg-enc-style" className={styles.label}>
              Sound Enclosure Style
            </label>
            <select
              id="cfg-enc-style"
              className={styles.input}
              value={config.enclosure_style || "None"}
              onChange={(e) => updateField("enclosure_style", e.target.value)}
            >
              <option value="None">None</option>
              <option value="Standard Foam">Standard Foam</option>
              <option value="Double Panel">Double Panel w/ Bottom Seal</option>
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="cfg-cbp-style" className={styles.label}>
              Common Base Plate (CBP)
            </label>
            <select
              id="cfg-cbp-style"
              className={styles.input}
              value={config.cbp_style || "None"}
              onChange={(e) => updateField("cbp_style", e.target.value)}
            >
              <option value="None">None</option>
              <option value="Bowl with Gravity Track">Bowl with Gravity Track</option>
              <option value="Bowl with Inline or Hopper">Bowl with Inline or Hopper</option>
              <option value="Bowl with Inline and Hopper">Bowl with Inline and Hopper</option>
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="cfg-cbp-blanchard" className={styles.label}>
              Blanchard Grind Adder
            </label>
            <select
              id="cfg-cbp-blanchard"
              className={styles.input}
              value={config.cbp_blanchard_style || "None"}
              onChange={(e) => updateField("cbp_blanchard_style", e.target.value)}
            >
              <option value="None">None</option>
              <option value="Inline or Hopper">Inline or Hopper</option>
              <option value="Inline and Hopper">Inline and Hopper</option>
            </select>
          </div>
        </div>
        <div className={styles.checkboxGrid}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.enclosure_sealed_foam)}
              onChange={(e) => updateField("enclosure_sealed_foam", e.target.checked)}
            />
            Sealed Edge Foam Adder
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.enclosure_hinged_dust_cover)}
              onChange={(e) => updateField("enclosure_hinged_dust_cover", e.target.checked)}
            />
            Hinged Dust Cover
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.enclosure_diamond_plate)}
              onChange={(e) => updateField("enclosure_diamond_plate", e.target.checked)}
            />
            Diamond Plate (+10 hrs)
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.enclosure_elevator_adder)}
              onChange={(e) => updateField("enclosure_elevator_adder", e.target.checked)}
            />
            Elevator Chuting (+10 hrs)
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.cbp_end_stop_adder)}
              onChange={(e) => updateField("cbp_end_stop_adder", e.target.checked)}
            />
            CBP End Stop / Mechanism Adder
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.cbp_ispm_crate)}
              onChange={(e) => updateField("cbp_ispm_crate", e.target.checked)}
            />
            ISPM Crate Est.
          </label>
        </div>
      </section>

      {/* Controllers & Spring Separators */}
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Controllers &amp; Spring Separators</h2>
        <div className={styles.grid} style={{ marginBottom: "1rem" }}>
          <div className={styles.field}>
            <label htmlFor="cfg-spring-model" className={styles.label}>
              Spring Separator
            </label>
            <select
              id="cfg-spring-model"
              className={styles.input}
              value={config.spring_separator_model || "None"}
              onChange={(e) => updateField("spring_separator_model", e.target.value)}
            >
              <option value="None">None</option>
              {springModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className={styles.checkboxGrid} style={{ marginBottom: "1rem" }}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.spring_separator_controller)}
              onChange={(e) => updateField("spring_separator_controller", e.target.checked)}
            />
            Spring Sep. Controller
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.spring_separator_risers)}
              onChange={(e) => updateField("spring_separator_risers", e.target.checked)}
            />
            Spring Sep. Risers
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={Boolean(config.spring_separator_modify_bowl)}
              onChange={(e) => updateField("spring_separator_modify_bowl", e.target.checked)}
            />
            Modify to Bowl
          </label>
        </div>

        <div className={styles.label} style={{ marginBottom: "0.5rem" }}>
          Controllers &amp; Wiring Options
        </div>
        <div
          className={styles.checkboxGrid}
          style={{
            marginTop: 0,
            maxHeight: "220px",
            overflowY: "auto",
            padding: "0.5rem",
            border: "1px solid var(--border-color)",
            borderRadius: "4px",
          }}
        >
          {controllerOptions.map((c) => (
            <label key={c.key} className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={(config.selected_controllers || []).includes(c.key)}
                onChange={(e) => toggleController(c.key, e.target.checked)}
              />
              {c.label}
            </label>
          ))}
        </div>
      </section>

      {/* Mechanisms, Sensors, Hardware & Vision */}
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Mechanisms, Sensors, Hardware &amp; Vision</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {CATALOG_CATEGORIES.map((cat) => {
            const items = catalogByCategory.get(cat.key) || [];
            if (items.length === 0) return null;
            return (
              <div key={cat.key}>
                <div className={styles.label} style={{ marginBottom: "0.4rem" }}>
                  {cat.label}
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "0.5rem",
                  }}
                >
                  {items.map((item) => {
                    const qty = getCatalogQty(cat.key, item.item_name);
                    return (
                      <div
                        key={item.item_name}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.5rem",
                          padding: "0.35rem 0.5rem",
                          background: "var(--bg-primary)",
                          border:
                            qty > 0
                              ? "1px solid var(--vtr-theme-primary)"
                              : "1px solid var(--border-color)",
                          borderRadius: "4px",
                          fontSize: "0.8rem",
                        }}
                      >
                        <span>
                          {item.item_name}{" "}
                          <strong style={{ fontFamily: "var(--font-mono)" }}>
                            (${item.price.toLocaleString()})
                          </strong>
                        </span>
                        <input
                          type="number"
                          min={0}
                          aria-label={`${item.item_name} quantity`}
                          className={styles.input}
                          style={{ width: "62px", padding: "0.25rem 0.4rem", textAlign: "right" }}
                          value={qty}
                          onChange={(e) =>
                            setCatalogQty(cat.key, item.item_name, Number(e.target.value))
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
