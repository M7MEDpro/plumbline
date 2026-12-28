"use client";

import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { day } from "@/lib/format";
import { chainMs } from "@/lib/usePool";

/** A weight on a thread. It hangs lower as the reward period runs, and swings when something is sent. */
export function PlumbLine({ period, beats }: { period: { start: number; end: number } | null; beats: number }) {
  const calm = useReducedMotion();
  const drop = useSpring(0, { stiffness: 38, damping: 11 });
  const angle = useMotionValue(0);
  const height = useTransform(drop, (value) => `${14 + value * 72}%`);
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (!period) return;
    const move = () => {
      const progress = Math.min(1, Math.max(0, (chainMs() / 1000 - period.start) / (period.end - period.start)));
      setDone(progress);
      if (calm) drop.jump(progress);
      else drop.set(progress);
    };
    move();
    const timer = setInterval(move, 1000);
    return () => clearInterval(timer);
  }, [period, drop, calm]);

  useEffect(() => {
    if (calm) return;
    // A real pendulum: weak spring, very little friction, and it always comes back to straight.
    const swing = animate(angle, 0, { type: "spring", stiffness: 9, damping: 0.85, mass: 1, velocity: beats ? 34 : 16, restDelta: 0.01 });
    return () => swing.stop();
  }, [beats, angle, calm]);

  const left = period ? Math.max(0, Math.ceil(period.end - chainMs() / 1000)) : 0;
  const days = Math.ceil(left / 86_400);

  return (
    <div className="plumb" role="img" aria-label={period ? `Rewards run from ${day(period.start)} to ${day(period.end)}. ${days} days left.` : "Reward period"}>
      {period && (
        <div className="scale" aria-hidden>
          <span style={{ top: "14%" }}>{day(period.start)}<em>Rewards began</em></span>
          <span style={{ top: "86%" }}>{day(period.end)}<em>{done >= 1 ? "Rewards ended" : "Rewards end"}</em></span>
        </div>
      )}
      <motion.div className="hang" style={{ height, rotate: angle }} aria-hidden>
        <i />
        <svg viewBox="0 0 44 76" width="44" height="76">
          <path d="M18 0h8v7h-8z" fill="#c98a1e" />
          <path d="M9 7h26l3 21-16 46L6 28z" fill="#f3b63f" />
          <path d="M22 7h13l3 21-16 46z" fill="#dc9a2a" />
          <path d="M6 28h32l-1 6H8z" fill="#4a1534" opacity=".2" />
        </svg>
      </motion.div>
      {period && done > 0.07 && done < 0.93 && (
        <motion.span className="today" style={{ top: height }} aria-hidden>
          {days} days left
        </motion.span>
      )}
    </div>
  );
}
