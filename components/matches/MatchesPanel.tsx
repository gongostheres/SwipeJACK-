"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { fetchMatches } from "@/lib/client-api";
import type { MatchListResponse } from "@/lib/contracts";

export function MatchesPanel() {
  const [data, setData] = useState<MatchListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { void load(); }, []);

  async function load() {
    setLoading(true);
    setError(null);
    try { setData(await fetchMatches()); }
    catch (e) { setError(e instanceof Error ? e.message : "Ошибка"); }
    finally { setLoading(false); }
  }

  return (
    <div className="flex flex-1 flex-col min-h-0">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 pt-4 pb-3">
        <h1 className="text-xl font-bold">Матчи</h1>
        <button onClick={() => void load()} className="btn btn-ghost px-3 py-1.5 text-sm">
          Обновить
        </button>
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

      {!loading && (!data || data.matches.length === 0) && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
          <p className="text-[15px]" style={{ color: "rgba(245,245,247,0.4)" }}>
            Матчей пока нет
          </p>
          <Link href="/swipe" className="btn btn-primary px-6 py-3">
            Найти соперника
          </Link>
        </div>
      )}

      {!loading && data && data.matches.length > 0 && (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 px-4 pb-4">
          {data.matches.map((match, i) => (
            <motion.article
              key={match.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="panel flex items-center justify-between p-4"
            >
              <div className="min-w-0">
                <p className="font-semibold truncate">{match.opponent.nickname}</p>
                <p className="mt-0.5 text-xs truncate" style={{ color: "rgba(245,245,247,0.4)" }}>
                  {labelStatus(match.status)} · {new Date(match.createdAt).toLocaleDateString("ru-RU")}
                </p>
              </div>
              <div className="ml-3 flex flex-shrink-0 gap-2">
                <Link href={`/game/${match.id}`} className="btn btn-secondary px-3 py-2 text-sm">
                  Игра
                </Link>
                <Link href={`/chat/${match.id}`} className="btn btn-primary px-3 py-2 text-sm">
                  Чат
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}

function labelStatus(s: string) {
  if (s === "ACTIVE") return "активный";
  if (s === "COMPLETED") return "завершён";
  return s.toLowerCase();
}
