"use client";

import { useState, useRef } from "react";

const THRESHOLD = 90;

export function SwipeCard({ disabled, reducedMotion, onSwipeHit, onSwipeStand }: {
  disabled?: boolean; reducedMotion: boolean;
  onSwipeHit: () => void; onSwipeStand: () => void;
}) {
  const [offsetX, setOffsetX] = useState(0);
  const startX = useRef<number | null>(null);

  const dir = offsetX > THRESHOLD / 2 ? "hit" : offsetX < -THRESHOLD / 2 ? "stand" : null;
  const progress = Math.min(Math.abs(offsetX) / THRESHOLD, 1);

  function reset() { startX.current = null; setOffsetX(0); }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-disabled={disabled}
      aria-label="Свайп вправо — ещё карту, влево — хватит"
      className="relative select-none touch-none overflow-hidden rounded-2xl px-5 py-5 text-center transition-opacity"
      style={{
        background: dir === "hit" ? "rgba(34,197,94,0.08)" : dir === "stand" ? "rgba(239,68,68,0.08)" : "var(--surface)",
        border: `1px solid ${dir === "hit" ? "rgba(34,197,94,0.3)" : dir === "stand" ? "rgba(239,68,68,0.3)" : "var(--border)"}`,
        transform: reducedMotion ? "none" : `translateX(${offsetX}px) rotate(${offsetX / 30}deg)`,
        transition: (reducedMotion || startX.current !== null) ? "none" : "transform 180ms cubic-bezier(0.2,0.8,0.2,1), background 120ms, border-color 120ms",
        opacity: disabled ? 0.4 : 1,
        cursor: disabled ? "not-allowed" : "grab",
      }}
      onPointerDown={(e) => { if (disabled) return; startX.current = e.clientX; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (!startX.current || disabled) return; setOffsetX(e.clientX - startX.current); }}
      onPointerUp={() => { if (!disabled) { if (offsetX >= THRESHOLD) onSwipeHit(); else if (offsetX <= -THRESHOLD) onSwipeStand(); } reset(); }}
      onPointerCancel={reset}
      onKeyDown={(e) => { if (disabled) return; if (e.key === "ArrowRight") onSwipeHit(); if (e.key === "ArrowLeft") onSwipeStand(); }}
    >
      {/* Stand hint */}
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4"
           style={{ opacity: dir === "stand" ? progress : 0, transition: "opacity 80ms" }}>
        <span className="text-xl font-bold" style={{ color: "#ef4444" }}>✕</span>
      </div>
      {/* Hit hint */}
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4"
           style={{ opacity: dir === "hit" ? progress : 0, transition: "opacity 80ms" }}>
        <span className="text-xl font-bold" style={{ color: "#22c55e" }}>+</span>
      </div>

      <p className="label mb-1.5">Свайп</p>
      <p className="text-[15px] font-semibold">
        {dir === "hit" ? "Ещё карту →" : dir === "stand" ? "← Хватит" : "← / →"}
      </p>
    </div>
  );
}
