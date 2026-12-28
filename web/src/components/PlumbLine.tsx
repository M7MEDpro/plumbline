"use client";

import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { day } from "@/lib/format";
import { chainMs } from "@/lib/usePool";

const TOP = 16;
const RUN = 64;

/** A weight on a thread. It hangs lower as the reward period runs, and swings when something is sent. */
export function PlumbLine({ period, beats }: { period: { start: number; end: number } | null; beats: number }) {
  const calm = useReducedMotion();
  const drop = useSpring(0, { stiffness: 38, damping: 11 });
  const angle = useMotionValue(0);
  const height = useTransform(drop, (value) => `${TOP + value * RUN}%`);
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

  const days = period ? Math.ceil(Math.max(0, period.end - chainMs() / 1000) / 86_400) : 0;
  // One mark a week, or fewer for long periods.
  const weeks = period ? Math.min(26, Math.max(4, Math.round((period.end - period.start) / 604_800))) : 0;

  return (
    <div className="plumb" role="img" aria-label={period ? `Rewards run from ${day(period.start)} to ${day(period.end)}. ${days} days left.` : "Reward period"}>
      {period && (
        <div className="scale" aria-hidden>
          {Array.from({ length: weeks + 1 }, (_, week) => (
            <i key={week} className={week / weeks <= done ? "past" : ""} style={{ top: `${TOP + (week / weeks) * RUN}%` }} />
          ))}
          <span style={{ top: `${TOP}%` }}>{day(period.start)}<em>Rewards began</em></span>
          <span style={{ top: `${TOP + RUN}%` }}>{day(period.end)}<em>{done >= 1 ? "Rewards ended" : "Rewards end"}</em></span>
          {done > 0.09 && done < 0.91 && (
            <motion.span className="today" style={{ top: height }}>{days} days left</motion.span>
          )}
        </div>
      )}
      <motion.div className="hang" style={{ height, rotate: angle }} aria-hidden>
        <i />
        <Weight />
      </motion.div>
    </div>
  );
}

/** Turned brass, lit from the left. */
const Weight = () => (
  <svg viewBox="0 0 72 128" width="72" height="128">
    <path d="M31 0h10v9H31z" fill="#b67a16" />
    <path d="M26 9h20v7H26z" fill="#f7c95f" />
    <path d="M36 9h10v7H36z" fill="#d18f22" />
    <path d="M14 16h44l4 9H10z" fill="#f9d47c" />
    <path d="M36 16h22l4 9H36z" fill="#dc9a2a" />
    <path d="M10 25h52v24L36 122 10 49z" fill="#f3b63f" />
    <path d="M10 25h13v24l13 73L10 49z" fill="#ffd27a" />
    <path d="M36 25h15v24l-15 73z" fill="#dc9a2a" />
    <path d="M51 25h11v24l-26 73 15-73z" fill="#b67a16" />
    <path d="M10 45h52v5l-.8 2H10.8L10 50z" fill="#7c4a12" opacity=".5" />
    <path d="M32.4 112 36 122l3.6-10z" fill="#fff" opacity=".85" />
    <path d="M36 128l-2-7h4z" fill="#e9dfe5" />
  </svg>
);
