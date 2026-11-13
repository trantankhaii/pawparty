# Changelog
## 0.9.5 stabilization — in progress, not released
- Disabled reward-ad coin claims until completion can be verified server-side; browser callbacks and elapsed-time tickets are player-controlled. Added integration coverage proving begin/claim cannot change a wallet even when ad environment flags are set.
- Audited actual GitHub main 42ab435 instead of obsolete 0.6 local files.
- Recorded production health/config evidence and distinguished mocks from real integration.
- Added project/design/architecture/roadmap/QA documents.

### Implemented and locally tested
- Reconcile selected cards with latest server hand in bot and multiplayer views.
- Structured legal-move enumeration exactly preserves legacy candidate order; shared CommonJS/browser rules export.
- Explicit pawparty-legacy-v1 descriptor; seeded deal injection for reproducible testing, production still crypto RNG.
- Instant wins now checked on bot rematches, matching online rules; retries do not pay twice.
- Per-match skill action receipts survive public event-buffer eviction.
- Fixed online DOM fixture and assertions so render failures cannot report a false pass.
- Full-source syntax runner, isolated test runner and 10,000-game simulation build gate.


## 2026-11-12 unreleased CI and auth safeguards
- Real MongoDB local replica-set integration suite: concurrent room joins and plays, completed match, simulated HTTP room recovery, rematch, double-purchase receipts and wallet accounting.
- CI workflow provisions temporary MongoDB 7; Node 22/24 green in run 43146941036.
- Production refuses to start when AUTH_MODE is absent or differs from facebook. Preview guest remains a supported isolated test configuration.
- No production changes, destructive migrations or paid services.

### 2026-11-12 — online recovery (unreleased)
- Recover in-progress online room after reload via authenticated /api/me and /api/room, including waiting and completed/rematch phases.
- Preserve explicit invite URLs and extra-table sessions; reject duplicate concurrent restore attempts.
- Added independent online-resume-test.cjs for guest and Facebook cookie behavior, rendering, anonymous session, invite precedence and race protection.
- Updated browser script version to avoid cached old online.js. CI run 43148448566 passed Node 22/24 with 13 suites and all MongoDB/simulation gates.

### 2026-11-12 — multi-client browser validation (unreleased)
- Refreshed the authoritative room on window focus / visibility return, guarding overlapping polling for the same room epoch.
- Fixed lost-room-after-reload when the player originally joined via an invitation URL. Identical active-room invites restore; different-room invites preserve intent.
- Added regression tests for focus, visibility and same/different invite URLs; bumped online.js cache version.
- Added Playwright Chromium desktop/mobile-emulation UI + network E2E backed by isolated MongoDB. Real UI creates/joins a 4-seat room, plays a card and restores both owner and invited participant after reload. GPU rendering is isolated in this test only.
- Node 22 and 24 CI passed run 43154856215; 13 suites, 10,000 simulations and real-driver Mongo concurrency tests also passed. No production release.


### 2026-11-12 — complete real-browser match and reconnect (unreleased)
- Extended tests/browser-e2e.cjs: four human browser contexts play a complete Tiến Lên round through real UI controls, settle the wallet once and start a properly debited rematch, with original winner opening.
- Test one Chromium context truly offline while another live player makes a move, then reconnect and verify server revision and room identity.
- online.js now reports successful recovery after transient network failure instead of permanently showing a stale retry error; added browser online-event refresh and dedicated mocked regression, bumped online.js script cache version.
- Node 22/24, 13 suites, 10,000 simulations and MongoDB/Chromium E2E green in runs 43173836888 and 43174471761. All changes remain in stabilization Draft PR #8, not production.


### 2026-11-12 — mid-match server restart verification (unreleased)
- Browser E2E now terminates the actual Node HTTP process during a four-player online round and starts a clean process with the same isolated test MongoDB.
- Verified persisted seats, independent hidden hands, server room revision, first legal UI move after process restart, 35-action full settlement, and rematch.
- CI run 43175356003 PASS Node 22/24, 13 suites, 10,000 seeded simulations and local MongoDB transaction tests. No production changes.


### V2 Sprint 1 — touch card gesture controller (unreleased)
- Add touch pointer controller in online.js: tap toggle and multi-card sweep selection with immediate visual preview and no hand re-render during drag.
- Suppress synthesized click after pointerup to prevent double toggle; keep mouse/keyboard click controls and server-authoritative gameplay unchanged.
- Add mobile CSS touch-action rules and Chromium mobile UI regression; bump script cache versions.
- New V2 design/technical documents for gameplay, animation, lobby and 12 candidate game modes plus five original mechanics. These are **not shipped modes**.

- V2 follow-up: reconcile unchanged online hand nodes instead of destroying/recreating every 1.2s; retain touch targets and selection state. Browser regression verifies card DOM identity after polling.


## 2026-11-13 — Paw Party V10 feature branch (not automatically production)
- Added `puzzle-core.js`: five deterministic, solver-verified multi-wave Tiến lên challenges. Genuine success/failure paths require preserving high combinations. The rule engine is shared with multiplayer.
- Added `puzzle.js` plus responsive puzzle arena: select cards, attack, hint, retry, advance, local completion unlock and victory/failure feedback. No wagering, no backend wallet mutation.
- Redesigned lobby mode discovery with eight interactive cards that open real game modes; existing seven online modes are **not misrepresented as new**.
- Bumped CSS and new JS cache URLs; added puzzle assets to public build and local server static whitelist.
- Added `puzzle-core-test.cjs` plus real Chromium E2E for puzzle win, trap, hint, retry and return to online.
- Branch/PR #8. Do not assert production, phone WebGL performance, or Facebook login validation from tests alone.
