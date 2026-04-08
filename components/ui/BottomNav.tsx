"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

function IconSwipe() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" /><path d="M13 6l6 6-6 6" />
    </svg>
  );
}

function IconCard() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="3" /><line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  );
}

function IconHeart() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function IconClock() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

const NAV = [
  { href: "/swipe",   label: "Свайп",   Icon: IconSwipe },
  { href: "/game",    label: "Игра",    Icon: IconCard  },
  { href: "/matches", label: "Матчи",   Icon: IconHeart },
  { href: "/history", label: "История", Icon: IconClock },
] as const;

const HIDDEN_ON = ["/chat/"];

export function BottomNav() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (pathname === "/" || HIDDEN_ON.some((p) => pathname.startsWith(p))) {
    return null;
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 flex h-16"
      style={{
        background: "var(--nav-bg)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderTop: "1px solid var(--nav-border)",
      }}
    >
      {NAV.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className="relative flex flex-1 flex-col items-center justify-center gap-[5px]"
            style={{ color: active ? "var(--text)" : "var(--text-3)" }}
          >
            {/* Sliding pill — only after mount to avoid hydration mismatch */}
            {active && mounted && (
              <motion.div
                layoutId="nav-pill"
                className="absolute inset-x-2 inset-y-1.5 rounded-2xl"
                style={{ background: "var(--nav-pill)" }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}

            {/* Indicator dot */}
            {active && mounted && (
              <motion.div
                layoutId="nav-dot"
                className="absolute bottom-2 h-[3px] w-[3px] rounded-full"
                style={{ background: "var(--nav-dot)" }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}

            {/* Icon — CSS transition, no framer on server */}
            <span
              className="relative flex items-center justify-center"
              style={{
                transform: active ? "scale(1.12) translateY(-1px)" : "scale(1)",
                transition: "transform 220ms cubic-bezier(0.34,1.56,0.64,1)",
              }}
            >
              <Icon />
            </span>

            {/* Label — CSS transition */}
            <span
              className="relative text-[9px] font-semibold tracking-[0.08em] uppercase"
              style={{
                opacity: active ? 0.9 : 0,
                transform: active ? "translateY(0)" : "translateY(3px)",
                transition: "opacity 160ms ease, transform 160ms ease",
              }}
            >
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
