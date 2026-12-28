"use client";

import { ago, percent, shortAddress, shortTokens } from "@/lib/format";
import { perDay, PRECISION } from "@/lib/rewards";
import { chainMs, type Pool } from "@/lib/usePool";

const shades = ["#4a1534", "#6f2a50", "#93496f", "#b4708f", "#cf9ab1", "#e2c2cf"];

export function PoolSection({ pool }: { pool: Pool }) {
  const { pool: state, history, address } = pool;
  const now = chainMs() / 1000;
  const left = state ? Math.max(0, Number(state.periodFinish) - now) : 0;
  const daily = state && left > 0 ? perDay(state.rewardRate) : 0n;
  const toRelease = state ? (state.rewardRate * BigInt(Math.floor(left))) / PRECISION : 0n;
  const isYou = (account: string | null) => Boolean(address && account && account.toLowerCase() === address.toLowerCase());

  return (
    <section className="wrap pool" id="pool">
      <div>
        <h2>The pool</h2>
        <dl className="numbers">
          <div><dt>Staked by everyone</dt><dd>{state ? shortTokens(state.totalStaked, 0) : "…"}</dd></div>
          <div><dt>Released a day</dt><dd>{state ? shortTokens(daily) : "…"}</dd></div>
          <div><dt>Still to release</dt><dd>{state ? shortTokens(toRelease, 0) : "…"}</dd></div>
        </dl>
        {history && state && history.stakers.length > 0 && (
          <>
            <h3>Who holds what</h3>
            <div className="shares" aria-hidden>
              {history.stakers.map(([account, amount], index) => (
                <i key={account} style={{ flexGrow: Number(amount / 10n ** 14n), background: isYou(account) ? "var(--flesh)" : shades[Math.min(index, 5)] }} />
              ))}
            </div>
            <ul className="holders">
              {history.stakers.slice(0, 7).map(([account, amount], index) => (
                <li key={account}>
                  <i style={{ background: isYou(account) ? "var(--flesh)" : shades[Math.min(index, 5)] }} />
                  <span>{isYou(account) ? "You" : shortAddress(account)}</span>
                  <b>{percent(amount, state.totalStaked)}</b>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div>
        <h2>Recent activity</h2>
        {pool.historyFailed && <p className="quiet">Past activity didn&rsquo;t load. Your stake isn&rsquo;t affected.</p>}
        <ol className="events">
          {history?.activity.slice(0, 8).map((event) => (
            <li key={event.id}>
              <span className={`dot ${event.kind.toLowerCase()}`} aria-hidden />
              <span><b>{event.kind === "Funded" ? "Owner" : isYou(event.account) ? "You" : shortAddress(event.account!)}</b> {event.kind.toLowerCase()} {shortTokens(event.amount)} PLUM</span>
              <time>{ago(Math.max(0, now - event.time))}</time>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
