"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { isPreview } from "@/chain/config";
import { percent, shortTokens } from "@/lib/format";
import { earnedAt, rewardsOver } from "@/lib/rewards";
import type { Actions } from "@/lib/useActions";
import { chainMs, type Pool } from "@/lib/usePool";
import { LiveAmount } from "./LiveAmount";
import { PlumbLine } from "./PlumbLine";
import { StakeForm } from "./StakeForm";
import { WalletButton } from "./WalletButton";

export function Hero({ pool, actions }: { pool: Pool; actions: Actions }) {
  return (
    <div className="hero">
      <header className="top">
        <a className="logo" href="#main">
          <svg viewBox="0 0 20 30" width="16" height="24" aria-hidden><path d="M10 0v8" stroke="currentColor" strokeWidth="2" /><path d="M3.500 8h13l1 7L10 29 2.500 15z" fill="currentColor" /></svg>
          Plumbline
        </a>
        <nav aria-label="Sections">
          <a href="#outlook">Your line</a>
          <a href="#pool">The pool</a>
          <a href="#promises">How it works</a>
        </nav>
        <WalletButton />
      </header>
      <section className="skin" id="main" aria-labelledby="position">
        <div className="position">
          <Position pool={pool} actions={actions} />
        </div>
        <PlumbLine period={pool.history?.period ?? null} beats={actions.beats} />
      </section>
      <section className="desk" aria-label="Stake and unstake">
        <StakeForm pool={pool} actions={actions} />
      </section>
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
