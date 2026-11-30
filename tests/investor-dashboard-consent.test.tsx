/** @vitest-environment jsdom */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppContext, initialAppState } from '../context';
import InvestorDashboard from '../components/InvestorDashboard';
import type { Asset } from '../types';

const asset: Asset = {
  id: 'btc',
  name: 'Bitcoin',
  symbol: 'BTC',
  balance: 1,
  valueUsd: 100000,
  layer: 'Mainnet',
  type: 'Native',
};

describe('InvestorDashboard external AI consent', () => {
  it('does not call the AI provider on mount or before consent', async () => {
    render(
      <AppContext.Provider
        value={{
          state: { ...initialAppState, assets: [asset], language: 'en' },
          notify: vi.fn(),
        } as any}
      >
        <InvestorDashboard />
      </AppContext.Provider>,
    );

    const button = screen.getByRole('button', { name: /Refine Analysis/i });
    expect(button).toBeDisabled();
    expect(screen.queryByText(/AI unavailable/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('checkbox'));
    expect(button).toBeEnabled();

    fireEvent.click(button);
    await waitFor(() => expect(screen.getByText(/AI unavailable/i)).toBeInTheDocument());
  });
});
