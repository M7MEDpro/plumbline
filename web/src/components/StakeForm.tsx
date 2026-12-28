"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { motion } from "motion/react";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { formatUnits } from "viem";
import { clock, day, readAmount, shortTokens, tokens } from "@/lib/format";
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
          <span>PLUM</span>
          <button type="button" onClick={() => setText(formatUnits(available, 18))} disabled={busy || available === 0n}>Max</button>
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

        <p id="hint" className={`hint${showProblem ? " bad" : ""}`} aria-live="polite">
          {showProblem ? problem : <Hint pool={pool} tab={tab} amount={nothing ? null : amount} days={days} />}
        </p>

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

/** One line on what the button will do, with the numbers for what was typed. */
function Hint({ pool, tab, amount, days }: { pool: Pool; tab: Tab; amount: bigint | null; days: number }) {
  const state = pool.pool;
  if (!state) return <>Loading the pool.</>;
  const now = BigInt(Math.floor(chainMs() / 1000));
  const running = now < state.periodFinish;

  if (tab === "fund") {
    const left = running ? (state.periodFinish - now) * state.rewardRate : 0n;
    const rate = days > 0 ? ((amount ?? 0n) * PRECISION + pool.idleRewards + left) / (BigInt(days) * 86_400n) : 0n;
    const daily = (value: bigint) => shortTokens(perDay(value));
    if (amount === null) return <>Now releasing {running ? daily(state.rewardRate) : "0"} PLUM a day. What&rsquo;s left is added to the new period.</>;
    if (running && rate < state.rewardRate) {
      return <>This would release {daily(rate)} a day, less than the {daily(state.rewardRate)} stakers get now. Add more or use fewer days.</>;
    }
    return <>Releases {daily(rate)} PLUM a day for {days} {days === 1 ? "day" : "days"}.</>;
  }
  if (!running) return tab === "stake" ? <>The reward period is over, so new stakes don&rsquo;t earn until the pool is funded again.</> : <>Your stake goes back to your wallet. Rewards stay ready to claim.</>;
  if (tab === "unstake") return <>No waiting time and no fee. Rewards you&rsquo;ve earned stay ready to claim.</>;
  if (amount === null) return <>No lock and no fee. The first time, your wallet asks twice: once to approve, once to stake.</>;
  const daily = rewardsOver(state.rewardRate, pool.staker.staked + amount, state.totalStaked + amount, 86_400n);
  return <>You&rsquo;d earn about {tokens(daily)} PLUM a day until {day(Number(state.periodFinish))}, less if others join.</>;
}
