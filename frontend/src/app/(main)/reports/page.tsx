"use client";

import { useState } from 'react';
import styles from './reports.module.css';
import { useWeeklyProductionReport } from '../../../hooks/useWeeklyProductionReport';
import { ErrorBoundary } from '../../../components/ui/ErrorBoundary';
import { formatFatDate } from '../../../lib/dateUtils';
import { useDateTime } from '../../../contexts/DateTimeContext';

function WeeklyProductionReportContent() {
  const { timezone } = useDateTime();
  const [scope, setScope] = useState<'active' | 'all'>('active');
  const { report, loading, error, refetch } = useWeeklyProductionReport(scope);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={styles.container}>
      {/* Header & Controls */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>Weekly Production Reporting</h1>
          <p>
            {report ? (
              <>Week of {report.week_start_date} to {report.week_end_date} &bull; Generated {new Date(report.generated_at).toLocaleTimeString()}</>
            ) : (
              'Production Schedule Health & Floor Labor Summary'
            )}
          </p>
        </div>

        <div className={styles.actions}>
          <div className={styles.scopeSelector} role="group" aria-label="Project Scope">
            <button
              type="button"
              className={`${styles.scopeBtn} ${scope === 'active' ? styles.scopeBtnActive : ''}`}
              onClick={() => setScope('active')}
            >
              Active Projects
            </button>
            <button
              type="button"
              className={`${styles.scopeBtn} ${scope === 'all' ? styles.scopeBtnActive : ''}`}
              onClick={() => setScope('all')}
            >
              All Projects
            </button>
          </div>

          <button type="button" className="vtr-btn" onClick={() => refetch()} title="Refresh Data">
            Refresh
          </button>
          <button type="button" className="vtr-btn vtr-btn-secondary" onClick={handlePrint} title="Print Report">
            Print View
          </button>
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>Aggregating project schedule telemetry & timesheets...</div>
      ) : error ? (
        <div className={styles.empty} style={{ color: '#ef4444' }}>
          Failed to load weekly report: {error}
        </div>
      ) : !report ? (
        <div className={styles.empty}>No report data available.</div>
      ) : (
        <>
          {/* Executive Scorecards */}
          <div className={styles.scorecardGrid}>
            <div className={`${styles.scorecard} ${styles.cardOnTime}`}>
              <span className={styles.scorecardTitle}>% On Time</span>
              <span className={styles.scorecardValue} style={{ color: '#34d399' }}>
                {report.on_time_percent.toFixed(1)}%
              </span>
              <span className={styles.scorecardSubtitle}>
                {report.on_time_count} of {report.total_projects} projects on schedule
              </span>
            </div>

            <div className={`${styles.scorecard} ${styles.cardLate}`}>
              <span className={styles.scorecardTitle}>% Late</span>
              <span className={styles.scorecardValue} style={{ color: '#f87171' }}>
                {report.late_percent.toFixed(1)}%
              </span>
              <span className={styles.scorecardSubtitle}>
                {report.late_count} of {report.total_projects} projects overdue
              </span>
            </div>

            <div className={`${styles.scorecard} ${styles.cardAtRisk}`}>
              <span className={styles.scorecardTitle}>At Risk</span>
              <span className={styles.scorecardValue} style={{ color: '#fbbf24' }}>
                {report.at_risk_count}
              </span>
              <span className={styles.scorecardSubtitle}>
                {report.at_risk_percent.toFixed(1)}% within 7-day threshold or FAT delay
              </span>
            </div>

            <div className={`${styles.scorecard} ${styles.cardHours}`}>
              <span className={styles.scorecardTitle}>Weekly Labor</span>
              <span className={styles.scorecardValue} style={{ color: '#38bdf8' }}>
                {report.total_hours_logged_week.toFixed(1)}h
              </span>
              <span className={styles.scorecardSubtitle}>
                Total shop-floor hours logged this week
              </span>
            </div>
          </div>

          {/* Department Labor Distribution */}
          {report.department_labor.length > 0 && (
            <div className={styles.laborSection}>
              <div className={styles.sectionTitle}>
                <span>Weekly Department Labor Breakdown</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #94a3b8)', fontWeight: 'normal' }}>
                  Timesheet Allocation
                </span>
              </div>
              <div className={styles.deptGrid}>
                {report.department_labor.map(dept => (
                  <div key={dept.department} className={styles.deptCard}>
                    <span className={styles.deptName}>{dept.department}</span>
                    <span className={styles.deptHours}>{dept.hours.toFixed(1)}h</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Project Schedule Detail Table */}
          <div className={styles.tableSection}>
            <div className={styles.tableHeaderBar}>
              <h2 className={styles.sectionTitle} style={{ margin: 0 }}>
                Project Schedule Detail ({report.projects.length})
              </h2>
            </div>
            <div className={styles.tableWrapper}>
              <table className={styles.reportTable}>
                <thead>
                  <tr>
                    <th>Order / PO</th>
                    <th>Project Name</th>
                    <th>Customer</th>
                    <th>Target Ship Date</th>
                    <th>Actual Ship Date</th>
                    <th>Schedule Health</th>
                    <th>Variance</th>
                    <th>Machines / FAT</th>
                  </tr>
                </thead>
                <tbody>
                  {report.projects.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2rem' }}>
                        No projects found for selected scope.
                      </td>
                    </tr>
                  ) : (
                    report.projects.map(p => {
                      const isLate = p.schedule_status === 'late';
                      const isAtRisk = p.schedule_status === 'at_risk';

                      return (
                        <tr key={p.id}>
                          <td>
                            <strong>{p.po_number}</strong>
                            {p.internal_project_number && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary, #94a3b8)' }}>
                                {p.internal_project_number}
                              </div>
                            )}
                          </td>
                          <td>{p.project_name || '—'}</td>
                          <td>{p.customer_name}</td>
                          <td>{formatFatDate(p.target_ship_date, '—', timezone)}</td>
                          <td>{formatFatDate(p.actual_ship_date, '—', timezone)}</td>
                          <td>
                            <span
                              className={`${styles.badge} ${
                                isLate
                                  ? styles.badgeLate
                                  : isAtRisk
                                  ? styles.badgeAtRisk
                                  : styles.badgeOnTime
                              }`}
                            >
                              {isLate ? 'Late' : isAtRisk ? 'At Risk' : 'On Time'}
                            </span>
                          </td>
                          <td>
                            {isLate ? (
                              <span className={styles.varianceLate}>+{p.days_variance} days overdue</span>
                            ) : isAtRisk ? (
                              <span className={styles.varianceAtRisk}>
                                {p.days_variance < 0 ? `${Math.abs(p.days_variance)} days left` : 'Due soon'}
                              </span>
                            ) : (
                              <span className={styles.varianceOnTime}>
                                {p.days_variance < 0
                                  ? `${Math.abs(p.days_variance)} days ahead`
                                  : p.days_variance === 0
                                  ? 'On Target'
                                  : `${p.days_variance} days`}
                              </span>
                            )}
                          </td>
                          <td>
                            {p.machines && p.machines.length > 0 ? (
                              p.machines.map(m => (
                                <span
                                  key={m.id}
                                  className={`${styles.machinePill} ${m.is_late ? styles.machinePillLate : ''}`}
                                  title={`Status: ${m.status}${m.fat_date ? ` | FAT: ${formatFatDate(m.fat_date, '—', timezone)}` : ''}`}
                                >
                                  {m.order_number} {m.is_late ? '(FAT Overdue)' : ''}
                                </span>
                              ))
                            ) : (
                              <span style={{ color: 'var(--text-secondary, #94a3b8)', fontSize: '0.8rem' }}>None</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function WeeklyProductionReportPage() {
  return (
    <ErrorBoundary componentName="Weekly Production Report">
      <WeeklyProductionReportContent />
    </ErrorBoundary>
  );
}
