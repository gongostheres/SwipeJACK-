"use client";

import { motion } from "framer-motion";
import Link from "next/link";

const CARDS = [
  { suit: "♠", rank: "A", rotate: -18, x: -28, y: 6, red: false },
  { suit: "♥", rank: "K", rotate: -6,  x: -8,  y: 0, red: true  },
  { suit: "♦", rank: "Q", rotate:  6,  x:  8,  y: 0, red: true  },
  { suit: "♣", rank: "J", rotate: 18,  x:  28, y: 6, red: false },
];

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 overflow-hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-xs space-y-12 text-center"
      >
        {/* Fanned cards + logo */}
        <div className="space-y-8">
          {/* Card fan */}
          <div className="relative flex justify-center" style={{ height: "7rem" }}>
            {CARDS.map(({ suit, rank, rotate, x, y, red }, i) => (
              <motion.div
                key={suit}
                initial={{ opacity: 0, y: 40, rotate: 0 }}
                animate={{ opacity: 1, y, rotate, x }}
                transition={{
                  delay: i * 0.07,
                  type: "spring",
                  stiffness: 200,
                  damping: 18,
                }}
                className="absolute"
                style={{ transformOrigin: "bottom center" }}
              >
                <div
                  className="playing-card-face flex h-[6.5rem] w-[4.5rem] flex-col justify-between rounded-xl p-2 select-none"
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border-md)",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
                  }}
                >
                  <span
                    className="text-[13px] font-bold leading-none"
                    style={{ color: red ? "var(--red)" : "var(--text)" }}
                  >
                    {rank}
                    <br />
                    {suit}
                  </span>
                  <span
                    className="self-center text-[1.6rem] leading-none"
                    style={{ color: red ? "var(--red)" : "var(--text)" }}
                  >
                    {suit}
                  </span>
                  <span
                    className="self-end rotate-180 text-[13px] font-bold leading-none"
                    style={{ color: red ? "var(--red)" : "var(--text)" }}
                  >
                    {rank}
                    <br />
                    {suit}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Logo */}
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, type: "spring", stiffness: 160, damping: 18 }}
              className="logo-text font-black leading-none"
              style={{ fontSize: "clamp(3rem, 13vw, 5.5rem)", letterSpacing: "-0.04em", display: "inline-block" }}
            >
              Swipejack
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.42, duration: 0.4 }}
              className="mt-2.5 text-[13px] tracking-wide"
              style={{ color: "var(--text-2)" }}
            >
              свайп · матч · блэкджек · чат
            </motion.p>
          </div>
        </div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.48, type: "spring", stiffness: 180, damping: 20 }}
          className="space-y-3"
        >
          <Link href="/swipe" className="btn btn-primary block w-full py-4 text-[15px]">
            Начать
          </Link>
          <Link href="/game" className="btn btn-secondary block w-full py-4 text-[15px]">
            Свободная игра
          </Link>
        </motion.div>
      </motion.div>
    </main>
  );
}
