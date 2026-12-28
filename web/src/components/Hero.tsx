"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { isPreview } from "@/chain/config";
import { percent, shortTokens } from "@/lib/format";
import { earnedAt, perDay, PRECISION, rewardsOver } from "@/lib/rewards";
import type { Actions } from "@/lib/useActions";
import { chainMs, type Pool } from "@/lib/usePool";
import { LiveAmount } from "./LiveAmount";
import { PlumbLine } from "./PlumbLine";
import { StakeForm } from "./StakeForm";
import { WalletButton } from "./WalletButton";

export function Hero({ pool, actions }: { pool: Pool; actions: Actions }) {
  const state = pool.pool;
  const left = state ? Math.max(0, Number(state.periodFinish) - chainMs() / 1000) : 0;
  return (
    <div className="hero">
      {/* The curve of a plum and its crease, in the skin's own tones. */}
      <svg className="fruit" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <circle cx="1010" cy="700" r="820" fill="#54193c" />
        <circle cx="1180" cy="780" r="640" fill="#5f2045" />
        <path d="M770 0C560 250 590 610 860 900H810C520 620 500 250 720 0z" fill="#3b1029" />
      </svg>
      <header className="top">
        <a className="logo" href="#main">
          <svg viewBox="0 0 20 30" width="18" height="27" aria-hidden><path d="M10 0v8" stroke="currentColor" strokeWidth="2" /><path d="M3.5 8h13l1 7L10 29 2.5 15z" fill="currentColor" /></svg>
          Plumbline
        </a>
        <nav aria-label="Sections">
          <a href="#outlook">Your line</a>
          <a href="#pool">The pool</a>
          <a href="#promises">How it works</a>
        </nav>
        <WalletButton />
      </header>
      <div className="stage" id="main">
        <section className="position" aria-labelledby="position">
          <Position pool={pool} actions={actions} />
        </section>
        <PlumbLine period={pool.history?.period ?? null} beats={actions.beats} />
        <section className="card" aria-label="Stake and unstake">
          <StakeForm pool={pool} actions={actions} />
        </section>
      </div>
      <dl className="numbers">
        <div><dt>Staked by everyone</dt><dd>{state ? shortTokens(state.totalStaked, 0) : "\u2007"} <small>PLUM</small></dd></div>
        <div><dt>Released a day</dt><dd>{state ? shortTokens(left > 0 ? perDay(state.rewardRate) : 0n) : "\u2007"} <small>PLUM</small></dd></div>
        <div><dt>Still to release</dt><dd>{state ? shortTokens((state.rewardRate * BigInt(Math.floor(left))) / PRECISION, 0) : "\u2007"} <small>PLUM</small></dd></div>
      </dl>
    </div>
  );
}

function Position({ pool, actions }: { pool: Pool; actions: Actions }) {
  const { openConnectModal } = useConnectModal();
  const { staker, pool: state } = pool;
  const due = state ? earnedAt(state, staker, chainMs()) : 0n;
  const claiming = actions.busy?.task === "claim";

  if (pool.failed) {
    return (
      <>
        <h1 id="position">The pool didn&rsquo;t load</h1>
        <p className="lead">Nothing is wrong with your stake. Try reading it again.</p>
        <button className="amber" onClick={() => pool.retry()}>Try again</button>
      </>
    );
  }
  if (!state || !pool.address) {
    return (
      <>
        <h1 id="position">Stake PLUM. Rewards arrive in a straight line.</h1>
        <p className="lead">The same amount is released every second and split by share. Claim when you like, leave when you like.</p>
        <button className="amber" onClick={openConnectModal} disabled={!openConnectModal}>{isPreview ? "Connect a preview wallet" : "Connect wallet"}</button>
      </>
    );
  }
  if (staker.staked === 0n && due === 0n) {
    return (
      <>
        <h1 id="position">{pool.isOwner ? "You own this pool" : pool.wallet > 0n ? `Your ${shortTokens(pool.wallet)} PLUM isn’t earning yet` : "Your wallet has no PLUM yet"}</h1>
        <p className="lead">
          {pool.isOwner
            ? "Add rewards and choose how long they run. You can’t take tokens out, and you can’t slow down a running period."
            : pool.wallet > 0n
              ? "Stake some and rewards start the same second."
              : "Take some test PLUM from the faucet, then stake it."}
        </p>
      </>
    );
  }
  const daily = chainMs() / 1000 < Number(state.periodFinish) ? rewardsOver(state.rewardRate, staker.staked, state.totalStaked, 86_400n) : 0n;
  return (
    <>
      <h1 id="position" className="figure">
        <span className="caption">Ready to claim</span>
        <LiveAmount pool={state} staker={staker} />
        <span className="unit">PLUM</span>
      </h1>
      <button className="amber" onClick={() => actions.claim()} disabled={due === 0n || actions.busy !== null} aria-busy={claiming}>
        {claiming ? <><Spinner /> {actions.busy!.step}</> : "Claim rewards"}
      </button>
      <dl className="facts">
        <div><dt>Staked</dt><dd>{shortTokens(staker.staked)}</dd></div>
        <div><dt>Share of the pool</dt><dd>{percent(staker.staked, state.totalStaked)}</dd></div>
        <div><dt>Earning a day</dt><dd>{shortTokens(daily)}</dd></div>
      </dl>
    </>
  );
}

export const Spinner = () => <span className="spinner" aria-hidden />;
