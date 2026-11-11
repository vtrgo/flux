import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { MachineCard } from './MachineCard';
import { Machine, DefectSummary } from '../types';

vi.mock('../contexts/DateTimeContext', () => ({
  useDateTime: () => ({ timezone: 'UTC' }),
}));

vi.mock('./Authorize', () => ({
  Authorize: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('MachineCard Component', () => {
  const mockMachine: Machine = {
    id: 'm-100',
    sales_order_id: 'so-100',
    order_number: 'M-5000',
    model_type: 'Rotary Dial Assembly Machine',
    status: 'assembly',
    fat_date: '2026-11-15T00:00:00Z',
    lead: 'Alex R.',
    created_at: '2026-10-01T00:00:00Z',
    created_by_user_name: 'LeadEng',
  };

  const mockDefectSummaries: DefectSummary[] = [
    {
      machine_id: 'm-100',
      assigned_department: 'assembly',
      total: 3,
      open_critical: 0,
      open_moderate: 1,
      open_minor: 0,
      pending_critical: 0,
      pending_moderate: 0,
      pending_minor: 0,
      closed: 2,
      total_open: 1,
      total_pending: 0,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders machine order number, model, lead, and milestone date without FAT readiness shield', async () => {
    const onDelete = vi.fn();
    const onSelectDept = vi.fn();

    await act(async () => {
      render(
        <MachineCard
          machine={mockMachine}
          defectSummaries={mockDefectSummaries}
          onDelete={onDelete}
          onSelectDept={onSelectDept}
        />
      );
    });

    expect(screen.getByText('M-5000')).toBeInTheDocument();
    expect(screen.getByText('Rotary Dial Assembly Machine')).toBeInTheDocument();
    expect(screen.getByText('Alex R.')).toBeInTheDocument();
    expect(screen.getByText(/F\.A\.T\.:/i)).toBeInTheDocument();

    // Verify FAT Readiness Shield and blockers are absent
    expect(screen.queryByLabelText('FAT Readiness Status')).not.toBeInTheDocument();
    expect(screen.queryByText(/FAT READY/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/FAT BLOCKED/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pre-FAT Quality Blockers:/i)).not.toBeInTheDocument();
  });

  it('calls onDelete when delete button is clicked', async () => {
    const onDelete = vi.fn();
    const onSelectDept = vi.fn();

    await act(async () => {
      render(
        <MachineCard
          machine={mockMachine}
          defectSummaries={mockDefectSummaries}
          onDelete={onDelete}
          onSelectDept={onSelectDept}
        />
      );
    });

    const deleteBtn = screen.getByTitle('Delete Machine');
    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith(expect.anything(), 'm-100');
  });

  it('calls onSelectDept when a department card is clicked', async () => {
    const onDelete = vi.fn();
    const onSelectDept = vi.fn();

    await act(async () => {
      render(
        <MachineCard
          machine={mockMachine}
          defectSummaries={mockDefectSummaries}
          onDelete={onDelete}
          onSelectDept={onSelectDept}
        />
      );
    });

    const laserCard = screen.getByText('Laser');
    fireEvent.click(laserCard);
    expect(onSelectDept).toHaveBeenCalledWith('m-100', 'laser');
  });
});

