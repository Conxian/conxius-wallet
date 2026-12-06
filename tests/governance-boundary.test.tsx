/** @vitest-environment jsdom */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppContext, initialAppState } from '../context';
import GovernancePortal from '../components/GovernancePortal';

function renderWithMode(mode: 'sovereign' | 'simulation') {
  return render(
    <AppContext.Provider
      value={{
        state: { ...initialAppState, mode, language: 'en' },
        notify: vi.fn(),
      } as any}
    >
      <GovernancePortal />
    </AppContext.Provider>,
  );
}

describe('GovernancePortal simulation boundary', () => {
  it('does not present demo proposals or allow voting in sovereign mode', () => {
    renderWithMode('sovereign');

    expect(screen.queryByText('Implement BitVM Bridge Logic')).not.toBeInTheDocument();
    expect(screen.getByText(/Live governance is not connected/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Affirm Measure/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Manage Delegation/i })).toBeDisabled();
  });

  it('labels demo proposals as simulation and shows them only in simulation mode', () => {
    renderWithMode('simulation');

    expect(screen.getAllByText('Implement BitVM Bridge Logic').length).toBeGreaterThan(0);
    expect(screen.getByText(/Simulation — no live governance backend/i)).toBeInTheDocument();
  });

  it('fails closed when no context provider is present', () => {
    render(<GovernancePortal />);

    expect(screen.queryByText('Implement BitVM Bridge Logic')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Affirm Measure/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Live governance is not connected/i)).toBeInTheDocument();
  });
});
