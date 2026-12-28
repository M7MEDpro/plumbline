"use client";

import { useEffect, useRef } from "react";
import { tokens } from "@/lib/format";
import { earnedAt, type PoolState, type StakerState } from "@/lib/rewards";
import { chainMs } from "@/lib/usePool";

/** The rewards figure, moving between reads by the contract's own formula. */
export function LiveAmount({ pool, staker }: { pool: PoolState; staker: StakerState }) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(0n);
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = () => {
      if (!node.current) return;
      const due = earnedAt(pool, staker, chainMs());
      const gap = shown.current - due;
      // After a claim the figure runs down to zero instead of jumping there.
      shown.current = calm || gap < 10n ** 13n ? due : due + gap / 2n;
      const [whole, part] = tokens(shown.current, 6).split(".");
      node.current.dataset.long = String(whole.length > 6 ? 2 : whole.length > 4 ? 1 : 0);
      node.current.innerHTML = `${whole}<small>.${part}</small>`;
    };
    draw();
    const timer = setInterval(draw, calm ? 1000 : 70);
    return () => clearInterval(timer);
  }, [pool, staker]);

  return (
    <>
      <span className="sr">{tokens(earnedAt(pool, staker, chainMs()))} PLUM</span>
      <span ref={node} className="live" aria-hidden />
    </>
  );
}
