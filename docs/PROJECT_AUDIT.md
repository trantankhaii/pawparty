# Paw Party — audit 2026-11-11
Baseline: GitHub main 42ab435f970263557205540f3579635b301281bc, package 0.9.4.
56 tracked files downloaded through authenticated GitHub connector to outputs/pawparty-studio. Old outputs/pawparty is 0.6 and MUST NOT overwrite main. Local Git is a source snapshot, not a clone of remote history.

## Evidence and status
| Feature | Classification | Evidence / limits |
|---|---|---|
| Card classification / chopping | Working, needs improvement | rules.js shared by UI and game.cjs; existing 20-game test passed; exhaustive 8191 subset scan for each 13-card decision |
| Game turns / skill effects | Working, tested at unit level | server-test, skills-test pass; four seats hard-coded; 6 skills, capped uses and cooldown |
| Bot | Implemented/integrated, needs improvement | bot-game.cjs calls authoritative engine; one greedy difficulty; requires server/auth; no offline practice |
| Online rooms | Implemented, not staging verified | server.cjs Mongo transactions, revisions, request-driven timeout; mocked API tests pass |
| MongoDB production initialization | Production smoke verified | GET /api/health 200: database=ready, authMode=facebook, 2026-11-11; NOT proof of concurrent transactions |
| Facebook | Code and mock tests; configured in production | GET /api/auth/config 200 required=true configured=true; real OAuth not exercised this cycle |
| Friends | Incomplete | Facebook app friends + presence; no internal friend requests |
| Shop / inventory | Implemented, mock-tested | 6 skills, 20 procedural outfits, purchases with transaction IDs, inventory versions |
| 3D / mobile / audio | Implemented, needs device verification | Three 0.170 CDN; procedural characters/saloon/NPCs, quality levels, synthesized audio, touch picking; FPS unmeasured |
| Extra modes | Implemented, limited mocked tests | dice, race, baccarat, blackjack, simplified poker in tables.cjs; not requested ranked/tournament modes |
| Ranked / survival / tournaments / daily challenges | Not developed | No services or UI implementation |
| XP / quests / achievements / seasons | Not developed | No modules/collections |
| CI / build | Implemented, needs stronger gates | syntax + tests in build; no lockfile; workflow fixed branch allowlist |
| Git → Vercel | Production verified for historical commit | dpl_6sd9m62bwkmkXAhPwLQ4PQgVnTrG READY source=git; this cycle changes not released |

## Priority defects / gaps
P1: online selection remains after opponent swap/water changes own hand; stale cards may be submitted. Reproduce with controlled API snapshots.
P1: rewarded ads claims previously trusted elapsed time + client ticket, not provider completion. Fixed in this branch by disabling ad rewards server-side and hiding the client entry point until a server-verifiable provider callback is available. No coin reward can currently be claimed from the browser.
P1: online DOM test has missing classList/dataset methods; code catches render error, yet test reports success after only checking visibility.
P1: bot rematches skip instant-win checking whereas online beginRound checks every deal.
P1: local real-Mongo joins, plays and purchases now pass in CI; real Atlas failover/rollback and Facebook OAuth remain unverified.
P2: exhaustive choices generation makes large simulation and mobile hints costly.
P2: same-origin POST check absent Origin accepted; OAuth state not persisted one-use; deletion not transactional and ignores extra-table/bot participation. Security review needed.
P2: room GET opens transaction even on ordinary poll; 1.2s room polling plus profile request, latency/cost not measured.
P2: README/ONLINE/FACEBOOK_SETUP contain stale statements about local bot wallet and deployment.
P2: rules omit thoi/cong; preserve legacy behavior until optional versioned ruleset exists.
P2: skill dedup lives only in last 30 events; play retries rejected by revision, no stable receipt replay.
No secrets read or stored. Production data untouched.

## Cycle resolution
Stale-selection, bot rematch instant wins, false-positive DOM fixture, skill receipt expiry, and unverified ad rewards corrected with regressions. Candidate generation optimized with exact equivalence testing. Real Mongo initialization and Facebook config are now confirmed by production read-only smoke; earlier access/setup blocker is historical, not evidence that production is still unconfigured. MongoDB local replica-set concurrency now passes CI; real Atlas concurrency and Facebook sign-in remain unverified.


## 2026-11-12 findings

## 2026-11-12: real database verification
- GitHub Actions run 43146941036 passed on both Node.js 22 and Node.js 24. Full standard unit, build and 10,000-seeded-game gates also pass.
- Dedicated real-mongo-test.cjs runs on a disposable localhost MongoDB 7 single-member replica set using the actual mongodb driver and transactions, not a mock. A random test database is created and deleted by the test.
- Five guest accounts; concurrent fourth-seat joins accept exactly one of two applicants. Room ownership and four player escrows are conserved.
- Two identical parallel play actions admit exactly one mutation. The server continues through a full four-person match, preserves 52 unique cards, pays winner once, resumes room state after simulated client-memory loss and begins a rematch with previous winner opening.
- Two concurrent duplicate purchase commands return one receipt with exactly one debit and one unlock.
- Production auth is fail-closed: VERCEL_ENV=production with AUTH_MODE=guest returns 503, preventing guest registration. GitHub Actions run 43146941036 includes this regression.
- Live read-only smoke on 2026-11-12: production database ready and authMode=facebook. Latest preview database ready but authMode=guest and Facebook configured=false.
- Limitations: single-node local MongoDB is not Atlas staging; client state reacquisition over API is not a real browser refresh; no real Meta OAuth, four-device live match, packet loss, FPS, WebGL or production deployment of this branch has been verified.

## Reload recovery addendum — 2026-11-12
The online.js in-memory room was null after a reload despite the persisted guest token or existing Facebook cookie. The authoritative MongoDB room could already be fetched from /api/me.active plus /api/room. The stabilization branch now restores it automatically when appropriate. A dedicated DOM contract test passed in CI; no physical device or Meta OAuth browser proof yet. PR #9 independently proposed a similar fix, so avoid merging two copies without reviewing overlap.

## Browser stabilization verification — 2026-11-12
Chromium E2E on GitHub Actions run 43154856215 passed four isolated UI/network clients including mobile viewport emulation. Both owner reload and same-room invite reload rejoined the authoritative room. Previously, the invite query parameter blocked restoration; that root cause was corrected. Background-tab focus now triggers a refresh of the room snapshot without polling duplication. GPU rendering was substituted only for the browser UI E2E; actual phone WebGL performance and staging Meta OAuth remain unverified.


## V2 interaction audit — 2026-11-12
Found online.js selected hand cards only with individual onclick handlers and replaced all hand DOM nodes on every room poll. This made sweep selection unsupported and risked gesture disruption. Implemented pointer-based tap/multi-card swipe without rebuilding during the gesture, while preserving authoritative server validation. Remaining weakness: full DOM hand reconciliation on each poll, which must be fixed and tested before high-frequency input or animation claims. Existing Playwright E2E stubs scene.js, so no physical 3D animation proof exists.

V2 follow-up: hand DOM reconciliation implemented (commit 5b0171f); verify latest CI before marking green. The remaining risk is actual touch gestures under browser scroll, overlay and orientation changes on physical devices.
