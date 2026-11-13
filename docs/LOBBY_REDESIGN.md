# Premium Lobby — V2 Direction

## Existing reality
The current HTML lobby, room directory, online game and separate extra tables are operational components, not a complete 3D social club. Do not replace working room entry and Facebook gate with an untested mockup.

## Design direction
Wild West Social Club: visually rich but legible layout, obvious Play action, true server-owned room directory, actual four-seat waiting state, invite link and ready status. Desktop: clear primary action with social panel; mobile: bottom navigation and one-thumb Play, safe-area aware. A 3D avatar preview is optional progressive enhancement, not a dependency for finding a room.

## Implementation gates
- Audit each visible button against a working route/action.
- Add lobby 3D only after real FPS profiling and asset-license verification.
- Verify browser back/forward, resume, invite, and four-player ready on narrow screens.
- Separate game mode cards by Released, In development, and Concept.

Status: design direction only; no claim of a new shipped lobby.


## V10 implemented — discoverable game modes (2026-11-13)
The lobby now has an eight-tile mode showcase: seven *previously existing* real online flows (classic, skill, dice, race, poker, blackjack, baccarat) and one *new playable offline puzzle*; each button routes into the existing online creation dialog with its mode preselected, or to the dedicated puzzle arena. The old primary bot/online controls remain functional. Layout adapts to two/one columns on tablet/mobile, with reduced-motion support. This is a visible 2D saloon UI enhancement, **not** a claimed animated 3D social club. Account/friends, WebGL hardware and Meta OAuth remain separate gates.
