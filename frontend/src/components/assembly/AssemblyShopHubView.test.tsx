import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { AssemblyShopHubView } from './AssemblyShopHubView';
import { fetchApi } from '../../lib/api';

vi.mock('../../lib/api');
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('AssemblyShopHubView Component', () => {
  const mockMachines = [
    {
      id: 'm-2',
      order_number: 'VTR-8002',
      model_type: 'Cartoner Pro',
      status: 'assembly',
      lead: 'Dave Assembler',
    },
  ];

  const mockAssemblies = [
    {
      id: 'asm-201',
      machine_id: 'm-2',
      assembly_code: 'ASM-01',
      name: 'Main Drive Singulator',
      description: 'Primary feed singulation unit',
      drawing_number: 'DWG-2001',
      revision: 'C',
      quoted_hours: 16,
      actual_hours: 8,
      status: 'in_assembly',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders assembly shop table and updates assembly status', async () => {
    vi.mocked(fetchApi).mockImplementation(async (url: string) => {
      if (url === 'machines') return mockMachines;
      if (url === 'machines/m-2/assemblies') return mockAssemblies;
      if (url === 'assemblies/asm-201') {
        return {
          id: 'asm-201',
          status: 'assembled',
        };
      }
      return null;
    });

    await act(async () => {
      render(<AssemblyShopHubView initialMachineId="m-2" />);
    });

    // Check header and machine info
    expect(screen.getByText('LEAD:')).toBeInTheDocument();
    expect(screen.getByText('Dave Assembler')).toBeInTheDocument();

    // Verify FAT Readiness blocker banner is absent
    expect(screen.queryByTestId('fat-blocked-banner')).not.toBeInTheDocument();
    expect(screen.queryByTestId('fat-ready-banner')).not.toBeInTheDocument();

    // Check assembly row
    expect(screen.getByText('ASM-01')).toBeInTheDocument();
    expect(screen.getByText('Main Drive Singulator')).toBeInTheDocument();
    expect(screen.getByText('DWG-2001 (Rev C)')).toBeInTheDocument();

    // Change status to assembled
    const select = screen.getByLabelText('Status for ASM-01');
    await act(async () => {
      fireEvent.change(select, { target: { value: 'assembled' } });
    });

    expect(fetchApi).toHaveBeenCalledWith('assemblies/asm-201', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ status: 'assembled' }),
    }));
  });
});
