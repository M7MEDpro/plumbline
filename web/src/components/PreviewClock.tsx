"use client";

import { useEffect, useState } from "react";
import { forgetPreview, previewChain, previewNow } from "@/chain/preview";
import { clock } from "@/lib/format";
import { useRefresh } from "@/lib/usePool";

const DAY = 86_400;

/** Rewards take days, a visitor has minutes. This moves the preview chain's clock. */
export function PreviewClock() {
  const refresh = useRefresh();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(previewNow()), 500);
    return () => clearInterval(timer);
  }, []);

  async function skip(days: number) {
    (await previewChain()).skip(days * DAY);
    setNow(previewNow());
    await refresh();
  }

  return (
    <aside className="clock" aria-label="Preview clock">
      <span>{now ? clock(now) : "Starting the preview"}</span>
      <button onClick={() => skip(1)} disabled={!now}>Skip a day</button>
      <button onClick={() => skip(7)} disabled={!now}>Skip a week</button>
      <button className="plain" disabled={!now} onClick={async () => { forgetPreview(); await refresh(); }}>Start over</button>
    </aside>
  );
}
