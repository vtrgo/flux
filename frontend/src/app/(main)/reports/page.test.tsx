import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import WeeklyProductionReportPage from './page';
import { useWeeklyProductionReport } from '../../../hooks/useWeeklyProductionReport';

vi.mock('../../../hooks/useWeeklyProductionReport');
vi.mock('../../../contexts/DateTimeContext', () => ({
  useDateTime: () => ({ timezone: 'America/Toronto' }),
}));

describe('WeeklyProductionReportPage', () => {
  const mockRefetch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state when fetching report', () => {
    (useWeeklyProductionReport as any).mockReturnValue({
      report: null,
      loading: true,
      error: null,
      refetch: mockRefetch,
    });

    render(<WeeklyProductionReportPage />);
    expect(screen.getByText(/Aggregating project schedule telemetry/i)).toBeInTheDocument();
  });

  it('renders error message on fetch failure', () => {
    (useWeeklyProductionReport as any).mockReturnValue({
      report: null,
      loading: false,
      error: 'Network error',
      refetch: mockRefetch,
    });

    render(<WeeklyProductionReportPage />);
    expect(screen.getByText(/Failed to load weekly report: Network error/i)).toBeInTheDocument();
  });

  it('renders executive scorecards and project schedule table when data is loaded', () => {
    (useWeeklyProductionReport as any).mockReturnValue({
      report: {
        total_projects: 10,
        on_time_count: 7,
        on_time_percent: 70.0,
        late_count: 2,
        late_percent: 20.0,
        at_risk_count: 1,
        at_risk_percent: 10.0,
        total_hours_logged_week: 142.5,
        week_start_date: '2026-11-01',
        week_end_date: '2026-11-07',
        generated_at: new Date().toISOString(),
        department_labor: [
          { department: 'assembly', hours: 80.0 },
          { department: 'machine-shop', hours: 62.5 },
        ],
        projects: [
          {
            id: 'proj-1',
            customer_name: 'Acme Corp',
            po_number: 'PO-1001',
            project_name: 'Bowl Feeder 1',
            status: 'open',
            schedule_status: 'on_time',
            days_variance: -15,
            machine_count: 1,
            machines: [
              {
                id: 'm-1',
                order_number: 'M-101',
                model_type: 'Vibratory',
                status: 'assembly',
                is_late: false,
                days_late: 0,
              },
            ],
          },
          {
            id: 'proj-2',
            customer_name: 'Beta LLC',
            po_number: 'PO-1002',
            project_name: 'Linear Track 2',
            status: 'open',
            schedule_status: 'late',
            days_variance: 4,
            machine_count: 1,
            machines: [
              {
                id: 'm-2',
                order_number: 'M-102',
                model_type: 'Centrifugal',
                status: 'kitting',
                is_late: true,
                days_late: 4,
              },
            ],
          },
        ],
      },
      loading: false,
      error: null,
      refetch: mockRefetch,
    });

    render(<WeeklyProductionReportPage />);

    // Check title and week range
    expect(screen.getByText('Weekly Production Reporting')).toBeInTheDocument();
    expect(screen.getByText(/Week of 2026-11-01 to 2026-11-07/i)).toBeInTheDocument();

    // Check scorecards
    expect(screen.getByText('70.0%')).toBeInTheDocument();
    expect(screen.getByText(/7 of 10 projects on schedule/i)).toBeInTheDocument();

    expect(screen.getByText('20.0%')).toBeInTheDocument();
    expect(screen.getByText(/2 of 10 projects overdue/i)).toBeInTheDocument();

    expect(screen.getByText('142.5h')).toBeInTheDocument();
    expect(screen.getByText(/Total shop-floor hours logged this week/i)).toBeInTheDocument();

    // Check department breakdown
    expect(screen.getByText('assembly')).toBeInTheDocument();
    expect(screen.getByText('80.0h')).toBeInTheDocument();
    expect(screen.getByText('machine-shop')).toBeInTheDocument();
    expect(screen.getByText('62.5h')).toBeInTheDocument();

    // Check project list
    expect(screen.getByText('PO-1001')).toBeInTheDocument();
    expect(screen.getByText('Acme Corp')).toBeInTheDocument();
    expect(screen.getByText('On Time')).toBeInTheDocument();

    expect(screen.getByText('PO-1002')).toBeInTheDocument();
    expect(screen.getByText('Beta LLC')).toBeInTheDocument();
    expect(screen.getByText('Late')).toBeInTheDocument();
    expect(screen.getByText('+4 days overdue')).toBeInTheDocument();
  });
});
