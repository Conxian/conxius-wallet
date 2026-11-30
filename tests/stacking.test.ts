import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchWithRetry } = vi.hoisted(() => ({ fetchWithRetry: vi.fn() }));

vi.mock("../services/network", () => ({
  endpointsFor: () => ({ STX_API: "https://stacks.example" }),
  fetchWithRetry,
}));

import { estimateStackingApy, fetchPoxInfo, fetchRewardHistory } from "../services/stacking";

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

beforeEach(() => fetchWithRetry.mockReset());

describe("stacking service (real parsing over deterministic API responses)", () => {
  it("maps the Hiro /v2/pox payload into PoxCycleInfo", async () => {
    fetchWithRetry.mockResolvedValue(
      ok({
        current_cycle: { id: 110, stacked_ustx: "800000000000000", total_weight: 4000 },
        reward_cycle_length: 2100,
        current_burnchain_block_height: 830000,
        next_cycle: {
          reward_phase_start_block_height: 831000,
          min_threshold_ustx: "125000000000",
        },
      }),
    );

    const info = await fetchPoxInfo("mainnet");
    expect(info.currentCycle).toBe(110);
    expect(info.totalStacked).toBe(800000000000000);
    expect(info.nextCycleIn).toBe(1000);
    expect(info.minThreshold).toBe(125000000000);
    expect(info.blocksPerCycle).toBe(2100);
  });

  it("falls back to defaults when the PoX API errors", async () => {
    fetchWithRetry.mockResolvedValue({ ok: false, status: 503, json: async () => ({}) });
    const info = await fetchPoxInfo("mainnet");
    expect(info.currentCycle).toBe(0);
    expect(info.rewardSlots).toBe(4000);
  });

  it("maps reward history and converts microBTC to BTC", async () => {
    fetchWithRetry.mockResolvedValue(
      ok({ results: [{ reward_cycle: 110, reward_amount: "5000000", burn_block_time: 1700000000 }] }),
    );

    const rewards = await fetchRewardHistory("bc1qexample", "mainnet", 8);
    expect(rewards).toHaveLength(1);
    expect(rewards[0].cycle).toBe("#110");
    expect(rewards[0].btc).toBeCloseTo(0.05, 6);
  });

  it("computes a capped APY from PoX + prices", async () => {
    fetchWithRetry
      .mockResolvedValueOnce(ok({ current_cycle: { id: 110, stacked_ustx: "1000000000000" } }))
      .mockResolvedValueOnce(ok({ bitcoin: { usd: 60000 }, stacks: { usd: 1.5 } }));

    const apy = await estimateStackingApy("mainnet");
    expect(apy).toBeGreaterThan(0);
    expect(apy).toBeLessThanOrEqual(25);
  });

  it("returns 0 APY when nothing is stacked", async () => {
    fetchWithRetry.mockResolvedValueOnce(ok({ current_cycle: { id: 1, stacked_ustx: "0" } }));
    expect(await estimateStackingApy("mainnet")).toBe(0);
  });
});
