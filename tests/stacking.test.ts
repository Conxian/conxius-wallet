import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { estimateStackingApy, fetchPoxInfo, fetchRewardHistory } from "../services/stacking";

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const fail = (status: number) => ({ ok: false, status, json: async () => ({}) });

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("stacking service (real parsing over deterministic API responses)", () => {
  it("maps the Hiro /v2/pox payload into PoxCycleInfo", async () => {
    fetchMock.mockResolvedValue(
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
    if (!info) throw new Error("expected PoX info");
    expect(info.currentCycle).toBe(110);
    expect(info.totalStacked).toBe(800000000000000);
    expect(info.nextCycleIn).toBe(1000);
    expect(info.minThreshold).toBe(125000000000);
    expect(info.blocksPerCycle).toBe(2100);
  });

  it("returns null instead of synthetic defaults when the PoX API errors", async () => {
    fetchMock.mockResolvedValue(fail(400));
    expect(await fetchPoxInfo("mainnet")).toBeNull();
  });

  it("returns null reward history when the provider errors", async () => {
    fetchMock.mockResolvedValue(fail(400));
    expect(await fetchRewardHistory("bc1qexample", "mainnet", 8)).toBeNull();
  });

  it("maps reward history and converts microBTC to BTC", async () => {
    fetchMock.mockResolvedValue(
      ok({ results: [{ reward_cycle: 110, reward_amount: "5000000", burn_block_time: 1700000000 }] }),
    );

    const rewards = await fetchRewardHistory("bc1qexample", "mainnet", 8);
    if (!rewards) throw new Error("expected reward history");
    expect(rewards).toHaveLength(1);
    expect(rewards[0].cycle).toBe("#110");
    expect(rewards[0].btc).toBeCloseTo(0.05, 6);
  });

  it("computes a capped APY from PoX + prices", async () => {
    fetchMock
      .mockResolvedValueOnce(ok({ current_cycle: { id: 110, stacked_ustx: "1000000000000" } }))
      .mockResolvedValueOnce(ok({ bitcoin: { usd: 60000 }, stacks: { usd: 1.5 } }));

    const apy = await estimateStackingApy("mainnet");
    expect(apy).toBeGreaterThan(0);
    expect(apy).toBeLessThanOrEqual(25);
  });

  it("returns 0 APY when nothing is stacked", async () => {
    fetchMock.mockResolvedValueOnce(ok({ current_cycle: { id: 1, stacked_ustx: "0" } }));
    expect(await estimateStackingApy("mainnet")).toBe(0);
  });
});
