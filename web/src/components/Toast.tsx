"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import type { Notice } from "@/lib/useActions";

export function Toast({ notice, dismiss }: { notice: Notice | null; dismiss: () => void }) {
  useEffect(() => {
    if (!notice || notice.tone === "bad") return;
    const timer = setTimeout(dismiss, 5000);
    return () => clearTimeout(timer);
  }, [notice, dismiss]);

  return (
    <div className="toasts" role="status">
      <AnimatePresence>
        {notice && (
          <motion.div key={notice.id} className={`toast ${notice.tone}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}>
            <span>{notice.text}</span>
            <button onClick={dismiss}>Close</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
