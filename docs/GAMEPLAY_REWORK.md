# Gameplay Rework — Sprint 1

## Current verified baseline
Existing four-browser Chromium E2E completes a whole online Tiến Lên round, settles coins, starts a rematch, recovers from one offline browser and a Node process restart. These tests isolate WebGL scene.js; they do not establish physical-phone FPS or character motion quality.

## First V2 implementation — touch card interaction
The previous online.js rendered hand cards with per-card click handlers and had no gesture controller. This makes deliberate multi-card selection via touch dragging impossible. The new touch pointer controller distinguishes taps (toggle) from sweeps (additive selection), accumulates unique card IDs and updates the preview without rebuilding the hand during the gesture. It then commits the local selection and invokes the existing render() pipeline. Keyboard/mouse click selection remains available. No gesture submits a server move: server.cjs validates every play as before. The first Playwright regression checks tap select/deselect, multi-card sweep, and clear in a real mobile-emulated Chromium context.

## Acceptance gates
- [x] Preserve server-authoritative validation, multiplayer state, 52-card conservation and wallet settlement.
- [x] Implement touch tap toggle and multi-card sweep in the online hand.
- [ ] Confirm latest GitHub Actions Node 22/24 and mobile Chromium regression results.
- [ ] Real-device Android/iOS touch precision, scrolling behavior, rapid tapping and rotation.
- [ ] Add swipe-up-to-play only after robust rollback, gesture conflict handling and valid combo preview.
- [x] Added hand card node reconciliation: unchanged hands retain the same DOM card nodes during polling; browser test checks node identity. Latest CI verification pending.
- [ ] Inspect all Thần bài skill selection interactions and event-to-animation timing.

No production release until the acceptance gates are satisfied.
