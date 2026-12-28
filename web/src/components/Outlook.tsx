"use client";

import { motion, useInView } from "motion/react";
import { useRef, useState, type PointerEvent } from "react";
import { parseEther } from "viem";
import { day, shortTokens } from "@/lib/format";
import { rewardsOver, type PoolState } from "@/lib/rewards";
import { chainMs, type Pool } from "@/lib/usePool";

const STEPS = 200;
/** How much of the chart's height the steepest line uses. */
const ROOM = 0.86;

export function Outlook({ pool }: { pool: Pool }) {
  if (!pool.pool) return <section className="outlook" id="outlook" aria-busy="true"><div className="wrap"><h2>Tilt your line</h2></div></section>;
  return <Tilt pool={pool} state={pool.pool} />;
}

/** Lets someone tilt their own line: more staked, steeper line. */
function Tilt({ pool, state }: { pool: Pool; state: PoolState }) {
  const [step, setStep] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const plot = useRef<HTMLDivElement>(null);
  const seen = useInView(plot, { once: true, amount: 0.3 });

  const { staked } = pool.staker;
  const owned = staked + pool.wallet;
  const most = pool.address && owned > 0n && !pool.isOwner ? owned : parseEther("5000");
  const at = step ?? (staked > 0n && staked <= most ? Math.max(1, Number((staked * BigInt(STEPS)) / most)) : STEPS / 2);
  const amountAt = (value: number) => (most * BigInt(value)) / BigInt(STEPS);
  const picked = step === null && staked > 0n && staked <= most ? staked : amountAt(at);

  const start = Math.floor(chainMs() / 1000);
  const finish = Number(state.periodFinish);
  const left = BigInt(Math.max(0, finish - start));
  const others = state.totalStaked - staked;
  const total = (amount: bigint) => rewardsOver(state.rewardRate, amount, others + amount, left);
  const top = total(most);
  const part = (amount: bigint) => (top === 0n ? 0 : Number((total(amount) * 10_000n) / top) / 10_000);
  const rise = part(picked) * ROOM * 100;
  const end = day(finish);

  /** The step whose line ends closest to the pointer. */
  function drag(event: PointerEvent) {
    if (!held || !plot.current) return;
    const box = plot.current.getBoundingClientRect();
    const goal = (box.bottom - event.clientY) / box.height / ROOM;
    let low = 1;
    let high = STEPS;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (part(amountAt(middle)) < goal) low = middle + 1;
      else high = middle;
    }
    setStep(low);
  }

  return (
    <section className="outlook" id="outlook">
      <div className="wrap">
        <div className="say">
          <h2>Tilt your line</h2>
          {left === 0n ? <p>The reward period is over. The line starts again when the pool is funded.</p> : (
            <>
              <p>Stake <b>{shortTokens(picked, 0)} PLUM</b> from now and by {end} you&rsquo;d have earned</p>
              <p className="sum">{shortTokens(total(picked), 0)} <small>PLUM</small></p>
              <p>if the rest of the pool stays as it is. More staked makes the line steeper. Rewards never join your stake, so it never curves.</p>
            </>
          )}
          <label htmlFor="tilt">Amount staked</label>
          <input id="tilt" type="range" min={1} max={STEPS} value={at} disabled={left === 0n}
            style={{ "--fill": `${(at / STEPS) * 100}%` } as React.CSSProperties}
            onChange={(event) => setStep(Number(event.target.value))} aria-valuetext={`${shortTokens(picked, 0)} PLUM`} />
        </div>
        <div className="chart" aria-hidden>
          <div className="plot" ref={plot}>
            <motion.svg viewBox="0 0 100 100" preserveAspectRatio="none" initial={{ clipPath: "inset(-10% 100% -10% 0%)" }}
              animate={{ clipPath: seen ? "inset(-10% -10% -10% 0%)" : "inset(-10% 100% -10% 0%)" }} transition={{ duration: 1.1, ease: [0.3, 0, 0.2, 1] }}>
              {[14, 35.5, 57, 78.5].map((y) => <path key={y} d={`M0 ${y}H100`} className="grid" />)}
              <path d={`M0 100L100 ${100 - ROOM * 100}`} className="limit" />
              <path d={`M0 100L100 ${100 - rise}V100z`} className="under" />
              <path d={`M0 100L100 ${100 - rise}`} className="line" />
            </motion.svg>
            {left > 0n && (
              <div className={`knob${held ? " held" : ""}`} style={{ bottom: `${rise}%` }}
                onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setHeld(true); }}
                onPointerMove={drag} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}>
                <i />
                <span>{shortTokens(total(picked), 0)}</span>
              </div>
            )}
          </div>
          <div className="dates"><span>Today</span><span>{day((start + finish) / 2)}</span><span>{end}</span></div>
        </div>
      </div>
    </section>
  );
}
