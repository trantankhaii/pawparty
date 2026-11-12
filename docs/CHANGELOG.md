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
