"use client";

import Link from "next/link";
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameSnapshot, RoundOutcome } from "@/domain/blackjack";
import { fetchHistory, resetSession, roundDouble, roundHit, roundStand, startRound } from "@/lib/client-api";
import type { RoundResponse, SessionStats } from "@/lib/contracts";
import { BetSelector } from "@/components/ui/BetSelector";
import { ResultBanner } from "@/components/ui/ResultBanner";
import { DealerArea } from "./DealerArea";
import { PlayerArea } from "./PlayerArea";

const DEFAULT_SESSION: SessionStats = { balance: 1000, streak: 0, bestStreak: 0 };

function AnimatedBalance({ value }: { value: number }) {
  const motionVal = useMotionValue(value);
  const rounded = useTransform(motionVal, (v) => Math.round(v).toLocaleString("ru-RU"));
  const prevRef = useRef(value);
  const [delta, setDelta] = useState<number | null>(null);

  useEffect(() => {
    const diff = value - prevRef.current;
    prevRef.current = value;
    if (diff !== 0) setDelta(diff);
    const controls = animate(motionVal, value, { type: "spring", stiffness: 80, damping: 16 });
    const t = setTimeout(() => setDelta(null), 1600);
    return () => { controls.stop(); clearTimeout(t); };
  }, [value, motionVal]);

  return (
    <div className="relative inline-flex items-baseline gap-1.5">
      <motion.span
        className="font-black tabular-nums leading-none"
        style={{ fontSize: "3rem", letterSpacing: "-0.03em" }}
      >
        {rounded}
      </motion.span>
      <span className="text-base font-medium" style={{ color: "var(--text-3)" }}>₽</span>
      <AnimatePresence>
        {delta !== null && (
          <motion.span
            key={delta + Date.now()}
            initial={{ opacity: 0, y: 0, x: 4 }}
            animate={{ opacity: 1, y: -18 }}
            exit={{ opacity: 0, y: -32 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="absolute -right-10 top-0 text-sm font-bold tabular-nums"
            style={{ color: delta > 0 ? "var(--green)" : "var(--red)" }}
          >
            {delta > 0 ? `+${delta}` : delta}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export function GameTable({ matchId }: { matchId?: string }) {
  const router = useRouter();
  const [round, setRound] = useState<GameSnapshot | null>(null);
  const [session, setSession] = useState<SessionStats>(DEFAULT_SESSION);
  const [bet, setBet] = useState(20);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowedActions = useMemo(() => new Set(round?.allowedActions ?? []), [round?.allowedActions]);
  const isRoundActive = round ? round.state !== "ROUND_RESOLVED" : false;
  const canStart = !round || round.state === "ROUND_RESOLVED";

  const refreshState = useCallback(async () => {
    setLoading(true);
    try {
      const h = await fetchHistory();
      setSession({ balance: h.stats.bank, streak: h.stats.streak, bestStreak: h.stats.bestStreak });
      setRound(h.activeRound);
      setBet((b) => (h.stats.bank > 0 && b > h.stats.bank ? Math.min(20, h.stats.bank) : b));
    } catch (e) {
      setError(asErr(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refreshState(); }, [refreshState]);

  async function run(action: () => Promise<void>) {
    if (pending) return;
    setPending(true);
    setError(null);
    try { await action(); }
    catch (e) { setError(asErr(e)); await refreshState(); }
    finally { setPending(false); }
  }

  function apply(payload: RoundResponse) {
    setRound(payload.round);
    setSession(payload.session);
    if (matchId && payload.round.state === "ROUND_RESOLVED") router.push(`/chat/${matchId}`);
  }

  const handleStart  = () => run(async () => apply(await startRound(bet, matchId)));
  const handleHit    = () => run(async () => apply(await roundHit(round!.roundId)));
  const handleStand  = () => run(async () => apply(await roundStand(round!.roundId)));
  const handleDouble = () => run(async () => apply(await roundDouble(round!.roundId)));
  const handleReset  = () => run(async () => { const p = await resetSession(); setSession(p.session); setRound(null); setBet(20); });

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="animate-pulse-subtle" style={{ color: "rgba(245,245,247,0.4)" }}>Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col min-h-0">
      {/* Stats row */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-shrink-0 flex items-end justify-between px-5 pt-4 pb-2"
      >
        <div>
          <p className="label mb-0.5">Банк</p>
          <AnimatedBalance value={session.balance} />
        </div>
        <div className="flex items-center gap-3 pb-1">
          {session.streak > 0 && (
            <div className="text-right">
              <p className="label">Серия</p>
              <p className="text-xl font-bold">{session.streak}</p>
            </div>
          )}
          <Link href="/history" className="btn btn-ghost px-3 py-2 text-xs">
            История
          </Link>
        </div>
      </motion.div>

      {/* Error */}
      {error && (
        <p className="flex-shrink-0 mx-4 mb-1.5 rounded-xl px-4 py-2.5 text-sm"
           style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}>
          {error}
        </p>
      )}

      {/* Result */}
      <div className="flex-shrink-0 px-4 pb-1.5">
        <ResultBanner outcome={round?.outcome} payoutText={payoutLabel(round?.outcome, round?.currentBet)} />
      </div>

      {/* Table — fills remaining height */}
      <div className="flex flex-1 min-h-0 flex-col gap-2 px-4">
        <div className="flex-1 min-h-0">
          <DealerArea cards={round?.dealerCards ?? []} score={round?.dealerScoreVisible ?? 0} />
        </div>

        <div className="flex-shrink-0 flex items-center gap-3">
          <div className="h-px flex-1" style={{ background: "var(--border)" }} />
          <span className="text-xs" style={{ color: "rgba(245,245,247,0.2)" }}>vs</span>
          <div className="h-px flex-1" style={{ background: "var(--border)" }} />
        </div>

        <div className="flex-1 min-h-0">
          <PlayerArea cards={round?.playerCards ?? []} score={round?.playerScore ?? 0} />
        </div>
      </div>

      {/* Bet selector */}
      <div className="flex-shrink-0 px-4 pt-2 pb-1">
        <BetSelector bet={bet} onChange={setBet} balance={session.balance} disabled={pending || isRoundActive} />
      </div>

      {/* Action bar — inline, not fixed */}
      <div
        className="flex-shrink-0 px-4 pt-3 pb-4"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        <AnimatePresence mode="wait">
          {canStart ? (
            <motion.div key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex gap-2">
                <button
                  onClick={handleStart}
                  disabled={pending || bet > session.balance}
                  className="btn btn-primary flex-1 py-3.5 text-[15px]"
                >
                  {round?.state === "ROUND_RESOLVED" ? "Новый раунд" : "Раздать карты"}
                </button>
                <button
                  onClick={handleReset}
                  disabled={pending}
                  className="btn btn-danger px-4 py-3.5 text-sm"
                >
                  Сброс
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="grid grid-cols-3 gap-2">
              <button onClick={handleHit} disabled={pending || !allowedActions.has("hit")}
                className="btn btn-primary py-3.5 text-[15px]">
                Ещё
              </button>
              <button onClick={handleStand} disabled={pending || !allowedActions.has("stand")}
                className="btn btn-secondary py-3.5 text-[15px]">
                Хватит
              </button>
              <button onClick={handleDouble} disabled={pending || !allowedActions.has("double")}
                className="btn btn-secondary py-3.5 text-[15px]">
                ×2
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        {matchId && round?.state === "ROUND_RESOLVED" && (
          <Link href={`/chat/${matchId}`} className="btn btn-ghost mt-2 w-full py-2.5 text-sm">
            Открыть чат
          </Link>
        )}
      </div>
    </div>
  );
}

function payoutLabel(outcome: RoundOutcome | undefined, bet: number | undefined): string | undefined {
  if (!outcome || !bet) return undefined;
  switch (outcome) {
    case "PLAYER_WIN":       return `+${bet}`;
    case "PLAYER_BLACKJACK": return `+${Math.floor((bet * 3) / 2)}`;
    case "PUSH":             return "+0";
    case "DEALER_WIN":       return `-${bet}`;
    default:                 return undefined;
  }
}

function asErr(v: unknown) {
  return v instanceof Error ? v.message : "Непредвиденная ошибка";
}
