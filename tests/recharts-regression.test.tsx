/**
* @vitest-environment jsdom
*/
import type { ReactNode } from 'react';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContext, initialAppState } from '../context';
import Benchmarking from '../components/Benchmarking';
import ReserveSystem from '../components/ReserveSystem';
import StackingManager from '../components/StackingManager';

type MockChartProps = {
  children?: ReactNode;
  data?: unknown;
  dataKey?: string;
  name?: string;
};

vi.mock('recharts', async () => {
  const { Children, createElement } = await import('react');
  const serialize = (value: unknown) => (value === undefined ? undefined : JSON.stringify(value));
  const leaf = (testId: string) => ({ children }: MockChartProps) =>
    createElement('div', { 'data-testid': testId }, children);
  const dataChart = (testId: string) => ({ data, children }: MockChartProps) =>
    createElement(
      'div',
      { 'data-testid': testId, 'data-chart-data': serialize(data) },
      Children.toArray(children).filter((child) => {
        if (typeof child !== 'object' || child === null || !('type' in child)) return true;
        return child.type !== 'defs';
      }),
    );
  const keyed = (testId: string) => ({ dataKey, children }: MockChartProps) =>
    createElement('div', { 'data-testid': testId, 'data-data-key': dataKey }, children);
  const namedKeyed = (testId: string) => ({ dataKey, name, children }: MockChartProps) =>
    createElement('div', { 'data-testid': testId, 'data-data-key': dataKey, 'data-name': name }, children);

  return {
    Area: keyed('area'),
    AreaChart: dataChart('area-chart'),
    Bar: keyed('bar'),
    BarChart: dataChart('bar-chart'),
    CartesianGrid: leaf('cartesian-grid'),
    Cell: leaf('cell'),
    Legend: leaf('legend'),
    Line: keyed('line'),
    LineChart: dataChart('line-chart'),
    Pie: ({ data, dataKey, children }: MockChartProps) =>
      createElement(
        'div',
        { 'data-testid': 'pie', 'data-chart-data': serialize(data), 'data-data-key': dataKey },
        children,
      ),
    PieChart: leaf('pie-chart'),
    PolarAngleAxis: keyed('polar-angle-axis'),
    PolarGrid: leaf('polar-grid'),
    PolarRadiusAxis: keyed('polar-radius-axis'),
    Radar: namedKeyed('radar'),
    RadarChart: dataChart('radar-chart'),
    ResponsiveContainer: leaf('responsive-container'),
    Tooltip: leaf('tooltip'),
    XAxis: keyed('x-axis'),
    YAxis: keyed('y-axis'),
  };
});

const jsonResponse = (body: unknown): Response =>
  ({
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  }) as Response;

let rewardHistory: Array<{ reward_cycle: number; reward_amount: string; burn_block_time: number }> = [];

const installDeterministicFetch = () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/v2/pox')) {
        return jsonResponse({
          current_cycle: { id: 123, stacked_ustx: '1000000000000', total_weight: 4000 },
          reward_cycle_length: 2100,
          current_burnchain_block_height: 873042,
          next_cycle: {
            reward_phase_start_block_height: 873084,
            min_threshold_ustx: '125000000000',
          },
        });
      }
      if (url.includes('/extended/v1/burnchain/rewards/')) {
        return jsonResponse({ results: rewardHistory });
      }
      if (url.includes('/extended/v1/address/')) {
        return jsonResponse({ stacker_info: [] });
      }
      if (url.includes('/extended/v1/sbtc/supply')) {
        return jsonResponse({});
      }
      if (url.includes('coingecko.com')) {
        return jsonResponse({ bitcoin: { usd: 60000 }, stacks: { usd: 2 } });
      }
      return { ok: false, status: 404, json: async () => ({}) } as Response;
    }),
  );
};

const renderWithContext = (ui: React.ReactElement, stateOverrides: Record<string, unknown> = {}) =>
  render(
    <AppContext.Provider
      value={
        {
          state: { ...initialAppState, language: 'en', network: 'mainnet', ...stateOverrides },
          notify: vi.fn(),
        } as never
      }
    >
      {ui}
    </AppContext.Provider>,
  );

describe('Recharts consumer regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rewardHistory = [];
    installDeterministicFetch();
  });

  it('passes real reward history and data keys to the AreaChart', async () => {
    rewardHistory = [{ reward_cycle: 123, reward_amount: '120000', burn_block_time: 1_721_433_600 }];

    renderWithContext(<StackingManager />, {
      walletConfig: {
        type: 'single',
        stacksAddress: 'SP2C2M1...',
        taprootAddress: 'bc1p-rewards',
      },
    });

    expect(screen.getByRole('heading', { name: 'Stacking (PoX)' })).toBeInTheDocument();
    expect(screen.getByText('Yield Performance')).toBeInTheDocument();
    expect(screen.getByText('BTC Rewards')).toBeInTheDocument();

    const expectedHistory = [{
      cycle: '#123',
      btc: 0.0012,
      date: new Date(1_721_433_600 * 1000).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
    }];
    await waitFor(() => {
      expect(screen.getByTestId('area-chart')).toHaveAttribute(
        'data-chart-data',
        JSON.stringify(expectedHistory),
      );
    });
    expect(screen.getByTestId('x-axis')).toHaveAttribute('data-data-key', 'cycle');
    expect(screen.getByTestId('area')).toHaveAttribute('data-data-key', 'btc');
  });

  it('does not synthesize a fallback point when reward history is empty', async () => {
    renderWithContext(<StackingManager />);

    await waitFor(() => {
      expect(screen.getByTestId('area-chart')).toHaveAttribute(
        'data-chart-data',
        JSON.stringify([]),
      );
    });
    expect(screen.getByTestId('x-axis')).toHaveAttribute('data-data-key', 'cycle');
    expect(screen.getByTestId('area')).toHaveAttribute('data-data-key', 'btc');
    expect(screen.getByRole('button', { name: 'Lock STX and Start Earning' })).toBeInTheDocument();
  });

  it('passes benchmark dimensions and series keys to the RadarChart', async () => {
    renderWithContext(<Benchmarking />);

    const chartData = [
      { subject: 'Sovereignty', Conxius: 98, IndustryAvg: 45, NicheCompetitor: 85 },
      { subject: 'Multi-Layer', Conxius: 95, IndustryAvg: 30, NicheCompetitor: 60 },
      { subject: 'Privacy', Conxius: 92, IndustryAvg: 20, NicheCompetitor: 75 },
      { subject: 'UX/AI', Conxius: 90, IndustryAvg: 85, NicheCompetitor: 40 },
      { subject: 'Fees', Conxius: 88, IndustryAvg: 50, NicheCompetitor: 70 },
    ];

    expect(screen.getByRole('heading', { name: 'Ecosystem Benchmark' })).toBeInTheDocument();
    expect(screen.getByText('Feature Parity Matrix')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();

    await waitFor(() => {
      expect(JSON.parse(screen.getByTestId('radar-chart').getAttribute('data-chart-data') || 'null')).toEqual(chartData);
    });
    expect(screen.getByTestId('polar-angle-axis')).toHaveAttribute('data-data-key', 'subject');
    expect(screen.getAllByTestId('radar').map((node) => node.getAttribute('data-data-key'))).toEqual([
      'Conxius',
      'IndustryAvg',
    ]);
    await waitFor(() => {
      expect(screen.getByText('Strategic intelligence feed interrupted. Maintain local node synchronization.')).toBeInTheDocument();
    });
  });

  it('shows reserve data as unavailable instead of a synthetic allocation', async () => {
    renderWithContext(<ReserveSystem />);

    expect(screen.getByRole('heading', { name: /Sovereign Reserve Engine/ })).toBeInTheDocument();
    expect(screen.getByText('Reserve Allocation')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Reserve data unavailable')).toBeInTheDocument();
    });
    expect(screen.queryByText('Liquid (L-BTC)')).not.toBeInTheDocument();
    expect(screen.queryByText('Wormhole NTT')).not.toBeInTheDocument();
  });
});
