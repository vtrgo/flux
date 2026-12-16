"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import styles from "./PricingMatrixGrid.module.css";
import { PerfPricingRow, PerfTableDef } from "../../types";

interface PricingMatrixGridProps {
  tableDef: PerfTableDef;
  rows: PerfPricingRow[];
  onSave: (tableName: string, updatedRows: PerfPricingRow[]) => Promise<void>;
}

function getRowKey(row: PerfPricingRow, keyColumns: string[]): string {
  return keyColumns.map((k) => String(row[k] ?? "")).join("::");
}

export function PricingMatrixGrid({ tableDef, rows, onSave }: PricingMatrixGridProps) {
  const [draftRows, setDraftRows] = useState<PerfPricingRow[]>(rows);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    setDraftRows(rows);
  }, [rows]);

  const originalByKey = useMemo(() => {
    const map = new Map<string, PerfPricingRow>();
    for (const row of rows) {
      map.set(getRowKey(row, tableDef.keyColumns), row);
    }
    return map;
  }, [rows, tableDef.keyColumns]);

  const dirtyCells = useMemo(() => {
    const dirty = new Set<string>();
    for (const draft of draftRows) {
      const rKey = getRowKey(draft, tableDef.keyColumns);
      const orig = originalByKey.get(rKey);
      if (!orig) continue;
      for (const col of tableDef.columns) {
        if (col.format === "key") continue;
        if (Number(draft[col.key]) !== Number(orig[col.key])) {
          dirty.add(`${rKey}::${col.key}`);
        }
      }
    }
    return dirty;
  }, [draftRows, originalByKey, tableDef]);

  const modifiedRows = useMemo(() => {
    return draftRows.filter((draft) => {
      const rKey = getRowKey(draft, tableDef.keyColumns);
      const orig = originalByKey.get(rKey);
      if (!orig) return false;
      return tableDef.columns.some(
        (col) => col.format !== "key" && Number(draft[col.key]) !== Number(orig[col.key])
      );
    });
  }, [draftRows, originalByKey, tableDef]);

  const handleCellChange = useCallback(
    (rowKey: string, colKey: string, rawValue: string) => {
      const parsed = rawValue === "" ? 0 : Number(rawValue);
      if (Number.isNaN(parsed) || parsed < 0) return;

      setSaveError(null);
      setSaveSuccess(null);
      setDraftRows((prev) =>
        prev.map((row) =>
          getRowKey(row, tableDef.keyColumns) === rowKey
            ? { ...row, [colKey]: parsed }
            : row
        )
      );
    },
    [tableDef.keyColumns]
  );

  const handleDiscard = useCallback(() => {
    setDraftRows(rows);
    setSaveError(null);
    setSaveSuccess(null);
  }, [rows]);

  const handleSave = async () => {
    if (modifiedRows.length === 0) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      await onSave(tableDef.tableName, modifiedRows);
      setSaveSuccess(`Saved ${modifiedRows.length} row(s).`);
    } catch (err) {
      console.error("Failed to save pricing table:", err);
      setSaveError("Failed to save changes. Check values and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2 className={styles.title}>{tableDef.title}</h2>
          <p className={styles.description}>{tableDef.description}</p>
        </div>

        {dirtyCells.size > 0 && (
          <div className={styles.dirtyActions}>
            <span className={styles.dirtyCount}>
              {dirtyCells.size} unsaved {dirtyCells.size === 1 ? "cell" : "cells"}
            </span>
            <button
              type="button"
              className="vtr-btn vtr-btn-secondary"
              onClick={handleDiscard}
              disabled={saving}
            >
              Discard
            </button>
            <button
              type="button"
              className="vtr-btn"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}
      </div>

      {saveError && (
        <div role="alert" className={styles.errorMessage}>
          {saveError}
        </div>
      )}
      {saveSuccess && (
        <div role="status" className={styles.statusMessage}>
          {saveSuccess}
        </div>
      )}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {tableDef.columns.map((col) => (
                <th key={col.key} className={styles.th}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {draftRows.map((row) => {
              const rowKey = getRowKey(row, tableDef.keyColumns);
              return (
                <tr key={rowKey}>
                  {tableDef.columns.map((col) => {
                    if (col.format === "key") {
                      return (
                        <td key={col.key} className={`${styles.td} ${styles.keyCell}`}>
                          {row[col.key]}
                        </td>
                      );
                    }

                    const isDirty = dirtyCells.has(`${rowKey}::${col.key}`);
                    return (
                      <td key={col.key} className={styles.td}>
                        <div className={styles.cellInputWrap}>
                          {col.format === "currency" && (
                            <span className={styles.prefix}>$</span>
                          )}
                          <input
                            type="number"
                            min="0"
                            step="any"
                            aria-label={`${rowKey} ${col.label}`}
                            className={`${styles.numInput} ${
                              isDirty ? styles.numInputDirty : ""
                            }`}
                            value={row[col.key] ?? 0}
                            onChange={(e) =>
                              handleCellChange(rowKey, col.key, e.target.value)
                            }
                          />
                          {col.format === "hours" && (
                            <span className={styles.prefix}>h</span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
