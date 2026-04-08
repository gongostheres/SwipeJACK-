# Swipejack

> **Blackjack meets Tinder.** Swipe on opponents, get matched, play blackjack head-to-head, chat after the round.

---

## What Is This?

Swipejack is a full-stack web app MVP built solo from scratch. The core loop:

```
Swipe → Match → Blackjack → Chat
```

Players swipe through a feed of opponents (Tinder-style drag gesture). A mutual right-swipe creates a match and instantly opens a blackjack game. After the round both players can chat.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19 + TypeScript |
| Styling | Tailwind CSS v4 (CSS-first, no config file) |
| Animations | Framer Motion v12 |
| Database | Prisma ORM + SQLite |
| Validation | Zod v4 |
| Testing | Vitest (unit) + Playwright (e2e) |

---

## Features

### Swipe Matchmaking
- Drag card left/right — live ЛАЙК / НЕТ overlay labels appear as you drag
- Built with `onPointerDown/Move/Up` + pointer capture; no swipe library, works on any device
- Mutual like detection happens server-side; a match + game are created atomically
- Match confirmation banner animates in without breaking the swipe flow

### Blackjack Game Engine
- All game logic is server-side — the client is a pure display layer
- Hit, stand, double down; blackjack pays 3:2; dealer plays soft-17
- Snapshot + event sourcing: every state transition is persisted to the DB
- `allowedActions` array on each API response — buttons are automatically enabled/disabled
- Per-session balance, win streak, and best-streak tracking

### Chat
- In-match chat scoped to each match ID
- 3-second polling with auto-scroll to the latest message
- Own messages right-aligned; opponent messages left-aligned with nickname

### Game History
- Last 20 rounds with bet, outcome, and balance delta
- Stats: games played, wins, losses, pushes, streak, best streak

### UI / UX
- **Dark / Light theme** — toggled with a button, persisted to `localStorage`, zero hydration flash
- **Animated balance** — spring-physics counter with a floating `+N` / `−N` delta that fades out
- **Home screen card fan** — four playing cards (A♠ K♥ Q♦ J♣) spring into a fan on load
- **Logo shimmer** — gradient sweeps across the wordmark on a 4-second CSS keyframe loop
- **BottomNav sliding pill** — Framer Motion `layoutId` animates the active indicator
- **Fully mobile-adapted** — every page uses `h-dvh overflow-hidden` + a `min-h-0` flex chain; nothing overflows or scrolls unexpectedly on any phone

---

## Project Structure

```
app/
├── api/
│   ├── round/        # start · hit · stand · double · SSE events
│   ├── swipe/        # feed + swipe action
│   ├── matches/      # list matches
│   ├── match/        # single match
│   ├── chat/         # messages
│   ├── history/      # round history + stats
│   └── session/      # balance reset
├── game/             # free-play and match game pages
├── swipe/            # matchmaking
├── matches/          # matches list
├── chat/[id]/        # per-match chat
└── history/          # history + stats

components/
├── table/            # GameTable · DealerArea · PlayerArea · PlayingCard
├── swipe/            # SwipeDeck
├── chat/             # ChatPanel
├── matches/          # MatchesPanel
├── history/          # HistoryPanel
└── ui/               # BottomNav · ThemeToggle · BetSelector · ResultBanner · ChipToken

domain/
└── blackjack.ts      # Pure game engine — deck, scoring, state machine

lib/
├── game-service.ts         # Round lifecycle: start → hit/stand/double → resolve
├── matchmaking-service.ts  # Swipe feed + mutual-match creation
├── chat-service.ts         # Message persistence
├── session.ts              # Cookie-based anonymous sessions
├── contracts.ts            # Shared TypeScript interfaces (request ↔ response)
├── client-api.ts           # Typed fetch wrappers
├── validators.ts           # Zod input schemas
├── api-response.ts         # Unified success/error envelope
├── api-error.ts            # Typed HTTP error class
├── rate-limit.ts           # In-memory rate limiter
└── db.ts                   # Prisma singleton

prisma/
└── schema.prisma           # PlayerSession · Round · Swipe · Match · Game · Message · RoundEvent · RoundSnapshot
```

---

## Data Model

```
PlayerSession ──< Round >── Game ──< Match >── Swipe
                    │
                    ├── RoundEvent   (append-only action log)
                    └── RoundSnapshot (state snapshots)

Match ──< Message
```

- **PlayerSession** — anonymous player identified by a secure cookie; holds balance + streak
- **Swipe** — unique `(fromUser, toUser)` pair; when both sides are `liked=true`, a Match is created
- **Match + Game** — a match owns exactly one game; a game owns many rounds
- **RoundEvent / RoundSnapshot** — full audit trail for every action taken in a round

---

## Key Technical Decisions

### Server-authoritative game engine
`domain/blackjack.ts` is a pure TypeScript module with zero React imports. The server validates every player action, resolves outcomes, and returns the next allowed actions. The client cannot manipulate the game state.

### Mobile no-scroll layout
The browser's default `min-height: auto` on flex children lets them grow beyond the viewport. Every panel follows this pattern:

```
<main  h-dvh overflow-hidden flex flex-col>
  <div flex flex-1 flex-col min-h-0>       ← min-h-0 is the key
    <header flex-shrink-0 />               ← never compressed
    <content flex-1 min-h-0 overflow-y-auto />  ← scrolls internally
    <footer flex-shrink-0 />               ← always visible
  </div>
</main>
```

Without `min-h-0` at each intermediate level, the layout breaks on phones.

### Hydration-safe theming
- `<html data-theme="dark" suppressHydrationWarning>` silences the SSR/client attribute mismatch
- Theme toggle reads `localStorage` on mount; `suppressHydrationWarning` on the button hides the icon diff
- BottomNav's animated pill only renders after `useEffect` so Framer Motion transform styles don't cause a hydration error

### `background-clip: text` gradient
`background-clip: text` only fills the element's own box. A block-level `<h1>` stretches to full container width, making the gradient invisible outside the text glyphs. Fix: `display: inline-block` collapses the element to text width, so the gradient maps exactly onto the characters.

### Typed contracts between client and server
`lib/contracts.ts` defines all response shapes. `lib/client-api.ts` wraps every `fetch` call with those types. API routes validate inputs with Zod before touching the DB. TypeScript catches any client/server mismatch at compile time.

---

## Local Setup

```bash
npm install
cp .env.example .env          # set DATABASE_URL=file:./dev.db
npx prisma migrate dev
npm run dev                   # or: npm run build && npm start
```

**Quality gates:**
```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run test        # Vitest unit tests
npm run test:e2e    # Playwright e2e
```

**App routes:**

| Route | Description |
|---|---|
| `/` | Home — animated card fan + entry buttons |
| `/swipe` | Swipe feed — find opponents |
| `/game` | Free-play blackjack |
| `/game/[matchId]` | Match blackjack |
| `/matches` | Active matches list |
| `/chat/[matchId]` | In-match chat |
| `/history` | Round history + stats |

---

## What I Built Solo

This is a from-scratch solo project — no starter template, no UI kit.

Every layer was designed and implemented by me:

- **Blackjack state machine** — pure domain logic that handles all edge cases, separate from any framework
- **Swipe UX** — native-feeling drag with pointer events only, no third-party gesture library
- **Animation system** — spring physics for cards and counters, `layoutId` for navigation, CSS keyframes for the logo
- **CSS architecture** — Tailwind v4 + CSS custom properties only; every colour, radius, and shadow is a design token
- **Mobile layout** — zero fixed-position hacks; everything works on any phone in any orientation
- **Full API layer** — 10+ REST endpoints with Zod validation, typed error handling, and rate limiting
- **Persistent game audit trail** — RoundEvent + RoundSnapshot tables allow full replay of any game
