"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAccount, usePublicClient, useReadContracts } from "wagmi";
import { getAbiItem, zeroAddress, type Address } from "viem";
import { chain, FROM_BLOCK, isPreview, POOL, TOKEN } from "@/chain/config";
import { plumTokenAbi, stakingPoolAbi } from "@/chain/contracts";
import { dropPreview, isPreviewKey, previewNow } from "@/chain/preview";
import type { PoolState, StakerState } from "./rewards";

const pool = { address: POOL, abi: stakingPoolAbi, chainId: chain.id } as const;
const token = { address: TOKEN, abi: plumTokenAbi, chainId: chain.id } as const;

const events = [
  getAbiItem({ abi: stakingPoolAbi, name: "Staked" }),
  getAbiItem({ abi: stakingPoolAbi, name: "Unstaked" }),
  getAbiItem({ abi: stakingPoolAbi, name: "Claimed" }),
  getAbiItem({ abi: stakingPoolAbi, name: "Funded" }),
] as const;

/** The chain's clock minus this computer's, in milliseconds. */
let drift = 0;
export const chainMs = () => {
  const now = isPreview ? previewNow() : null;
  if (now === null) return Date.now() + drift;
  return Math.max(now * 1000, now * 1000 + (Date.now() % 1000));
};

export type Activity = { kind: "Staked" | "Unstaked" | "Claimed" | "Funded"; account: Address | null; amount: bigint; time: number; id: string };

export function usePool() {
  const { address } = useAccount();
  const client = usePublicClient({ chainId: chain.id });
  const who = address ?? zeroAddress;

  // Days left, "2 days ago" and what can be claimed all move with time, even when nothing on the chain changed.
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((count) => count + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const state = useReadContracts({
    allowFailure: false,
    contracts: [
      { ...pool, functionName: "totalStaked" },
      { ...pool, functionName: "rewardRate" },
      { ...pool, functionName: "periodFinish" },
      { ...pool, functionName: "lastUpdate" },
      { ...pool, functionName: "rewardPerTokenStored" },
      { ...pool, functionName: "owner" },
      { ...pool, functionName: "idleRewards" },
      { ...pool, functionName: "balanceOf", args: [who] },
      { ...pool, functionName: "rewards", args: [who] },
      { ...pool, functionName: "rewardPerTokenPaid", args: [who] },
      { ...token, functionName: "balanceOf", args: [who] },
      { ...token, functionName: "allowance", args: [who, POOL] },
      { ...token, functionName: "nextFaucetAt", args: [who] },
    ],
    query: { refetchInterval: 12_000, placeholderData: (previous) => previous },
  });

  const history = useQuery({
    queryKey: ["history", chain.id, POOL],
    refetchInterval: 12_000,
    queryFn: async () => {
      const [logs, latest] = await Promise.all([
        client!.getLogs({
          address: POOL,
          events,
          fromBlock: FROM_BLOCK,
          strict: true,
        }),
        client!.getBlock(),
      ]);
      drift = Number(latest.timestamp) * 1000 - Date.now();
      // Most nodes put the time on each log. Ask for the block only when they don't.
      const times = new Map<bigint, number>();
      for (const log of logs) if (log.blockTimestamp != null) times.set(log.blockNumber, Number(log.blockTimestamp));
      const missing = [...new Set(logs.map((log) => log.blockNumber))].filter((number) => !times.has(number));
      await Promise.all(missing.map(async (blockNumber) => times.set(blockNumber, Number((await client!.getBlock({ blockNumber })).timestamp))));

      const activity: Activity[] = [];
      const stakes = new Map<Address, bigint>();
      let period: { start: number; end: number } | null = null;
      for (const log of logs) {
        const time = times.get(log.blockNumber)!;
        const id = `${log.transactionHash}-${log.logIndex}`;
        if (log.eventName === "Funded") {
          const end = Number(log.args.periodFinish);
          period = { start: end - Number(log.args.duration), end };
          activity.push({ kind: "Funded", account: null, amount: log.args.amount, time, id });
          continue;
        }
        const { account, amount } = log.args;
        if (log.eventName === "Staked") stakes.set(account, (stakes.get(account) ?? 0n) + amount);
        if (log.eventName === "Unstaked") stakes.set(account, (stakes.get(account) ?? 0n) - amount);
        activity.push({ kind: log.eventName, account, amount, time, id });
      }
      const stakers = [...stakes].filter(([, amount]) => amount > 0n).sort(([, a], [, b]) => (a < b ? 1 : -1));
      return { activity: activity.reverse(), stakers, period };
    },
  });

  const [, , , , , owner, idleRewards, , , , wallet, allowance, nextFaucetAt] = state.data ?? [];
  const ready = state.data !== undefined;
  const poolState = useMemo<PoolState | null>(() => {
    if (!state.data) return null;
    const [totalStaked, rewardRate, periodFinish, lastUpdate, rewardPerTokenStored] = state.data;
    return { totalStaked, rewardRate, periodFinish, lastUpdate, rewardPerTokenStored };
  }, [state.data]);
  const staker = useMemo<StakerState>(
    () => ({ staked: state.data?.[7] ?? 0n, rewards: state.data?.[8] ?? 0n, paid: state.data?.[9] ?? 0n }),
    [state.data],
  );

  return {
    address,
    ready,
    failed: state.isError && !ready,
    retry: state.refetch,
    pool: poolState,
    staker,
    wallet: wallet ?? 0n,
    allowance: allowance ?? 0n,
    idleRewards: idleRewards ?? 0n,
    nextFaucetAt: Number(nextFaucetAt ?? 0n),
    isOwner: Boolean(address && owner && address.toLowerCase() === owner.toLowerCase()),
    history: history.data ?? null,
    historyFailed: history.isError && !history.data,
  };
}

export type Pool = ReturnType<typeof usePool>;

export function useRefresh() {
  const queries = useQueryClient();
  return useCallback(() => queries.invalidateQueries(), [queries]);
}

/** Two tabs share one saved chain, so follow what the other one does. */
export function useOtherTabs() {
  const refresh = useRefresh();
  useEffect(() => {
    if (!isPreview) return;
    const follow = (event: StorageEvent) => {
      if (!isPreviewKey(event.key)) return;
      dropPreview();
      void refresh();
    };
    addEventListener("storage", follow);
    return () => removeEventListener("storage", follow);
  }, [refresh]);
}
