import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { UserMenu } from './UserMenu';
import { useAuth } from '../contexts/AuthContext';

vi.mock('../contexts/AuthContext');
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('UserMenu Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders first name with email in brackets when both are present', () => {
    (useAuth as any).mockReturnValue({
      user: {
        id: 'u1',
        username: 'jdoe',
        email: 'justin@vtrfeedersolutions.com',
        first_name: 'Justin',
        last_name: 'Smith',
        role: 'admin',
        department: 'quality',
      },
      loading: false,
      logout: vi.fn(),
    });

    render(<UserMenu />);

    expect(screen.getByText(/Justin \(justin@vtrfeedersolutions\.com\)/)).toBeDefined();
    const adminLink = screen.getByRole('link', { name: 'ADMIN' });
    expect(adminLink).toBeInTheDocument();
    expect(adminLink).toHaveAttribute('href', '/admin');
    expect(screen.getByText('QUALITY')).toBeDefined();
  });

  it('falls back to first name and username if email is missing', () => {
    (useAuth as any).mockReturnValue({
      user: {
        id: 'u2',
        username: 'jsmith',
        first_name: 'Justin',
        role: 'operator',
      },
      loading: false,
      logout: vi.fn(),
    });

    render(<UserMenu />);

    expect(screen.getByText(/Justin \(jsmith\)/)).toBeDefined();
  });

  it('renders username if first name is missing', () => {
    (useAuth as any).mockReturnValue({
      user: {
        id: 'u3',
        username: 'tech_ops',
        role: 'operator',
      },
      loading: false,
      logout: vi.fn(),
    });

    render(<UserMenu />);

    expect(screen.getByText(/tech_ops/)).toBeDefined();
  });

  it('renders Tour button and dispatches tour event on click', () => {
    (useAuth as any).mockReturnValue({
      user: {
        id: 'u1',
        username: 'jdoe',
        role: 'operator',
      },
      loading: false,
      logout: vi.fn(),
    });

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');
    render(<UserMenu />);

    const tourBtn = screen.getByTestId('replay-tour-btn');
    expect(tourBtn).toBeDefined();

    tourBtn.click();
    expect(dispatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'vtr:reopen-tour',
      })
    );
  });
});
