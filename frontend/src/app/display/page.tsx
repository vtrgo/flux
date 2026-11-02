"use client";

import { useState, useEffect } from 'react';
import { DigitalClock } from '../../components/DigitalClock';
import { usePublicDashboardData } from '../../hooks/usePublicDashboardData';
import { useWeeklyProductionReport } from '../../hooks/useWeeklyProductionReport';
import { useDateTime } from '../../contexts/DateTimeContext';
import { formatFatDate, calculateDaysLate, calculateProjectDaysLate, calculateDaysVariance } from '../../lib/dateUtils';
import styles from './display.module.css';
import { DisplayMachineRow } from '../../components/DisplayMachineRow';

const CYCLE_DURATION_MS = 10000; // 10 seconds per slide

export default function DisplayDashboard() {
  const { timezone } = useDateTime();
  const { projects, loading, error } = usePublicDashboardData();
  const { report } = useWeeklyProductionReport('active');
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const projectCount = projects?.length || 0;

  useEffect(() => {
    if (projectCount <= 1) return;

    const interval = setInterval(() => {
      setActiveIndex((current) => (current + 1) % projectCount);
      setProgress(0); // reset progress bar
    }, CYCLE_DURATION_MS);

    const progressInterval = setInterval(() => {
      setProgress((prev) => Math.min(prev + (100 / (CYCLE_DURATION_MS / 100)), 100));
    }, 100);

    return () => {
      clearInterval(interval);
      clearInterval(progressInterval);
    };
  }, [projectCount]);

  if (loading && projects.length === 0) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', background: 'var(--vtr-theme-bg, #0f172a)', color: 'white' }}>
        <h1 style={{ fontSize: '3rem' }}>Loading Dashboard...</h1>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', background: 'var(--vtr-theme-bg, #0f172a)', color: '#ef4444' }}>
        <h1 style={{ fontSize: '3rem' }}>Error: {error}</h1>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', background: 'var(--vtr-theme-bg, #0f172a)', color: 'white' }}>
        <h1 style={{ fontSize: '4rem' }}>No Active Projects</h1>
      </div>
    );
  }

  const currentProject = projects[activeIndex];
  const targetDate = currentProject?.target_ship_date ? formatFatDate(currentProject.target_ship_date, 'TBD', timezone) : 'TBD';

  // Cross-reference with server-evaluated schedule health report
  const reportProject = report?.projects.find(p => p.id === currentProject?.id);

  let scheduleStatus: 'on_time' | 'late' | 'at_risk' = 'on_time';
  let daysVariance = 0;

  if (reportProject) {
    scheduleStatus = reportProject.schedule_status;
    daysVariance = reportProject.days_variance;
  } else if (currentProject) {
    const projLate = calculateDaysLate(currentProject.target_ship_date, timezone);
    const machineLate = calculateProjectDaysLate(currentProject.machines, timezone);
    if (projLate > 0 || machineLate > 0) {
      scheduleStatus = 'late';
      daysVariance = Math.max(projLate, machineLate);
    } else if (currentProject.target_ship_date) {
      const variance = calculateDaysVariance(currentProject.target_ship_date, timezone);
      if (variance > 0) {
        scheduleStatus = 'late';
        daysVariance = variance;
      } else if (variance >= -7) {
        scheduleStatus = 'at_risk';
        daysVariance = variance;
      } else {
        scheduleStatus = 'on_time';
        daysVariance = variance;
      }
    }
  }

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100vh', 
      background: 'var(--vtr-theme-bg, #0f172a)', 
      color: 'var(--vtr-theme-text, #f8fafc)',
      fontFamily: 'sans-serif',
      overflow: 'hidden'
    }}>
      
      {/* Animated Wrapper keyed by project ID so React remounts transition cleanly */}
      <div key={currentProject.id} className={styles.carouselWrapper}>
        
        {/* Header section */}
        <header style={{ 
          padding: '1.5rem 2rem 1rem 2rem', 
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h1 style={{ 
              fontSize: '3.75rem', 
              margin: 0, 
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.1
            }}>
              {currentProject.internal_project_number && (
                <span style={{ color: 'var(--vtr-theme-primary, #38bdf8)', marginRight: '0.75rem' }}>
                  {currentProject.internal_project_number}
                </span>
              )}
              {currentProject.customer_name}
              {currentProject.project_name && (
                <span style={{ fontSize: '2.5rem', color: 'var(--vtr-theme-text-muted, #94a3b8)', marginLeft: '0.75rem', fontWeight: 400 }}>
                  ({currentProject.project_name})
                </span>
              )}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center' }}>
            {/* Plant-Wide Velocity Pulse */}
            {report && (
              <div className={styles.plantPulseBar} aria-label="Plant On-Time Delivery Performance">
                <div className={styles.pulseMetric}>
                  <span className={styles.pulseLabel}>Plant On-Time</span>
                  <span className={styles.pulseValue} style={{ color: '#34d399' }}>
                    {report.on_time_percent.toFixed(0)}%
                  </span>
                </div>
                <div className={styles.pulseDivider} />
                <div className={styles.pulseMetric}>
                  <span className={styles.pulseLabel}>Plant Late</span>
                  <span className={styles.pulseValue} style={{ color: '#f87171' }}>
                    {report.late_percent.toFixed(0)}%
                  </span>
                </div>
                <div className={styles.pulseDivider} />
                <div className={styles.pulseMetric}>
                  <span className={styles.pulseLabel}>Active Projects</span>
                  <span className={styles.pulseValue} style={{ color: 'var(--vtr-theme-primary, #38bdf8)' }}>
                    {report.total_projects}
                  </span>
                </div>
              </div>
            )}

            <DigitalClock />
          </div>
        </header>

        <hr style={{ width: '96%', border: 'none', borderTop: '2px solid var(--vtr-theme-border, #334155)', margin: '0 auto', opacity: 0.6 }} />

        {/* Main Content / Layout */}
        <main style={{ 
          flex: 1, 
          padding: '1rem 2rem',
          overflowY: 'hidden',
          display: 'flex',
          flexDirection: 'row',
          gap: '2rem'
        }}>
          {/* Left Side: Machine Grid */}
          <div style={{ flex: '3', display: 'flex', flexDirection: 'column', gap: '0.25rem', overflowY: 'auto', paddingRight: '1rem' }}>
            {currentProject.machines && currentProject.machines.length > 0 ? (
              <>
                {/* CSS Grid Header */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 80px',
                  gap: '1rem',
                  padding: '0 0.5rem 0.5rem 0.5rem',
                  borderBottom: '2px solid var(--vtr-theme-border, #334155)',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  color: 'var(--vtr-theme-text-muted, #94a3b8)',
                  fontSize: '0.85rem',
                  textAlign: 'center'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr repeat(7, 1fr)', gap: '1rem' }}>
                    <div style={{ textAlign: 'left' }}>Machine & FAT Milestone</div>
                    <div>Design</div>
                    <div>Kitting</div>
                    <div>Machining</div>
                    <div>Laser</div>
                    <div>Assembly</div>
                    <div>Controls</div>
                    <div>Enclosures</div>
                  </div>
                  <div>Total</div>
                </div>

                {/* Machine Rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', paddingTop: '0.5rem' }}>
                  {currentProject.machines.map((machine) => (
                    <DisplayMachineRow 
                      key={machine.id} 
                      machine={machine} 
                      departments={['design', 'kitting', 'machine_shop', 'laser', 'assembly', 'electrical_controls', 'enclosures']} 
                      timezone={timezone}
                    />
                  ))}
                  
                  {/* Project Department Totals Row */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 80px',
                    gap: '1rem',
                    padding: '0.85rem 0.5rem',
                    marginTop: '0.5rem',
                    borderTop: '2px solid var(--vtr-theme-border, #334155)',
                    alignItems: 'center',
                    fontWeight: 'bold',
                    fontSize: '1.25rem'
                  }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr repeat(7, 1fr)', gap: '1rem' }}>
                      <div style={{ textAlign: 'left', color: 'var(--vtr-theme-text-muted, #94a3b8)' }}>DEFICIENCY TOTALS</div>
                      
                      {['design', 'kitting', 'machine_shop', 'laser', 'assembly', 'electrical_controls', 'enclosures'].map(dept => {
                        const totalOpen = currentProject.department_totals?.[dept]?.total_open || 0;
                        const totalPending = currentProject.department_totals?.[dept]?.total_pending || 0;
                        return (
                          <div key={dept} style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                            {totalOpen > 0 && <span style={{ color: '#ef4444' }}>{totalOpen}</span>}
                            {totalPending > 0 && <span style={{ color: '#eab308' }}>{totalPending}</span>}
                            {totalOpen === 0 && totalPending === 0 && <span style={{ color: '#22c55e' }}>0</span>}
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* Grand Total */}
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                      {currentProject.defects.total_open > 0 && <span style={{ color: '#ef4444' }}>{currentProject.defects.total_open}</span>}
                      {currentProject.defects.total_pending > 0 && <span style={{ color: '#eab308' }}>{currentProject.defects.total_pending}</span>}
                      {currentProject.defects.total_open === 0 && currentProject.defects.total_pending === 0 && <span style={{ color: '#22c55e' }}>0</span>}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ fontSize: '1.5rem', color: 'var(--vtr-theme-text-muted, #94a3b8)', textAlign: 'center', marginTop: '4rem' }}>
                No machines found for this project.
              </div>
            )}
          </div>

          {/* Right Side: Milestone & Schedule Panel */}
          <aside style={{
            flex: '0 0 380px',
            border: '2px solid var(--vtr-theme-border, #334155)',
            borderRadius: '12px',
            background: 'var(--vtr-theme-surface, rgba(18, 18, 18, 0.4))',
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '1.5rem',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
          }}>
            {/* 1. Schedule Status Pill */}
            <div style={{ width: '100%' }}>
              <div
                className={`${styles.scheduleStatusBadge} ${
                  scheduleStatus === 'late'
                    ? styles.statusLate
                    : scheduleStatus === 'at_risk'
                    ? styles.statusAtRisk
                    : styles.statusOnTime
                }`}
              >
                {scheduleStatus === 'late'
                  ? 'SCHEDULE OVERDUE'
                  : scheduleStatus === 'at_risk'
                  ? 'SCHEDULE AT RISK'
                  : 'ON SCHEDULE'}
              </div>
              <div style={{ 
                marginTop: '0.65rem', 
                fontSize: '1.15rem', 
                fontWeight: 700,
                color: scheduleStatus === 'late' ? '#f87171' : scheduleStatus === 'at_risk' ? '#fbbf24' : '#34d399'
              }}>
                {scheduleStatus === 'late'
                  ? `+${daysVariance} Days Past Target`
                  : scheduleStatus === 'at_risk'
                  ? (daysVariance < 0 ? `${Math.abs(daysVariance)} Days Remaining (Tight)` : 'Due Within 7 Days')
                  : (daysVariance < 0 ? `${Math.abs(daysVariance)} Days Remaining` : 'On Target')}
              </div>
            </div>

            {/* 2. Target Ship Date */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
              <span style={{ fontSize: '0.95rem', textTransform: 'uppercase', color: 'var(--vtr-theme-text-muted, #94a3b8)', display: 'block', marginBottom: '0.35rem', letterSpacing: '0.05em' }}>
                Target Ship Date
              </span>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--vtr-theme-primary, #38bdf8)', letterSpacing: '-0.02em' }}>
                {targetDate}
              </div>
            </div>

            {/* 3. Machine FAT Gates Breakdown */}
            <div className={styles.fatMilestonesBox}>
              <div style={{ 
                fontSize: '0.8rem', 
                fontWeight: 700, 
                textTransform: 'uppercase', 
                color: 'var(--vtr-theme-text-muted, #94a3b8)', 
                letterSpacing: '0.05em',
                marginBottom: '0.25rem' 
              }}>
                Machine FAT Milestones
              </div>
              {currentProject.machines && currentProject.machines.length > 0 ? (
                currentProject.machines.map(m => {
                  const mDaysLate = m.fat_date ? calculateDaysLate(m.fat_date, timezone) : 0;
                  const isLate = mDaysLate > 0 && m.status !== 'shipped';

                  return (
                    <div key={m.id} className={styles.fatMilestoneRow}>
                      <span style={{ fontWeight: 600 }}>{m.order_number}</span>
                      <span style={{ 
                        fontSize: '0.85rem',
                        color: isLate ? '#f87171' : m.fat_date ? '#cbd5e1' : 'var(--vtr-theme-text-muted, #94a3b8)',
                        fontWeight: isLate ? 700 : 400
                      }}>
                        {m.fat_date ? formatFatDate(m.fat_date, '—', timezone) : 'No FAT'}
                        {isLate ? ` (+${mDaysLate}d)` : ''}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div style={{ color: 'var(--vtr-theme-text-muted, #94a3b8)', fontSize: '0.85rem' }}>No machines assigned</div>
              )}
            </div>
          </aside>
        </main>
      </div>

      {/* Footer / Progress Bar */}
      <footer style={{ 
        position: 'relative', 
        padding: '0.85rem 2rem', 
        borderTop: '2px solid var(--vtr-theme-border, #334155)', 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'center' 
      }}>
        <div style={{ fontSize: '1.25rem', color: 'var(--vtr-theme-text-muted, #94a3b8)' }}>
          Project {activeIndex + 1} of {projectCount}
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--vtr-theme-text-muted, #64748b)' }}>
          Shop Floor Telemetry Active &bull; Auto-Cycling
        </div>
        
        {/* Animated Progress Bar at the very bottom edge */}
        <div style={{ 
          position: 'absolute', 
          bottom: 0, 
          left: 0, 
          height: '8px', 
          background: 'var(--vtr-theme-primary, #0284c7)', 
          width: `${progress}%`,
          transition: 'width 100ms linear'
        }} />
      </footer>
    </div>
  );
}
