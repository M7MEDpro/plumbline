/** The contract's own sums, repeated here so the figure on screen can move between reads. */
export const PRECISION = 10n ** 36n;

export type PoolState = {
  totalStaked: bigint; rewardRate: bigint; periodFinish: bigint; lastUpdate: bigint; rewardPerTokenStored: bigint;
};
export type StakerState = { staked: bigint; rewards: bigint; paid: bigint };

/** What `earned` would return at `ms`, milliseconds since 1970 on the chain's clock. */
export function earnedAt(pool: PoolState, staker: StakerState, ms: number): bigint {
  const end = pool.periodFinish * 1000n;
  const now = BigInt(Math.floor(ms));
  const elapsed = (now < end ? now : end) - pool.lastUpdate * 1000n;
  const perToken = pool.totalStaked === 0n || elapsed <= 0n
    ? pool.rewardPerTokenStored
    : pool.rewardPerTokenStored + (elapsed * pool.rewardRate) / (pool.totalStaked * 1000n);
  return staker.rewards + (staker.staked * (perToken - staker.paid)) / PRECISION;
}

/** Tokens released a day. Rounded to the nearest unit, because the stored rate is cut a hair short. */
export const perDay = (rate: bigint): bigint => (rate * 86_400n + PRECISION / 2n) / PRECISION;

/** Rewards over `seconds` for `staked`, if the pool holds `total` the whole time. */
export function rewardsOver(rewardRate: bigint, staked: bigint, total: bigint, seconds: bigint): bigint {
  if (total === 0n || seconds <= 0n) return 0n;
  return (rewardRate * seconds * staked) / total / PRECISION;
}
