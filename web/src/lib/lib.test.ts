import { parseEther } from "viem";
import { describe, expect, it } from "vitest";
import { percent, readAmount, shortTokens, tokens } from "./format";
import { earnedAt, perDay, PRECISION, rewardsOver } from "./rewards";

describe("amounts", () => {
  it("cuts instead of rounding up", () => {
    expect(tokens(parseEther("1234567.999"), 2)).toBe("1,234,567.99");
    expect(tokens(0n, 6)).toBe("0.000000");
    expect(shortTokens(parseEther("1200"))).toBe("1,200");
    expect(shortTokens(parseEther("100"), 0)).toBe("100");
    expect(shortTokens(1n)).toBe("under 0.01");
  });
  it("reads what people type", () => {
    expect(readAmount("1,000.5")).toBe(parseEther("1000.5"));
    expect(readAmount(".5")).toBe(parseEther("0.5"));
    expect(readAmount(" 7 ")).toBe(parseEther("7"));
    for (const bad of ["", ".", "-1", "1e5", "abc", "1.2.3", "0.1234567890123456789"]) expect(readAmount(bad)).toBeNull();
  });
  it("shows small shares honestly", () => {
    expect(percent(1n, 10n ** 9n)).toBe("under 0.01%");
    expect(percent(1n, 4n)).toBe("25%");
    expect(percent(0n, 0n)).toBe("0%");
  });
});

describe("rewards between reads", () => {
  const pool = { totalStaked: parseEther("100"), rewardRate: parseEther("1") * PRECISION, periodFinish: 1_000n, lastUpdate: 0n, rewardPerTokenStored: 0n };
  const staker = { staked: parseEther("25"), rewards: 0n, paid: 0n };
  it("grows by share and stops at the end", () => {
    expect(earnedAt(pool, staker, 4_000)).toBe(parseEther("1"));
    expect(earnedAt(pool, staker, 4_500)).toBe(parseEther("1.125"));
    expect(earnedAt(pool, staker, 9_999_999)).toBe(parseEther("250"));
  });
  it("shows a daily rate without the rounding dust", () => {
    const rate = (parseEther("90000") * PRECISION) / (90n * 86_400n);
    expect(tokens(perDay(rate))).toBe("1,000.00");
  });
  it("doesn't divide by an empty pool", () => {
    expect(earnedAt({ ...pool, totalStaked: 0n }, { ...staker, staked: 0n, rewards: 5n }, 4_000)).toBe(5n);
    expect(rewardsOver(pool.rewardRate, 1n, 0n, 10n)).toBe(0n);
  });
});
