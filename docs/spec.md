# Swipejack Spec (MVP)

## Product scope

- Guest play with cookie-based session.
- Single-player blackjack against dealer.
- Virtual chips only (no real money, no payouts, no gambling payments).
- One active round per session.
- Actions: hit, stand, double.
- Swipe controls are a UI layer over the same action handlers as buttons.

## Blackjack rules

- Single standard 52-card deck per round.
- Initial deal: 2 cards for player, 2 cards for dealer.
- Ace counts as 1 or 11 (best non-bust value).
- Blackjack is only 21 on the first 2 cards.
- Dealer rule: S17 (dealer stands on all 17 values, including soft 17).
- If player busts, dealer does not draw additional cards.
- Push returns the bet.

## Payouts

- Player win: `2x bet` returned to balance (net `+1x bet`).
- Dealer win: `0` returned (net `-1x bet`).
- Push: `1x bet` returned (net `0`).
- Player blackjack: `2.5x bet` returned (3:2 net payout).

## State machine

Round states:

- `IDLE`
- `DEALING`
- `PLAYER_TURN`
- `DEALER_TURN`
- `ROUND_RESOLVED`

Terminal rule:

- `ROUND_RESOLVED` is terminal; subsequent hit/stand/double must return `409 Conflict`.

## Persistence and invariants

- Session cannot own multiple active rounds.
- Session balance always matches the latest round snapshot balance.
- Round stores summary fields (`state`, `bet`, `balanceBefore`, `balanceAfter`, `outcome`).
- Round events and round snapshots are stored for replay/debug.

## API contract

- `POST /api/round/start` body `{ bet }`
- `POST /api/round/hit` body `{ roundId }`
- `POST /api/round/stand` body `{ roundId }`
- `POST /api/round/double` body `{ roundId }`
- `GET /api/history`
- `POST /api/session/reset` body `{ confirm?: true }`

## Error mapping

- `400` invalid payload or invalid bet.
- `403` session/round mismatch.
- `409` invalid transition.
- `422` insufficient balance.
- `500` unexpected error (include trace id in response and logs).
