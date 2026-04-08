"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { RoundOutcome } from "@/domain/blackjack";

const CONFIG: Record<RoundOutcome, { label: string; bg: string; color: string }> = {
  PLAYER_WIN:       { label: "Победа",         bg: "rgba(34,197,94,0.12)",  color: "#22c55e" },
  PLAYER_BLACKJACK: { label: "Блэкджек ♠",     bg: "rgba(201,168,76,0.15)", color: "#c9a84c" },
  DEALER_WIN:       { label: "Победа дилера",  bg: "rgba(239,68,68,0.12)",  color: "#ef4444" },
  PUSH:             { label: "Ничья",           bg: "rgba(245,245,247,0.06)", color: "rgba(245,245,247,0.5)" },
};

export function ResultBanner({ outcome, payoutText }: { outcome?: RoundOutcome; payoutText?: string }) {
  return (
    <AnimatePresence>
      {outcome && (
        <motion.div
          key={outcome}
          role="status"
          initial={{ opacity: 0, scale: 0.88, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ type: "spring", stiffness: 400, damping: 28 }}
          className="flex items-center justify-between rounded-2xl px-4 py-3.5"
          style={{
            background: CONFIG[outcome].bg,
            border: `1px solid ${CONFIG[outcome].color}33`,
          }}
        >
          <span className="text-base font-semibold" style={{ color: CONFIG[outcome].color }}>
            {CONFIG[outcome].label}
          </span>
          {payoutText && (
            <span className="text-xl font-bold tabular-nums" style={{ color: CONFIG[outcome].color }}>
              {payoutText}
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
