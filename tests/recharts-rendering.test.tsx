/**
* @vitest-environment jsdom
*/
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContext, initialAppState } from '../context';
import StackingManager from '../components/StackingManager';

interface RewardFixture {
  reward_cycle: number;
  reward_amount: string;
  burn_block_time: number;
}

let rewardHistory: RewardFixture[] = [];

const jsonResponse = (body: unknown): Response =>
  ({
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  }) as Response;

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
      if (url.includes('coingecko.com')) {
        return jsonResponse({ bitcoin: { usd: 60000 }, stacks: { usd: 2 } });
      }
      return { ok: false, status: 404, json: async () => ({}) } as Response;
    }),
  );
};

const originalResizeObserver = globalThis.ResizeObserver;
const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
const originalBoxMetrics = ['clientWidth', 'clientHeight', 'offsetWidth', 'offsetHeight'].map(
  (prop) => [prop, Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop)] as const,
);
const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
const animationFrameTimers = new Map<number, ReturnType<typeof globalThis.setTimeout>>();
let nextAnimationFrameHandle = 1;

const restoreGlobal = (key: string, value: unknown) => {
  if (value === undefined) {
    Reflect.deleteProperty(globalThis, key);
    return;
  }

  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value,
  });
};

class FixedResizeObserver {
  private readonly callback: ResizeObserverCallback;
  private active = true;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }

  observe(target: Element) {
    const rect = target.getBoundingClientRect();
    const entry = {
      target,
      contentRect: { width: rect.width, height: rect.height },
    } as ResizeObserverEntry;

    queueMicrotask(() => {
      if (this.active) this.callback([entry], this as unknown as ResizeObserver);
    });
  }

  unobserve() {}

  disconnect() {
    this.active = false;
  }
}

const renderStacking = () =>
  render(
    <AppContext.Provider
      value={
        {
          state: {
            ...initialAppState,
            language: 'en',
            network: 'mainnet',
            walletConfig: {
              stacksAddress: 'SP0000000000000000000000000000TEST',
              taprootAddress: 'bc1qtestrewardaddress000000000000000000000',
            },
          },
          notify: vi.fn(),
        } as never
      }
    >
      <StackingManager />
    </AppContext.Provider>,
  );

const getChartSurface = () =>
  document.querySelector<SVGSVGElement>('svg.recharts-surface[role="application"]');

const waitForChartSurface = async (): Promise<SVGSVGElement> => {
  await waitFor(
    () => {
      expect(getChartSurface()).not.toBeNull();
    },
    { timeout: 5000 },
  );
  const surface = getChartSurface();
  if (!surface) {
    throw new Error('Expected a Recharts chart surface');
  }
  return surface;
};

describe('real Recharts SVG rendering', () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, 'ResizeObserver', {
      configurable: true,
      writable: true,
      value: FixedResizeObserver,
    });

    HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
      const isTextMeasurement = this.id === 'recharts_measurement_span';
      const measuredTextWidth = Math.max((this.textContent?.length ?? 0) * 8, 8);
      return {
        bottom: 256,
        height: isTextMeasurement ? 16 : 256,
        left: 0,
        right: isTextMeasurement ? measuredTextWidth : 640,
        top: 0,
        width: isTextMeasurement ? measuredTextWidth : 640,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      };
    };

    // Recharts 3.11.3 measures the element's own layout box instead of reading
    // ResizeObserverEntry.contentRect, which is what 3.11.2 used. For content-box
    // that is clientWidth/clientHeight; the border-box path uses offsetWidth/offsetHeight.
    // jsdom performs no layout and reports all four as 0, so the chart never sizes.
    // Mirror the mocked rect into them.
    for (const [prop, read] of [
      ['clientWidth', (el: HTMLElement) => el.getBoundingClientRect().width],
      ['clientHeight', (el: HTMLElement) => el.getBoundingClientRect().height],
      ['offsetWidth', (el: HTMLElement) => el.getBoundingClientRect().width],
      ['offsetHeight', (el: HTMLElement) => el.getBoundingClientRect().height],
    ] as const) {
      Object.defineProperty(HTMLElement.prototype, prop, {
        configurable: true,
        get(this: HTMLElement) {
          return read(this);
        },
      });
    }

    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      const handle = nextAnimationFrameHandle++;
      const timeout = globalThis.setTimeout(() => {
        animationFrameTimers.delete(handle);
        callback(performance.now());
      }, 16);
      animationFrameTimers.set(handle, timeout);
      return handle;
    }) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((handle: number) => {
      const timeout = animationFrameTimers.get(handle);
      if (timeout === undefined) return;
      globalThis.clearTimeout(timeout);
      animationFrameTimers.delete(handle);
    }) as typeof cancelAnimationFrame;
  });

  afterAll(() => {
    for (const timeout of animationFrameTimers.values()) {
      globalThis.clearTimeout(timeout);
    }
    animationFrameTimers.clear();
    restoreGlobal('ResizeObserver', originalResizeObserver);
    HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    for (const [prop, descriptor] of originalBoxMetrics) {
      if (descriptor) {
        Object.defineProperty(HTMLElement.prototype, prop, descriptor);
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, prop);
      }
    }
    restoreGlobal('requestAnimationFrame', originalRequestAnimationFrame);
    restoreGlobal('cancelAnimationFrame', originalCancelAnimationFrame);
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    rewardHistory = [];
    installDeterministicFetch();
  });

  it('renders a named empty chart without a synthetic tick or area curve', async () => {
    renderStacking();

    const surface = await waitForChartSurface();

    expect(surface).toHaveAttribute('tabindex', '0');
    expect(surface.querySelector('title')).toHaveTextContent('Yield Performance');
    expect(surface.querySelector('desc')).toHaveTextContent('BTC rewards earned per stacking cycle.');
    expect(surface).toHaveAccessibleName('Yield Performance');
    expect(surface).toHaveAccessibleDescription('BTC rewards earned per stacking cycle.');
    expect(screen.getByTestId('yield-empty-fallback')).toHaveTextContent('—');
    expect(surface.querySelector('.recharts-area-curve')).toBeNull();
  });

  it('renders deterministic reward labels and non-empty Area paths', async () => {
    rewardHistory = [
      { reward_cycle: 301, reward_amount: '120000', burn_block_time: 1_721_433_600 },
      { reward_cycle: 302, reward_amount: '150000', burn_block_time: 1_722_643_200 },
      { reward_cycle: 303, reward_amount: '180000', burn_block_time: 1_723_852_800 },
    ];

    renderStacking();

    await waitForChartSurface();
    await waitFor(() => {
      const surface = getChartSurface();
      expect(surface).not.toBeNull();
      if (!surface) {
        return;
      }
      expect(surface).toHaveTextContent('#301');
      expect(surface).toHaveTextContent('#302');
      expect(surface).toHaveTextContent('#303');
      expect(surface.querySelector('.recharts-area-curve')).not.toBeNull();
      expect(surface.querySelector('.recharts-area-area')).not.toBeNull();
    }, { timeout: 5000 });

    const surface = getChartSurface();
    expect(surface).not.toBeNull();
    expect(surface?.querySelector('.recharts-area-curve')).toHaveAttribute('d');
    expect(surface?.querySelector('.recharts-area-area')).toHaveAttribute('d');
    expect(surface?.querySelector('.recharts-area-curve')?.getAttribute('d')).not.toBe('');
    expect(surface?.querySelector('.recharts-area-area')?.getAttribute('d')).not.toBe('');
  });
});
