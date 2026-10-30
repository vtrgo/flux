"use client";

import { useState, useRef, useCallback, useMemo } from "react";
import { fetchApi } from "../lib/api";
import { useDepartmentIssues } from "../hooks/useDepartmentIssues";
import Link from "next/link";
import styles from "./DepartmentHub.module.css";
import { IssueModal } from "./IssueModal";
import { IssueCardItem } from "./IssueCardItem";
import { FilterButtonGroup } from "./FilterButtonGroup";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { useAppHotkeys } from "../hooks/useAppHotkeys";

import { Defect } from "../types";

interface DepartmentHubProps {
  title: string;
  departmentKey: string;
}

export function DepartmentHub({ title, departmentKey }: DepartmentHubProps) {
  const { issues, loading } = useDepartmentIssues(departmentKey);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDefect, setEditingDefect] = useState<Defect | null>(null);
  const [deletingDefectId, setDeletingDefectId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeSeverity, setActiveSeverity] = useState<string>("All");

  const searchInputRef = useRef<HTMLInputElement>(null);

  const openNewModal = useCallback(() => {
    setEditingDefect(null);
    setIsModalOpen(true);
  }, []);

  useAppHotkeys('/', (e) => {
    e.preventDefault();
    searchInputRef.current?.focus();
  });

  useAppHotkeys('c', (e) => {
    e.preventDefault();
    openNewModal();
  });

  const openEditModal = useCallback((defect: Defect) => {
    setEditingDefect(defect);
    setIsModalOpen(true);
  }, []);

  const handleDelete = useCallback((e: React.MouseEvent, defectId: string) => {
    e.stopPropagation();
    setDeletingDefectId(defectId);
  }, []);

  const confirmDeleteDefect = useCallback(async () => {
    if (!deletingDefectId) return;
    try {
      await fetchApi(`defects/${deletingDefectId}`, { method: 'DELETE' });
    } catch (err) {
      console.error("Failed to delete defect", err);
    } finally {
      setDeletingDefectId(null);
    }
  }, [deletingDefectId]);

  const handleStatusChange = useCallback(async (e: React.MouseEvent, defect: Defect, nextStatus: string) => {
    e.stopPropagation();
    try {
      await fetchApi(`defects/${defect.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus })
      });
    } catch (err) {
      console.error("Failed to update status", err);
    }
  }, []);

  const uniqueSeverities = useMemo(() => {
    return Array.from(new Set(issues.map(d => d.severity))).filter(Boolean);
  }, [issues]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return issues.filter(issue => {
      const matchesSearch = 
        q === "" || 
        issue.description?.toLowerCase().includes(q) ||
        issue.order_number?.toLowerCase().includes(q);
      
      const matchesSeverity = activeSeverity === "All" || issue.severity === activeSeverity;

      return matchesSearch && matchesSeverity;
    });
  }, [issues, searchQuery, activeSeverity]);

  const issuesByMachine = useMemo(() => {
    return filteredIssues.reduce((acc, issue) => {
      if (!acc[issue.machine_id]) {
        acc[issue.machine_id] = { order_number: issue.order_number, issues: [] };
      }
      acc[issue.machine_id].issues.push(issue);
      return acc;
    }, {} as Record<string, { order_number: string, issues: Defect[] }>);
  }, [filteredIssues]);

  if (loading) return <div className={styles.loading}>LOADING {title.toUpperCase()}...</div>;

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title} style={{ color: 'var(--vtr-theme-primary)' }}>{title}</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button className="vtr-btn" onClick={openNewModal} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.2 }}>
            <span>+ ADD ISSUE</span>
            <span style={{ fontSize: '0.65rem', opacity: 0.7, textTransform: 'none' }}>(Press &apos;C&apos;)</span>
          </button>
        </div>
      </header>

      <div className={styles.filters}>
        <input 
          ref={searchInputRef}
          type="text" 
          placeholder="Search description or order..." 
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Escape') setSearchQuery('');
          }}
          className="vtr-input"
          style={{ flex: 1, minWidth: '200px', maxWidth: '300px' }}
        />
        
        {uniqueSeverities.length > 0 && (
          <FilterButtonGroup 
            options={["All", ...uniqueSeverities]} 
            activeOption={activeSeverity} 
            onChange={setActiveSeverity} 
            label="Severity" 
          />
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem', marginBottom: '3rem' }}>
        {Object.entries(issuesByMachine).length === 0 ? (
          <p style={{ color: 'var(--vtr-theme-neutral)', fontFamily: 'var(--font-mono)' }}>No assigned issues.</p>
        ) : Object.entries(issuesByMachine).map(([machineId, group]) => {
          const openF = group.issues.filter(f => f.status === 'open');
          const fixedF = group.issues.filter(f => f.status === 'fixed');
          const verifiedF = group.issues.filter(f => f.status === 'verified');
          
          return (
            <div key={machineId}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <h2 style={{ margin: 0 }}>{group.order_number} <span className={styles.badge}>{group.issues.length}</span></h2>
                <Link href={`/machine?id=${machineId}`} className="vtr-btn vtr-btn-secondary">{group.order_number} Portal →</Link>
              </div>
              <div className={styles.grid}>
                {/* OPEN COLUMN */}
                <section className={styles.column}>
                  <h3>Open Issues <span className={styles.badge}>{openF.length}</span></h3>
                  <div className={styles.list}>
                    {openF.length === 0 ? (
                      <p style={{ color: 'var(--vtr-theme-neutral)', fontFamily: 'var(--font-mono)' }}>No open issues.</p>
                    ) : openF.map(issue => (
                      <IssueCardItem
                        key={issue.id}
                        issue={issue}
                        onCardClick={openEditModal}
                        onStatusChange={handleStatusChange}
                        onDelete={handleDelete}
                      />
                    ))}
                  </div>
                </section>

                {/* FIXED COLUMN */}
                <section className={styles.column}>
                  <h3>Fixed (Pending Sign-off) <span className={styles.badge}>{fixedF.length}</span></h3>
                  <div className={styles.list}>
                    {fixedF.length === 0 ? (
                      <p style={{ color: 'var(--vtr-theme-neutral)', fontFamily: 'var(--font-mono)' }}>No issues pending verification.</p>
                    ) : fixedF.map(issue => (
                      <IssueCardItem
                        key={issue.id}
                        issue={issue}
                        onCardClick={openEditModal}
                        onStatusChange={handleStatusChange}
                        onDelete={handleDelete}
                      />
                    ))}
                  </div>
                </section>

                {/* VERIFIED COLUMN */}
                <section className={styles.column}>
                  <h3>Verified & Cleared <span className={styles.badge}>{verifiedF.length}</span></h3>
                  <div className={styles.list}>
                    {verifiedF.length === 0 ? (
                      <p style={{ color: 'var(--vtr-theme-neutral)', fontFamily: 'var(--font-mono)' }}>No completed issues.</p>
                    ) : verifiedF.map(issue => (
                      <IssueCardItem
                        key={issue.id}
                        issue={issue}
                        onCardClick={openEditModal}
                        onStatusChange={handleStatusChange}
                        onDelete={handleDelete}
                        cardStyle={{ cursor: 'pointer' }}
                      />
                    ))}
                  </div>
                </section>
              </div>
            </div>
          );
        })}
      </div>

      <IssueModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        editingDefect={editingDefect}
        defaultAssignedDept={departmentKey}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingDefectId)}
        title="Delete Department Issue"
        message="Are you sure you want to permanently delete this issue?"
        confirmLabel="Delete"
        variant="danger"
        onConfirm={confirmDeleteDefect}
        onCancel={() => setDeletingDefectId(null)}
      />
    </main>
  );
}
