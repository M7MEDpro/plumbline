"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { ago, percent, shortAddress, shortTokens } from "@/lib/format";
import { chainMs, type Pool } from "@/lib/usePool";

const shades = ["#4a1534", "#6f2a50", "#93496f", "#b4708f", "#cf9ab1", "#e2c2cf"];
const YOU = "#5d7f35";
const SHOWN = 6;

export function PoolSection({ pool }: { pool: Pool }) {
  const { pool: state, history, address } = pool;
  const [over, setOver] = useState<string | null>(null);
  const now = chainMs() / 1000;
  const isYou = (account: string | null) => Boolean(address && account && account.toLowerCase() === address.toLowerCase());

  // The largest few, always you, and everyone else together.
  const all = history?.stakers ?? [];
  const named = all.filter(([account], index) => index < SHOWN - 1 || isYou(account));
  const rest = all.filter((staker) => !named.includes(staker));
  const slices = named.map(([account, amount], index) => ({
    id: account as string, name: isYou(account) ? "You" : shortAddress(account), amount, color: isYou(account) ? YOU : shades[Math.min(index, 5)],
  }));
  if (rest.length > 0) slices.push({ id: "rest", name: `${rest.length} more`, amount: rest.reduce((sum, [, amount]) => sum + amount, 0n), color: shades[5] });
  const total = state?.totalStaked ?? 0n;
  const size = (amount: bigint) => (total === 0n ? 0 : Number((amount * 100_000n) / total) / 1000);
  const picked = slices.find(({ id }) => id === over);
  let turned = 0;

  return (
    <section className="wrap pool" id="pool">
      <div className="shares">
        <h2>Who holds the pool</h2>
        <div className="split">
          <div className="slice" aria-hidden>
            <svg viewBox="0 0 240 240">
              <circle cx="120" cy="120" r="92" fill="#f8cd74" />
              {Array.from({ length: 36 }, (_, index) => (
                <path key={index} d={`M120 ${index % 2 ? 36 : 44}V${index % 2 ? 58 : 54}`} transform={`rotate(${index * 10} 120 120)`} stroke="#eab049" strokeWidth="2.5" strokeLinecap="round" />
              ))}
              {slices.map(({ id, amount, color }) => {
                const length = Math.max(0.6, size(amount) - 0.7);
                const from = turned;
                turned += size(amount);
                return (
                  <motion.circle key={id} cx="120" cy="120" r="103" fill="none" stroke={color} strokeWidth={over === id ? 32 : 24} pathLength={100}
                    transform="rotate(-90 120 120)" onPointerEnter={() => setOver(id)} onPointerLeave={() => setOver(null)}
                    initial={{ strokeDasharray: "0 100", strokeDashoffset: 0 }}
                    whileInView={{ strokeDasharray: `${length} ${100 - length}`, strokeDashoffset: -from }}
                    viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
                );
              })}
            </svg>
            <p><b>{picked ? percent(picked.amount, total) : shortTokens(total, 0)}</b>{picked ? picked.name : "PLUM staked"}</p>
          </div>
          <ul className="holders">
            {slices.map(({ id, name, amount, color }) => (
              <li key={id} className={over === id ? "over" : ""} onPointerEnter={() => setOver(id)} onPointerLeave={() => setOver(null)}>
                <i style={{ background: color }} />
                <span>{name}</span>
                <b>{percent(amount, total)}</b>
              </li>
            ))}
          </ul>
        </div>
        {history && all.length === 0 && <p className="quiet">Nobody is staked right now. The first one in earns everything released.</p>}
      </div>
      <div>
        <h2>Recent activity</h2>
        {pool.historyFailed && <p className="quiet">Past activity didn&rsquo;t load. Your stake isn&rsquo;t affected.</p>}
        <ol className="events">
          {history?.activity.slice(0, 7).map((event) => (
            <motion.li key={event.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={isYou(event.account) ? "you" : ""}>
              <Mark kind={event.kind} />
              <span><b>{event.kind === "Funded" ? "Owner" : isYou(event.account) ? "You" : shortAddress(event.account!)}</b> {event.kind.toLowerCase()} {shortTokens(event.amount)} PLUM</span>
              <time>{ago(Math.max(0, now - event.time))}</time>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const marks = { Staked: "M8 3v9M4 8.5 8 12.5 12 8.5", Unstaked: "M8 13V4M4 7.5 8 3.5 12 7.5", Claimed: "M3.5 8.5 6.5 11.5 12.5 5", Funded: "M8 3.5v9M3.5 8h9" };
const Mark = ({ kind }: { kind: keyof typeof marks }) => (
  <svg className={`mark ${kind.toLowerCase()}`} viewBox="0 0 16 16" width="16" height="16" aria-hidden>
    <path d={marks[kind]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
