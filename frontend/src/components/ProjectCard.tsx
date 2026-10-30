import React from 'react';
import { SalesOrder, Machine, DefectSummary, ProjectDefectSummary, ProjectReworkSummary } from '../types';
import { MachineCard } from './MachineCard';
import { calculateProjectDaysLate } from '../lib/dateUtils';
import { useDateTime } from '../contexts/DateTimeContext';
import styles from './ProjectCard.module.css';

interface ProjectCardProps {
  order: SalesOrder;
  orderMachines: Machine[];
  projectSummary?: ProjectDefectSummary;
  reworkSummary?: ProjectReworkSummary;
  defectSummaries: DefectSummary[];
  onDeleteMachine: (e: React.MouseEvent, id: string) => void;
  onSelectDept: (machineId: string, dept: string) => void;
}

export const ProjectCard = React.memo(function ProjectCard({
  order,
  orderMachines,
  projectSummary,
  reworkSummary,
  defectSummaries,
  onDeleteMachine,
  onSelectDept
}: ProjectCardProps) {
  const projectTotalOpen = projectSummary?.total_open || 0;
  const projectTotalPending = projectSummary?.total_pending || 0;
  const projectTotalClosed = projectSummary?.total_closed || 0;
  const { timezone } = useDateTime();
  const projectDaysLate = calculateProjectDaysLate(orderMachines, timezone);

  return (
    <div className={styles.card}>
      {/* Project Header */}
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>
            {order.customer_name} {order.project_name ? `- ${order.project_name}` : ''}
          </h2>
          <div className={styles.meta}>
            <span>PO: {order.po_number}</span>
            {order.internal_project_number && <span>Project #: {order.internal_project_number}</span>}
            {order.responsible_person && <span>PM: {order.responsible_person}</span>}
            <span>Status: {order.status}</span>
            <span>
              Days Late: <strong style={{ color: projectDaysLate > 0 ? 'var(--accent-red)' : 'var(--vtr-theme-primary)' }}>{projectDaysLate}</strong>
            </span>
            {order.created_by_user_name && <span>Created by: {order.created_by_user_name}</span>}
          </div>
        </div>
        
        {/* Project Summary Counts */}
        <div className={styles.summaryContainer}>
          <div className={styles.summaryBadge}>
            <span className={projectTotalOpen > 0 ? styles.statOpen : styles.statDefault}>
              Project Open: {projectTotalOpen}
            </span>
            <span className={projectTotalPending > 0 ? styles.statPending : styles.statDefault}>
              Project Pending: {projectTotalPending}
            </span>
            <span>&rarr;</span>
            <span className={projectTotalClosed > 0 ? styles.statClosed : styles.statDefault}>
              Project Closed: {projectTotalClosed}
            </span>
          </div>
          {reworkSummary && (reworkSummary.total_active > 0 || reworkSummary.total_completed > 0) && (
            <div className={styles.summaryBadge} style={{ borderColor: 'rgba(255, 170, 0, 0.4)' }}>
              <span style={{ color: reworkSummary.total_active > 0 ? '#ffaa00' : 'var(--text-secondary)' }}>
                Rework: {reworkSummary.total_active} Active
              </span>
              <span>&rarr;</span>
              <span style={{ color: '#4ade80' }}>
                {reworkSummary.total_completed} Done ({reworkSummary.total_act_hours.toFixed(1)}h)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Machines List */}
      <div className={styles.machinesList}>
        {orderMachines.length === 0 ? (
          <div className={styles.emptyState}>No machines spawned for this project yet.</div>
        ) : (
          orderMachines.map(machine => (
            <MachineCard
              key={machine.id}
              machine={machine}
              defectSummaries={defectSummaries}
              onDelete={onDeleteMachine}
              onSelectDept={onSelectDept}
            />
          ))
        )}
      </div>
    </div>
  );
});
