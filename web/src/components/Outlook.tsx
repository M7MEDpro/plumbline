"use client";

import { useState } from "react";
import { parseEther } from "viem";
import { day, shortTokens } from "@/lib/format";
import { rewardsOver } from "@/lib/rewards";
import { chainMs, type Pool } from "@/lib/usePool";

const STEPS = 200;

/** Lets someone tilt their own line: more staked, steeper line. */
export function Outlook({ pool }: { pool: Pool }) {
  const [step, setStep] = useState<number | null>(null);
  const state = pool.pool;
  if (!state) return <section className="wrap outlook" id="outlook" aria-busy="true"><h2>Your line</h2></section>;

  const { staked } = pool.staker;
  const held = staked + pool.wallet;
  const most = pool.address && held > 0n && !pool.isOwner ? held : parseEther("5000");
  const at = step ?? (staked > 0n && staked <= most ? Number((staked * BigInt(STEPS)) / most) : STEPS / 5);
  const picked = step === null && staked > 0n && staked <= most ? staked : (most * BigInt(at)) / BigInt(STEPS);

  const now = BigInt(Math.floor(chainMs() / 1000));
  const left = state.periodFinish > now ? state.periodFinish - now : 0n;
  const others = state.totalStaked - staked;
  const total = (amount: bigint) => rewardsOver(state.rewardRate, amount, others + amount, left);
  const top = total(most);
  const rise = top === 0n ? 0 : Number((total(picked) * 1000n) / top) / 10;
  const end = day(Number(state.periodFinish));

  return (
    <section className="wrap outlook" id="outlook">
      <div className="say">
        <h2>Tilt your line</h2>
        {left === 0n ? <p>The reward period is over. The line starts again when the pool is funded.</p> : (
          <>
            <p>With <b>{shortTokens(picked, 0)} PLUM</b> staked from now, you&rsquo;d have earned</p>
            <p className="sum">{shortTokens(total(picked))} PLUM</p>
            <p>by {end}, if the rest of the pool stays as it is. Staking more makes the line steeper. Rewards never join your stake, so it never curves.</p>
          </>
        )}
        <label htmlFor="tilt">Amount staked</label>
        <input id="tilt" type="range" min={1} max={STEPS} value={Math.max(1, at)} disabled={left === 0n}
          style={{ "--fill": `${(at / STEPS) * 100}%` } as React.CSSProperties}
          onChange={(event) => setStep(Number(event.target.value))} aria-valuetext={`${shortTokens(picked, 0)} PLUM`} />
      </div>
      <figure className="chart" aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {[25, 50, 75].map((y) => <path key={y} d={`M0 ${y}H100`} className="grid" />)}
          <path d={`M0 100L100 ${100 - rise * 0.88}V100z`} className="under" />
          <path d={`M0 100L100 ${100 - rise * 0.88}`} className="line" />
        </svg>
        <span className="tip" style={{ bottom: `${rise * 0.88}%` }}>{shortTokens(total(picked), 0)}</span>
        <figcaption><span>Today</span><span>{end}</span></figcaption>
      </figure>
    </section>
  );
}
