"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { motion } from "motion/react";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { formatUnits } from "viem";
import { clock, day, percent, readAmount, shortTokens } from "@/lib/format";
import { perDay, PRECISION, rewardsOver } from "@/lib/rewards";
import type { Actions } from "@/lib/useActions";
import { chainMs, type Pool } from "@/lib/usePool";
import { Spinner } from "./Hero";

type Tab = "stake" | "unstake" | "fund";
const names: Record<Tab, string> = { stake: "Stake", unstake: "Unstake", fund: "Fund" };

export function StakeForm({ pool, actions }: { pool: Pool; actions: Actions }) {
  const { openConnectModal } = useConnectModal();
  const [chosen, setTab] = useState<Tab>("stake");
  const [text, setText] = useState("");
  const [daysText, setDaysText] = useState("90");
  const [touched, setTouched] = useState(false);

  const tabs: Tab[] = pool.isOwner ? ["stake", "unstake", "fund"] : ["stake", "unstake"];
  const tab = tabs.includes(chosen) ? chosen : "stake";
  const available = tab === "unstake" ? pool.staker.staked : pool.wallet;
  const amount = readAmount(text);
  const days = /^\d{1,4}$/.test(daysText) ? Number(daysText) : 0;
  const busy = actions.busy !== null;
  const mine = actions.busy?.task === tab;
  const now = chainMs() / 1000;

  // Funding with nothing new is fine when rewards are waiting from a time nobody was staked.
  const nothing = amount === null || (amount === 0n && !(tab === "fund" && pool.idleRewards > 0n));
  const problem = !pool.address ? null
    : text !== "" && amount === null ? "Enter an amount in numbers, like 250 or 0.5."
    : text !== "" && nothing ? "Enter an amount above zero."
    : amount !== null && amount > available
      ? tab === "unstake" ? `You have ${shortTokens(available)} PLUM staked.` : `Your wallet holds ${shortTokens(available)} PLUM.`
    : tab === "fund" && (days < 1 || days > 730) ? "Choose between 1 and 730 days."
    : null;

  function change(next: Tab) {
    setTab(next);
    setText("");
    setTouched(false);
  }

  function arrow(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
    change(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pool.address) return openConnectModal?.();
    setTouched(true);
    if (problem || nothing || busy) return document.getElementById("amount")?.focus();
    const done = tab === "stake" ? await actions.stake(amount, pool.allowance)
      : tab === "unstake" ? await actions.unstake(amount)
      : await actions.fund(amount, days, pool.allowance);
    if (done) {
      setText("");
      setTouched(false);
    }
  }

  const label = !pool.address ? "Connect wallet"
    : text === "" ? { stake: "Stake PLUM", unstake: "Unstake PLUM", fund: "Fund the pool" }[tab]
    : { stake: "Stake", unstake: "Unstake", fund: "Fund" }[tab] + (amount ? ` ${shortTokens(amount)} PLUM` : "");
  const showProblem = problem && (touched || text !== "");
  const after = preview(pool, tab, nothing || problem ? null : amount, days);
  const portion = (part: bigint) => setText(formatUnits((available * part) / 100n, 18));

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="tabs" role="tablist" aria-label="What to do" onKeyDown={arrow}>
        {tabs.map((name) => (
          <button key={name} id={`tab-${name}`} type="button" role="tab" aria-selected={tab === name} aria-controls="panel"
            tabIndex={tab === name ? 0 : -1} onClick={() => change(name)} disabled={busy}>
            {names[name]}
            {tab === name && <motion.i layoutId="tab" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
          </button>
        ))}
      </div>

      <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <div className="row">
          <label htmlFor="amount">{tab === "fund" ? "Rewards to add" : "Amount"}</label>
          {pool.address && <span>{tab === "unstake" ? "Staked" : "In your wallet"} {shortTokens(available)}</span>}
        </div>
        <div className={`field${showProblem ? " wrong" : ""}`}>
          <input id="amount" inputMode="decimal" autoComplete="off" placeholder="0" value={text} disabled={busy}
            onChange={(event) => setText(event.target.value)} aria-invalid={Boolean(showProblem)} aria-describedby="hint" />
          <span className="coin"><Plum /> PLUM</span>
        </div>
        <div className="parts" role="group" aria-label="Fill in part of what you have">
          {[25n, 50n, 75n, 100n].map((part) => (
            <button key={String(part)} type="button" onClick={() => portion(part)} disabled={busy || available === 0n}>
              {part === 100n ? "Max" : `${part}%`}
            </button>
          ))}
        </div>

        {tab === "fund" && (
          <>
            <div className="row"><label htmlFor="days">Days to release it over</label></div>
            <div className="field small">
              <input id="days" inputMode="numeric" autoComplete="off" value={daysText} disabled={busy}
                onChange={(event) => setDaysText(event.target.value.trim())} />
              <span>days</span>
            </div>
          </>
        )}

        <dl className="after">
          {after.rows.map(([name, value]) => (
            <div key={name}><dt>{name}</dt><dd className={value ? "" : "none"}>{value || "None yet"}</dd></div>
          ))}
        </dl>
        <p id="hint" className={`hint${showProblem || after.slow ? " bad" : ""}`} aria-live="polite">{showProblem ? problem : after.note}</p>

        <button className="plum" type="submit" disabled={busy || (!pool.address && !openConnectModal)} aria-busy={mine}>
          {mine ? <><Spinner /> {actions.busy!.step}</> : label}
        </button>
      </div>

      {pool.address && !pool.isOwner && tab === "stake" && (
        <p className="faucet">
          {pool.nextFaucetAt > now ? `The faucet opens for you again on ${clock(pool.nextFaucetAt)}.` : (
            <>Need more test tokens? <button type="button" onClick={() => actions.faucet()} disabled={busy}>
              {actions.busy?.task === "faucet" ? "Sending" : "Get 1,000 PLUM"}</button></>
          )}
        </p>
      )}
    </form>
  );
}

type Row = [string, string];

/** What will be true once the button is pressed, updated while typing. */
function preview(pool: Pool, tab: Tab, amount: bigint | null, days: number): { rows: Row[]; note: string; slow: boolean } {
  const state = pool.pool;
  if (!state) return { rows: [], note: "Loading the pool.", slow: false };
  const now = BigInt(Math.floor(chainMs() / 1000));
  const left = state.periodFinish > now ? state.periodFinish - now : 0n;
  const end = day(Number(state.periodFinish));

  if (tab === "fund") {
    const seconds = BigInt(days) * 86_400n;
    const rate = days > 0 ? ((amount ?? 0n) * PRECISION + pool.idleRewards + left * state.rewardRate) / seconds : 0n;
    const current = left > 0n ? state.rewardRate : 0n;
    const slow = amount !== null && rate < current;
    return {
      rows: [
        ["Released a day now", shortTokens(perDay(current))],
        ["Released a day after", amount === null ? "" : shortTokens(perDay(rate))],
        ["Runs until", amount === null || days < 1 ? "" : day(Number(now + seconds))],
      ],
      note: slow ? "That's less than the stakers get now, so the contract will refuse it. Add more or use fewer days." : "What's left of this period is added to the new one.",
      slow,
    };
  }

  const change = amount ?? 0n;
  const unstaking = tab === "unstake";
  const mine = unstaking ? pool.staker.staked - (change > pool.staker.staked ? pool.staker.staked : change) : pool.staker.staked + change;
  const all = state.totalStaked - pool.staker.staked + mine;
  const show = amount !== null || pool.staker.staked > 0n;
  return {
    rows: [
      ["Earning a day", show ? shortTokens(rewardsOver(state.rewardRate, mine, all, left > 0n ? 86_400n : 0n)) : ""],
      [`Earned by ${end}`, show ? shortTokens(rewardsOver(state.rewardRate, mine, all, left)) : ""],
      ["Share of the pool", show ? percent(mine, all) : ""],
    ],
    note: left === 0n && !unstaking ? "The reward period is over. New stakes earn once the pool is funded again."
      : unstaking ? "No waiting time and no fee. Rewards you've earned stay ready to claim."
      : "No lock and no fee. Figures change as others join or leave.",
    slow: false,
  };
}

const Plum = () => (
  <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden>
    <circle cx="14" cy="15.5" r="12" fill="#6f2a50" />
    <path d="M14 3.5c-5 6-5 17 0 24-7-1-12-5.5-12-12s5-12 12-12z" fill="#4a1534" />
    <path d="M14 5c0-3 2.5-5 7-5 0 4-3 6-7 5z" fill="#5d7f35" />
  </svg>
);
