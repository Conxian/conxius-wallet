/** @vitest-environment jsdom */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppContext, initialAppState } from '../context';
import type { AppState, Citadel } from '../types';
import InvestorDashboard from '../components/InvestorDashboard';
import RewardsHub from '../components/RewardsHub';
import CitadelManager from '../components/CitadelManager';

function renderWith(state: Partial<AppState>) {
  return render(
    <AppContext.Provider
      value={{
        state: { ...initialAppState, language: 'en', ...state },
        notify: vi.fn(),
        claimBounty: vi.fn(),
      } as any}
    >
      <InvestorDashboard />
      <RewardsHub />
      <CitadelManager />
    </AppContext.Provider>,
  );
}

const liveAsset = {
  id: 'btc-live',
  name: 'Bitcoin',
  symbol: 'BTC',
  balance: 1.5,
  valueUsd: 142500,
  layer: 'Mainnet' as const,
  type: 'Native' as const,
};

describe('wallet live-data boundary', () => {
  it('renders portfolio and earnings from AppState instead of demo constants', () => {
    renderWith({
      assets: [liveAsset],
      integratorFeesAccumulated: 0.00012345,
      dataSharing: { ...initialAppState.dataSharing, totalEarned: 0.0005 },
    });

    expect(screen.getAllByText('$142,500').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/1.5 BTC/).length).toBeGreaterThan(0);
    expect(screen.getByText(/0.00012345 BTC/)).toBeInTheDocument();
    expect(screen.getByText(/0.00050000 BTC/)).toBeInTheDocument();
    expect(screen.queryByText('14.2 BTC')).not.toBeInTheDocument();
    expect(screen.queryByText('Bridge Fee')).not.toBeInTheDocument();
  });

  it('does not fabricate a Citadel when AppState has no active membership', () => {
    renderWith({ assets: [], activeCitadel: undefined });

    expect(screen.getByText('No Verified Citadel')).toBeInTheDocument();
    expect(screen.queryByText('The Sovereign Citadel')).not.toBeInTheDocument();
    expect(screen.queryByText('4,500,000')).not.toBeInTheDocument();
  });

  it('renders the active Citadel record from AppState', () => {
    const citadel: Citadel = {
      id: 'citadel-live',
      name: 'Live Citadel',
      motto: 'Live motto',
      members: [],
      treasuryBalance: 0.125,
      sharedRpcEndpoint: 'https://rpc.example',
      alignmentScore: 77,
      nextPayout: '2026-12-01',
      pool: { totalStacked: 12345, nextCycleTarget: 20000, estimatedYieldBtc: 0.01, coordinatorFee: 2 },
      proposals: [],
      pendingTxs: [],
      bounties: [],
    };

    renderWith({ assets: [], activeCitadel: citadel });

    expect(screen.getByText('Live Citadel')).toBeInTheDocument();
    expect(screen.getByText('12,345')).toBeInTheDocument();
    expect(screen.queryByText('The Sovereign Citadel')).not.toBeInTheDocument();
  });
});
