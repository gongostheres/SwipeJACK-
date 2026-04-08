"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchSwipeFeed, submitSwipe } from "@/lib/client-api";
import type { SwipeCandidate } from "@/lib/contracts";

const SWIPE_THRESHOLD = 100;
const SUIT_BG = ["♠", "♥", "♦", "♣"];

export function SwipeDeck() {
  const [candidates, setCandidates] = useState<SwipeCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [dragX, setDragX] = useState(0);
  const dragStart = useRef<number | null>(null);

  useEffect(() => { void loadFeed(); }, []);

  const current = useMemo(() => candidates[0] ?? null, [candidates]);
  const suitBg = useMemo(() => SUIT_BG[candidates.length % 4], [candidates.length]);

  async function loadFeed() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSwipeFeed();
      setCandidates(data.candidates);
      setMatchId(data.activeMatch?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }

  async function handleAction(liked: boolean) {
    if (!current || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await submitSwipe(current.id, liked);
      setCandidates((p) => p.slice(1));
      if (result.matched && result.match) setMatchId(result.match.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setPending(false);
    }
  }

  const swipeProgress = Math.min(Math.abs(dragX) / SWIPE_THRESHOLD, 1);
  const swipeDir = dragX > SWIPE_THRESHOLD / 2 ? "like" : dragX < -SWIPE_THRESHOLD / 2 ? "nope" : null;

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="animate-pulse-subtle text-[15px]" style={{ color: "rgba(245,245,247,0.4)" }}>
          Загрузка...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* Match banner */}
      <AnimatePresence>
        {matchId && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-4 mb-3 rounded-2xl p-4"
            style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)" }}
          >
            <p className="text-sm font-semibold" style={{ color: "#22c55e" }}>Матч! Готов к игре.</p>
            <div className="mt-2 flex gap-2">
              <Link href={`/game/${matchId}`} className="btn btn-primary px-4 py-2 text-sm">Играть</Link>
              <Link href="/matches" className="btn btn-secondary px-4 py-2 text-sm">Матчи</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p className="mx-4 mb-3 rounded-xl px-4 py-3 text-sm"
           style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}>
          {error}
        </p>
      )}

      {/* Card area */}
      <div className="relative flex flex-1 flex-col px-4">
        <AnimatePresence mode="wait">
          {current ? (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex-1 overflow-hidden rounded-3xl select-none touch-none"
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                transform: `translateX(${dragX}px) rotate(${dragX / 22}deg)`,
                transition: dragStart.current !== null ? "none" : "transform 200ms cubic-bezier(0.2,0.8,0.2,1)",
              }}
              onPointerDown={(e) => { if (!pending) { dragStart.current = e.clientX; (e.target as HTMLElement).setPointerCapture(e.pointerId); } }}
              onPointerMove={(e) => { if (dragStart.current === null || pending) return; setDragX(e.clientX - dragStart.current); }}
              onPointerUp={() => {
                if (dragX >= SWIPE_THRESHOLD) void handleAction(true);
                else if (dragX <= -SWIPE_THRESHOLD) void handleAction(false);
                dragStart.current = null; setDragX(0);
              }}
              onPointerCancel={() => { dragStart.current = null; setDragX(0); }}
            >
              {/* Gradient depth */}
              <div className="pointer-events-none absolute inset-0 rounded-3xl"
                   style={{ background: "linear-gradient(160deg, #1e1e2a 0%, #0e0e14 100%)" }} />

              {/* Letter avatar */}
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center pt-12 select-none">
                <span
                  className="font-black leading-none"
                  style={{
                    fontSize: "9rem",
                    color: "rgba(255,255,255,0.04)",
                    letterSpacing: "-0.05em",
                  }}
                >
                  {current.nickname.charAt(0).toUpperCase()}
                </span>
              </div>

              {/* Swipe overlay */}
              <div className="pointer-events-none absolute inset-0 rounded-3xl"
                   style={{
                     background: swipeDir === "like"
                       ? `rgba(34,197,94,${swipeProgress * 0.15})`
                       : swipeDir === "nope"
                       ? `rgba(239,68,68,${swipeProgress * 0.15})`
                       : "transparent",
                   }} />

              {/* Labels */}
              {swipeDir === "like" && (
                <div className="pointer-events-none absolute left-5 top-8 rounded-xl border-2 px-4 py-1"
                     style={{ borderColor: "#22c55e", opacity: swipeProgress }}>
                  <span className="text-base font-bold" style={{ color: "#22c55e" }}>ЛАЙК</span>
                </div>
              )}
              {swipeDir === "nope" && (
                <div className="pointer-events-none absolute right-5 top-8 rounded-xl border-2 px-4 py-1"
                     style={{ borderColor: "#ef4444", opacity: swipeProgress }}>
                  <span className="text-base font-bold" style={{ color: "#ef4444" }}>НЕТ</span>
                </div>
              )}

              {/* Profile */}
              <div className="absolute inset-x-0 bottom-0 rounded-b-3xl px-6 pb-7 pt-16"
                   style={{ background: "linear-gradient(to top, rgba(10,10,14,0.98) 0%, rgba(10,10,14,0.7) 55%, transparent 100%)" }}>
                <h2
                  className="font-black leading-none"
                  style={{ fontSize: "2.25rem", letterSpacing: "-0.02em" }}
                >
                  {current.nickname}
                </h2>
                <p className="mt-2 text-[13px] font-medium" style={{ color: "rgba(245,245,247,0.45)" }}>
                  {current.style}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed line-clamp-2" style={{ color: "rgba(245,245,247,0.55)" }}>
                  {current.bio}
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl"
              style={{ border: "1px dashed var(--border)" }}
            >
              <p style={{ color: "rgba(245,245,247,0.4)" }}>Карточки закончились</p>
              <button onClick={() => void loadFeed()} className="btn btn-secondary px-5 py-2.5 text-sm">
                Обновить
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Action buttons */}
      {current && (
        <div className="flex items-center justify-center gap-8 py-5">
          <motion.button whileTap={{ scale: 0.9 }} disabled={pending}
            onClick={() => void handleAction(false)}
            className="flex h-[60px] w-[60px] items-center justify-center rounded-full text-xl transition-opacity disabled:opacity-30"
            style={{ background: "var(--surface-2)", border: "1px solid var(--border)", color: "#ef4444" }}>
            ✕
          </motion.button>
          <motion.button whileTap={{ scale: 0.9 }} disabled={pending}
            onClick={() => void handleAction(true)}
            className="flex h-[60px] w-[60px] items-center justify-center rounded-full text-xl transition-opacity disabled:opacity-30"
            style={{ background: "var(--surface-2)", border: "1px solid var(--border)", color: "#22c55e" }}>
            ♥
          </motion.button>
        </div>
      )}
    </div>
  );
}
