"use client";

import { useState, useCallback, useMemo } from 'react';

import { fetchApi } from '../../lib/api';
import { useDashboardData } from '../../hooks/useDashboardData';
import Link from 'next/link';
import styles from './page.module.css';

import { DefectModal } from '../../components/DefectModal';
import { IssueModal } from '../../components/IssueModal';
import { MachineCard } from '../../components/MachineCard';
import { ProjectCard } from '../../components/ProjectCard';
import { Authorize } from '../../components/Authorize';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { SalesOrder, Machine, DefectSummary } from "../../types";
import { ACTIVE_DEPARTMENTS } from '../../lib/departments';
import { useAppHotkeys } from '../../hooks/useAppHotkeys';

export default function Home() {
  const { orders, machines, defectSummaries, projectSummaries, loading } = useDashboardData();
  const [selectedMachineDept, setSelectedMachineDept] = useState<{ machineId: string, dept: string } | null>(null);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [deletingMachineId, setDeletingMachineId] = useState<string | null>(null);

  useAppHotkeys('c', (e) => {
    e.preventDefault();
    setIsIssueModalOpen(true);
  });

  const handleDeleteMachine = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDeletingMachineId(id);
  }, []);

  const confirmDeleteMachine = useCallback(async () => {
    if (!deletingMachineId) return;
    try {
      await fetchApi(`machines/${deletingMachineId}`, { method: 'DELETE' });
    } catch (err) {
      console.error("Failed to delete machine:", err);
    } finally {
      setDeletingMachineId(null);
    }
  }, [deletingMachineId]);

  const handleSelectDept = useCallback((machineId: string, dept: string) => {
    setSelectedMachineDept({ machineId, dept });
  }, []);

  const machinesByOrderId = useMemo(() => {
    const map = new Map<string, Machine[]>();
    for (const m of machines) {
      if (!m.sales_order_id) continue;
      const list = map.get(m.sales_order_id) || [];
      list.push(m);
      map.set(m.sales_order_id, list);
    }
    return map;
  }, [machines]);

  const summariesByOrderId = useMemo(() => {
    const map = new Map<string, typeof projectSummaries[0]>();
    for (const s of projectSummaries) {
      map.set(s.sales_order_id, s);
    }
    return map;
  }, [projectSummaries]);

  const emptyMachinesList: Machine[] = useMemo(() => [], []);

  return (
    <main className={styles.main}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-primary)' }}>Active Pipeline</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Authorize roles={['admin', 'manager', 'sales', 'supervisor']}>
            <Link href="/reports" className="vtr-btn vtr-btn-secondary">Weekly Report</Link>
            <Link href="/kickoff" className="vtr-btn">Project Configuration</Link>
          </Authorize>
          <button 
            className="vtr-btn" 
            onClick={() => setIsIssueModalOpen(true)} 
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.2 }}
          >
            <span>+ ADD ISSUE</span>
            <span style={{ fontSize: '0.65rem', opacity: 0.7, textTransform: 'none' }}>(Press &apos;C&apos;)</span>
          </button>
        </div>
      </div>

      <section style={{ display: 'flex', flexDirection: 'column', gap: '2rem', width: '100%' }}>
        {loading ? (
          <div className={styles.loading}>Syncing relational data...</div>
        ) : orders.length === 0 ? (
          <div className={styles.empty}>No active projects in production.</div>
        ) : (
          orders.map(order => {
            const orderMachines = machinesByOrderId.get(order.id) || emptyMachinesList;
            const projectSummary = summariesByOrderId.get(order.id);

            return (
              <ProjectCard
                key={order.id}
                order={order}
                orderMachines={orderMachines}
                projectSummary={projectSummary}
                defectSummaries={defectSummaries}
                onDeleteMachine={handleDeleteMachine}
                onSelectDept={handleSelectDept}
              />
            );
          })
        )}
      </section>

      {selectedMachineDept && (
        <DefectModal
          machineId={selectedMachineDept.machineId}
          department={selectedMachineDept.dept}
          machineName={
            (() => {
              const m = machines.find(m => m.id === selectedMachineDept.machineId);
              return m ? `${m.order_number} ${m.model_type}` : "";
            })()
          }
          onClose={() => setSelectedMachineDept(null)}
        />
      )}

      <IssueModal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        editingDefect={null}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingMachineId)}
        title="Delete Project / Machine"
        message="Are you sure you want to permanently delete this project? All associated tasks, parts, and issues will be lost."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={confirmDeleteMachine}
        onCancel={() => setDeletingMachineId(null)}
      />
    </main>
  );
}
