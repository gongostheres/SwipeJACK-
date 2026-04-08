"use client";

import { motion } from "framer-motion";
import type { Card } from "@/domain/blackjack";

const SUIT_SYM: Record<Card["suit"], string> = {
  HEARTS: "♥", DIAMONDS: "♦", CLUBS: "♣", SPADES: "♠",
};

export function PlayingCard({ card, hidden = false, dealIndex = 0 }: {
  card?: Card; hidden?: boolean; dealIndex?: number;
}) {
  const delay = dealIndex * 0.07;

  if (hidden || !card) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -12, rotate: -3 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.28, delay, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Скрытая карта"
        className="flex h-28 w-20 flex-shrink-0 items-center justify-center rounded-xl text-2xl"
        style={{
          background: "linear-gradient(145deg, #1c1c26 0%, #14141c 100%)",
          border: "1px solid rgba(255,255,255,0.07)",
          color: "rgba(255,255,255,0.08)",
          backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0, rgba(255,255,255,0.02) 1px, transparent 1px, transparent 7px)",
        }}
      >
        ♦
      </motion.div>
    );
  }

  const isRed = card.suit === "HEARTS" || card.suit === "DIAMONDS";
  const sym = SUIT_SYM[card.suit];
  const color = isRed ? "#dc2626" : "#1e293b";

  return (
    <motion.div
      initial={{ opacity: 0, y: -14, rotate: -4, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
      transition={{ duration: 0.26, delay, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex h-28 w-20 flex-shrink-0 flex-col justify-between rounded-xl bg-white p-1.5 shadow-md select-none"
      style={{ border: `1px solid ${isRed ? "#fecaca" : "#e2e8f0"}` }}
      aria-label={`${card.rank} ${sym}`}
    >
      {/* Top-left */}
      <div className="flex flex-col leading-none" style={{ color }}>
        <span className="text-sm font-bold">{card.rank}</span>
        <span className="text-xs">{sym}</span>
      </div>
      {/* Center */}
      <div className="flex items-center justify-center text-2xl leading-none" style={{ color }}>{sym}</div>
      {/* Bottom-right rotated */}
      <div className="flex flex-col items-end leading-none rotate-180" style={{ color }}>
        <span className="text-sm font-bold">{card.rank}</span>
        <span className="text-xs">{sym}</span>
      </div>
      {/* Gloss */}
      <div className="pointer-events-none absolute inset-0 rounded-xl"
           style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.5) 0%, transparent 50%)" }} />
    </motion.div>
  );
}
