"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchChat, sendChat } from "@/lib/client-api";
import type { ChatMessage } from "@/lib/contracts";

export function ChatPanel({ matchId }: { matchId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const canSend = useMemo(() => text.trim().length > 0 && !pending, [pending, text]);

  const loadMessages = useCallback(async () => {
    if (messages.length === 0) setLoading(true);
    setError(null);
    try {
      const data = await fetchChat(matchId);
      setMessages(data.messages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  }, [matchId, messages.length]);

  useEffect(() => {
    void loadMessages();
    const t = window.setInterval(() => void loadMessages(), 3000);
    return () => window.clearInterval(t);
  }, [loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    if (!canSend) return;
    setPending(true);
    try {
      const data = await sendChat(matchId, text);
      setMessages((p) => [...p, data.message]);
      setText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex h-dvh flex-col" style={{ background: "var(--bg)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-safe pb-3 pt-4"
           style={{ borderBottom: "1px solid var(--border)" }}>
        <h1 className="text-base font-semibold">Чат</h1>
        <div className="flex gap-2">
          <Link href={`/game/${matchId}`} className="btn btn-ghost px-3 py-1.5 text-sm">
            Игра
          </Link>
          <Link href="/matches" className="btn btn-ghost px-3 py-1.5 text-sm">
            Матчи
          </Link>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
        {loading && (
          <p className="py-8 text-center text-sm animate-pulse-subtle" style={{ color: "rgba(245,245,247,0.4)" }}>
            Загрузка...
          </p>
        )}
        {!loading && messages.length === 0 && (
          <p className="py-8 text-center text-sm" style={{ color: "rgba(245,245,247,0.4)" }}>
            Сообщений пока нет
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col max-w-[80%] ${m.sender.isCurrentUser ? "ml-auto items-end" : "items-start"}`}
          >
            <div
              className="rounded-2xl px-3 py-2.5 text-sm leading-relaxed"
              style={m.sender.isCurrentUser
                ? { background: "#f5f5f7", color: "#0c0c10" }
                : { background: "var(--surface-2)", color: "#f5f5f7", border: "1px solid var(--border)" }
              }
            >
              {!m.sender.isCurrentUser && (
                <p className="mb-0.5 text-[11px] font-semibold" style={{ color: "rgba(245,245,247,0.5)" }}>
                  {m.sender.nickname}
                </p>
              )}
              {m.text}
            </div>
            <p className="mt-0.5 px-1 text-[10px]" style={{ color: "rgba(245,245,247,0.3)" }}>
              {new Date(m.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="mx-4 mb-1 rounded-xl px-3 py-2 text-xs"
           style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>
          {error}
        </p>
      )}

      {/* Input */}
      <div className="px-4 pb-safe pb-4 pt-2" style={{ borderTop: "1px solid var(--border)" }}>
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void handleSend(); } }}
            placeholder="Сообщение..."
            maxLength={500}
            className="flex-1 rounded-xl px-4 py-3 text-[15px] outline-none"
            style={{
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              color: "#f5f5f7",
            }}
          />
          <button
            onClick={() => void handleSend()}
            disabled={!canSend}
            className="btn btn-primary px-4 py-3 text-sm"
          >
            ↑
          </button>
        </div>
      </div>
    </div>
  );
}
