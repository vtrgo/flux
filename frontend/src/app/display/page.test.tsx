import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import DisplayDashboard from './page';
import { usePublicDashboardData } from '../../hooks/usePublicDashboardData';
import { useWeeklyProductionReport } from '../../hooks/useWeeklyProductionReport';

vi.mock('../../hooks/usePublicDashboardData');
vi.mock('../../hooks/useWeeklyProductionReport');
vi.mock('../../contexts/DateTimeContext', () => ({
  useDateTime: () => ({ timezone: 'America/Toronto' }),
}));
vi.mock('../../components/DigitalClock', () => ({
  DigitalClock: () => <div data-testid="digital-clock">12:00 PM</div>,
}));

describe('DisplayDashboard (/display)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state when projects are loading', () => {
    (usePublicDashboardData as any).mockReturnValue({
      projects: [],
      loading: true,
      error: null,
    });
    (useWeeklyProductionReport as any).mockReturnValue({
      report: null,
    });

    render(<DisplayDashboard />);
    expect(screen.getByText('Loading Dashboard...')).toBeInTheDocument();
  });

  it('renders empty state when no projects exist', () => {
    (usePublicDashboardData as any).mockReturnValue({
      projects: [],
      loading: false,
      error: null,
    });
    (useWeeklyProductionReport as any).mockReturnValue({
      report: null,
    });

    render(<DisplayDashboard />);
    expect(screen.getByText('No Active Projects')).toBeInTheDocument();
  });

  it('renders project display with schedule status, plant velocity pulse, and machine FAT milestones', () => {
    (usePublicDashboardData as any).mockReturnValue({
      projects: [
        {
          id: 'proj-1',
          customer_name: 'Tesla Motors',
          internal_project_number: 'PRJ-501',
          project_name: 'Feeder System Alpha',
          target_ship_date: '2026-12-01T12:00:00Z',
          status: 'open',
          defects: { total_open: 1, total_pending: 0, total_closed: 5 },
          department_totals: { assembly: { total_open: 1, total_pending: 0 } },
          machines: [
            {
              id: 'm-1',
              order_number: 'M-501A',
              model_type: 'Centrifugal Feeder',
              status: 'assembly',
              fat_date: '2026-11-20T12:00:00Z',
              departmentDefects: [],
              machine_totals: { total_open: 1, total_pending: 0 },
            },
          ],
        },
      ],
      loading: false,
      error: null,
    });

    (useWeeklyProductionReport as any).mockReturnValue({
      report: {
        total_projects: 8,
        on_time_percent: 87.5,
        late_percent: 12.5,
        at_risk_count: 1,
        projects: [
          {
            id: 'proj-1',
            schedule_status: 'on_time',
            days_variance: -28,
          },
        ],
      },
    });

    render(<DisplayDashboard />);

    // Project header
    expect(screen.getByText('PRJ-501')).toBeInTheDocument();
    expect(screen.getByText(/Tesla Motors/i)).toBeInTheDocument();
    expect(screen.getByText(/(Feeder System Alpha)/i)).toBeInTheDocument();

    // Plant-wide pulse
    expect(screen.getByText('Plant On-Time')).toBeInTheDocument();
    expect(screen.getByText('88%')).toBeInTheDocument(); // 87.5 rounded to 0 decimals is 88
    expect(screen.getByText('Plant Late')).toBeInTheDocument();
    expect(screen.getByText('13%')).toBeInTheDocument();

    // Project schedule health banner
    expect(screen.getByText('ON SCHEDULE')).toBeInTheDocument();
    expect(screen.getByText(/28 Days Remaining/i)).toBeInTheDocument();

    // Machine FAT gates
    expect(screen.getByText('Machine FAT Milestones')).toBeInTheDocument();
    expect(screen.getAllByText('M-501A').length).toBeGreaterThanOrEqual(2);
  });
});
