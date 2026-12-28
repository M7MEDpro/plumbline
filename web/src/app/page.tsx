"use client";

import { Hero } from "@/components/Hero";
import { Outlook } from "@/components/Outlook";
import { PoolSection } from "@/components/PoolSection";
import { PreviewClock } from "@/components/PreviewClock";
import { Promises } from "@/components/Promises";
import { Toast } from "@/components/Toast";
import { isPreview } from "@/chain/config";
import { useActions } from "@/lib/useActions";
import { useOtherTabs, usePool } from "@/lib/usePool";

export default function Page() {
  const pool = usePool();
  const actions = useActions();
  useOtherTabs();

  return (
    <>
      <p className="strip">
        <strong>Preview</strong>
        {isPreview
          ? "This is a demo. PLUM is a test token with no value, and nothing here touches a public blockchain."
          : "This is a demo on a test network. PLUM is a test token with no value."}
      </p>
      <main>
        <Hero pool={pool} actions={actions} />
        <Outlook pool={pool} />
        <PoolSection pool={pool} />
        <Promises />
      </main>
      <footer className="wrap footer">
        <p>Plumbline is a demo project, made to show a complete staking app. The pool and its stakers are invented. Please don&rsquo;t send real tokens to anything you see here.</p>
      </footer>
      {isPreview && <PreviewClock />}
      <Toast notice={actions.notice} dismiss={actions.dismiss} />
    </>
  );
}
