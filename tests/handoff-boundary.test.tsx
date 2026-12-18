/** @vitest-environment jsdom */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppContext, initialAppState } from '../context';
import HandoffProtocol from '../components/HandoffProtocol';

function renderWithMode(mode: 'sovereign' | 'simulation') {
  return render(
    <AppContext.Provider
      value={{
        state: { ...initialAppState, mode, language: 'en' },
        notify: vi.fn(),
      } as any}
    >
      <HandoffProtocol />
    </AppContext.Provider>,
  );
}

describe('HandoffProtocol pairing boundary', () => {
  it('does not present a scannable pairing surface in sovereign mode', () => {
    renderWithMode('sovereign');

    expect(screen.queryByText('Scan to Link')).not.toBeInTheDocument();
    expect(screen.queryByText(/Scan this QR/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^bc1q/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Identity Verified/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Device pairing is not available/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pairing Unavailable/i })).toBeDisabled();
  });

  it('labels the placeholder as a simulation and only shows it in simulation mode', () => {
    renderWithMode('simulation');

    expect(screen.getByText('Scan to Link')).toBeInTheDocument();
    expect(screen.getByText(/No relay session is opened/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Authorize Next Step/i })).toBeEnabled();
  });

  it('fails closed when no context provider is present', () => {
    render(<HandoffProtocol />);

    expect(screen.queryByText('Scan to Link')).not.toBeInTheDocument();
    expect(screen.getByText(/Device pairing is not available/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pairing Unavailable/i })).toBeDisabled();
  });
});
