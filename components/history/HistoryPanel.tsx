"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { fetchHistory } from "@/lib/client-api";
import type { HistoryResponse } from "@/lib/contracts";

export function HistoryPanel() {
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { void load(); }, []);

  async function load() {
    setLoading(true);
    setError(null);
    try { setData(await fetchHistory()); }
    catch (e) { setError(e instanceof Error ? e.message : "Ошибка"); }
    finally { setLoading(false); }
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <h1 className="text-xl font-bold">История</h1>
        <Link href="/game" className="btn btn-primary px-4 py-2 text-sm">К столу</Link>
      </div>

      {error && (
        <p className="mx-4 mb-3 rounded-xl px-4 py-3 text-sm"
           style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}>
          {error}
        </p>
      )}

      {loading && (
        <div className="flex flex-1 items-center justify-center">
          <p className="animate-pulse-subtle text-sm" style={{ color: "rgba(245,245,247,0.4)" }}>Загрузка...</p>
        </div>
      )}

      {data && (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2 px-4 pb-3">
            {[
              { label: "Сыграно", value: data.stats.played },
              { label: "П / П", value: `${data.stats.wins} / ${data.stats.losses}` },
              { label: "Банк", value: data.stats.bank },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="panel-2 px-3 py-3"
              >
                <p className="label mb-1">{s.label}</p>
                <p className="text-lg font-bold tabular-nums">{s.value}</p>
              </motion.div>
            ))}
          </div>

          {/* Table */}
          {data.history.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <p className="text-sm" style={{ color: "rgba(245,245,247,0.4)" }}>Раундов пока нет</p>
            </div>
          ) : (
            <div className="px-4 pb-4">
              <div className="panel overflow-hidden">
                {/* Head */}
                <div className="grid grid-cols-4 border-b px-4 py-2.5"
                     style={{ borderColor: "var(--border)" }}>
                  {["Время", "Ставка", "Итог", "Δ Банк"].map((h) => (
                    <span key={h} className="label">{h}</span>
                  ))}
                </div>
                {/* Rows */}
                {data.history.map((r, i) => {
                  const delta = r.balanceAfter !== null ? r.balanceAfter - r.balanceBefore : null;
                  return (
                    <motion.div
                      key={r.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      className="grid grid-cols-4 border-b px-4 py-3 text-sm last:border-0"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <span style={{ color: "rgba(245,245,247,0.5)" }}>
                        {new Date(r.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <span>{r.bet}</span>
                      <span style={{ color: "rgba(245,245,247,0.6)" }}>{labelOutcome(r.outcome)}</span>
                      <span style={{ color: delta === null ? "rgba(245,245,247,0.4)" : delta > 0 ? "#22c55e" : delta < 0 ? "#ef4444" : "rgba(245,245,247,0.4)" }}>
                        {delta === null ? "—" : delta > 0 ? `+${delta}` : delta}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function labelOutcome(o: string | null) {
  switch (o) {
    case "PLAYER_WIN":       return "победа";
    case "PLAYER_BLACKJACK": return "блэкджек";
    case "DEALER_WIN":       return "дилер";
    case "PUSH":             return "ничья";
    default:                 return "—";
  }
}
