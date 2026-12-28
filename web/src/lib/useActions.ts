"use client";

import { simulateContract, switchChain, waitForTransactionReceipt, writeContract } from "@wagmi/core";
import { useCallback, useState } from "react";
import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";
import { useConfig, useAccount } from "wagmi";
import { chain, POOL, TOKEN } from "@/chain/config";
import { plumTokenAbi, stakingPoolAbi } from "@/chain/contracts";
import { clock, tokens } from "./format";
import { useRefresh } from "./usePool";

export type Task = "stake" | "unstake" | "claim" | "fund" | "faucet";
export type Notice = { tone: "good" | "bad"; text: string; id: number };

/** Says what went wrong and what to do, in words. */
export function explain(error: unknown): string {
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) return "You cancelled it in your wallet. Nothing changed.";
    const reverted = error.walk((e) => e instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null;
    const args = reverted?.data?.args ?? [];
    switch (reverted?.data?.errorName) {
      case "ZeroAmount": return "Enter an amount above zero.";
      case "InsufficientStake": return `You have ${tokens(args[0] as bigint)} PLUM staked. Enter that or less.`;
      case "NothingToClaim": return "There is nothing to claim yet.";
      case "InvalidDuration": return "Choose between 1 and 730 days.";
      case "RateWouldDrop": return "That would slow down rewards stakers are already earning. Add more PLUM or use fewer days.";
      case "FaucetNotReady": return `The faucet opens for you again on ${clock(Number(args[0]))}.`;
      case "ERC20InsufficientBalance": return "Your wallet doesn't hold that much PLUM.";
      case "OwnableUnauthorizedAccount": return "Only the pool owner can do that.";
    }
  }
  return "It didn't go through, and nothing changed. Check your connection and try again.";
}

export function useActions() {
  const config = useConfig();
  const { address, chainId } = useAccount();
  const refresh = useRefresh();
  const [busy, setBusy] = useState<{ task: Task; step: string } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Goes up after each success. The plumb line swings on it. */
  const [beats, setBeats] = useState(0);
  // Stays the same between renders: the page renders every second, and a new one would restart the toast's timer.
  const dismiss = useCallback(() => setNotice(null), []);

  const run = useCallback(
    async (task: Task, steps: (send: (step: string, call: Call) => Promise<void>) => Promise<string>) => {
      if (!address) return false;
      setNotice(null);
      setBusy({ task, step: "Checking" });
      try {
        if (chainId !== chain.id) await switchChain(config, { chainId: chain.id });
        const done = await steps(async (step, call) => {
          setBusy({ task, step });
          // Checked as of the next block. As of the last one, rewards from the seconds since wouldn't exist yet.
          const { request } = await simulateContract(config, { ...call, account: address, chainId: chain.id, blockTag: "pending" } as never);
          const hash = await writeContract(config, request as never);
          const receipt = await waitForTransactionReceipt(config, { hash, chainId: chain.id });
          if (receipt.status !== "success") throw new Error("reverted");
        });
        await refresh();
        setNotice({ tone: "good", text: done, id: Date.now() });
        setBeats((count) => count + 1);
        return true;
      } catch (error) {
        await refresh();
        setNotice({ tone: "bad", text: explain(error), id: Date.now() });
        return false;
      } finally {
        setBusy(null);
      }
    },
    [address, chainId, config, refresh],
  );

  const pool = { address: POOL, abi: stakingPoolAbi };
  const token = { address: TOKEN, abi: plumTokenAbi };
  /** Approves first when needed. Returns how to name the step that follows. */
  const withApproval = async (send: Send, amount: bigint, allowance: bigint) => {
    if (allowance >= amount) return "";
    await send("Step 1 of 2, approving", { ...token, functionName: "approve", args: [POOL, amount] });
    return "Step 2 of 2, ";
  };

  return {
    busy, notice, beats, dismiss,
    stake: (amount: bigint, allowance: bigint) =>
      run("stake", async (send) => {
        const step = await withApproval(send, amount, allowance);
        await send(step ? `${step}staking` : "Staking", { ...pool, functionName: "stake", args: [amount] });
        return `Staked ${tokens(amount)} PLUM.`;
      }),
    unstake: (amount: bigint) =>
      run("unstake", async (send) => {
        await send("Unstaking", { ...pool, functionName: "unstake", args: [amount] });
        return `Unstaked ${tokens(amount)} PLUM. It's back in your wallet.`;
      }),
    claim: () =>
      run("claim", async (send) => {
        await send("Claiming", { ...pool, functionName: "claim" });
        return "Claimed. Your rewards are in your wallet.";
      }),
    fund: (amount: bigint, days: number, allowance: bigint) =>
      run("fund", async (send) => {
        const step = await withApproval(send, amount, allowance);
        await send(step ? `${step}funding` : "Funding", { ...pool, functionName: "fund", args: [amount, BigInt(days) * 86_400n] });
        return `Funded. Rewards now run for ${days} ${days === 1 ? "day" : "days"} from today.`;
      }),
    faucet: () =>
      run("faucet", async (send) => {
        await send("Sending", { ...token, functionName: "faucet" });
        return "1,000 test PLUM is in your wallet.";
      }),
  };
}

type Call = { address: `0x${string}`; abi: unknown; functionName: string; args?: readonly unknown[] };
type Send = (step: string, call: Call) => Promise<void>;
export type Actions = ReturnType<typeof useActions>;
