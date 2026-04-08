"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { Card } from "@/domain/blackjack";
import { PlayingCard } from "./PlayingCard";

export function PlayerArea({ cards, score }: { cards: Card[]; score: number }) {
  const bust = score > 21;

  return (
    <div className="panel h-full flex flex-col px-4 py-3">
      <div className="flex-shrink-0 mb-2 flex items-center justify-between">
        <span className="label">Игрок</span>
        <AnimatePresence mode="wait">
          <motion.span
            key={score}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm font-semibold tabular-nums"
            style={{ color: bust ? "var(--red)" : score > 0 ? "var(--text)" : "var(--text-3)" }}
          >
            {score > 0 ? (bust ? `${score} — перебор` : score) : "—"}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="flex-1 min-h-0 flex flex-wrap content-start gap-2 overflow-hidden">
        <AnimatePresence>
          {cards.map((card, i) => (
            <PlayingCard key={`p-${i}-${card.rank}${card.suit}`} card={card} dealIndex={i} />
          ))}
        </AnimatePresence>
        {cards.length === 0 && (
          <div className="flex h-24 w-16 items-center justify-center rounded-xl text-2xl"
               style={{ border: "1px dashed var(--border)", color: "var(--text-3)" }}>
            ♥
          </div>
        )}
      </div>
    </div>
  );
}
