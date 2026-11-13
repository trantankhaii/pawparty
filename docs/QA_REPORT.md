# QA report — 2026-11-11
Baseline Node v24.22.1: all 10 existing *test.cjs suites exit 0 (mock/unit tests).
Production read-only smoke: /api/health HTTP 200 database ready + facebook auth; /api/auth/config HTTP 200 required/configured true.
Initial audit did not include real MongoDB; updated 2026-11-12 CI evidence below does. OAuth, mobile hardware, load, FPS and browser play remain unverified.
Final local gate passed: 50 JavaScript modules syntax-checked, 12 suites passed, 10,000 seeded simulations passed, 24 public assets built. Unit/contract test success is not staging or production verification.

## Regression evidence
- Before fix: online-test failed: expected 1 selected card after opponent swap, actual “Đôi · 2 lá”. After reconciliation: passed, including waiting/play/finished screens and polling.
- Before receipt fix: replay after event eviction returned 400 “Bàn vừa thay đổi”. After fix: replayed=true, use count still 1.
- Bot rematch fixture: immediate instant winner, exact +300 per win, duplicate start does not re-credit.
- rules-test: 4,864 candidate lists exactly equal independent legacy oracle, including unsorted hands and order.
- simulation-test: 10,000 seeded deals, 447,008 moves, 9,149 hide/boxing activations, 307 instant wins; longest ordinary match 78 moves. 52-card conservation checked after mutations. 10.352 seconds on Node v24.22.1. Full result: evidence/simulation.json. Other four skills covered by existing unit tests, not the 10k skill scheduler.
- No FPS, real device, real OAuth, load or Atlas transaction claim is made; local MongoDB transaction results follow.


## 2026-11-12: real database verification
- GitHub Actions run 43146941036 passed on both Node.js 22 and Node.js 24. Full standard unit, build and 10,000-seeded-game gates also pass.
- Dedicated real-mongo-test.cjs runs on a disposable localhost MongoDB 7 single-member replica set using the actual mongodb driver and transactions, not a mock. A random test database is created and deleted by the test.
- Five guest accounts; concurrent fourth-seat joins accept exactly one of two applicants. Room ownership and four player escrows are conserved.
- Two identical parallel play actions admit exactly one mutation. The server continues through a full four-person match, preserves 52 unique cards, pays winner once, resumes room state after simulated client-memory loss and begins a rematch with previous winner opening.
- Two concurrent duplicate purchase commands return one receipt with exactly one debit and one unlock.
- Production auth is fail-closed: VERCEL_ENV=production with AUTH_MODE=guest returns 503, preventing guest registration. GitHub Actions run 43146941036 includes this regression.
- Live read-only smoke on 2026-11-12: production database ready and authMode=facebook. Latest preview database ready but authMode=guest and Facebook configured=false.
- Limitations: single-node local MongoDB is not Atlas staging; client state reacquisition over API is not a real browser refresh; no real Meta OAuth, four-device live match, packet loss, FPS, WebGL or production deployment of this branch has been verified.

## 2026-11-12 — Browser-state room recovery contract
- Source change: online.js now reconstructs the active 12-character legacy room from the authenticated /api/me.active and /api/room snapshot after a page reload. The browser stores no independent authoritative card state.
- Explicit room invitation URLs, extra-table links and existing extra-table sessions skip automatic recovery. Repeated overlapping resume requests do not initialize the UI twice.
- New online-resume-test.cjs passes on Node.js 22 and 24: guest-token and Facebook-cookie-style API calls, waiting/playing/finished room rendering, room controls, no guest registration, no create-room request, anonymous/no-active handling, invite precedence and single-flight race prevention.
- GitHub Actions run 43148448566: SUCCESS on Node 22 and Node 24, 13 unit/contract suites, full build, 10,000 seeded game simulations and real local MongoDB transaction integration.
- Preview for commit eb0bea55bb8227b3ddaa15460dd99e15adf6fbeb: Vercel READY; health 200 database ready, authMode guest; auth config required=false configured=false. Production read-only health: authMode facebook and database ready.
- Test fixture uses a simulated DOM and authenticated HTTP responses; at that earlier stage, page reload and multi-browser flow were **not yet verified**; see the new Chromium run below. Do not confuse mocked browser controls with an end-to-end device test.
- No production deployment was requested or performed.


## 2026-11-12 — browser UI, multiplayer and reload verification
**GitHub Actions run 43154856215 — PASSED on Node.js 22 and 24.** Commit 378caa55365f7cff7f898538edc4707f5de35cc4.
- 13 unit/contract test suites, syntax and build gate, 10,000 seeded Tiến Lên simulations and a genuine local MongoDB 7 replica-set integration test passed.
- A Playwright Chromium 1.65.0 E2E created four isolated browser contexts, including one mobile viewport/touch emulation. Clients used the actual JavaScript UI, Node HTTP server and MongoDB driver on an isolated randomized local test database.
- Tests covered real UI room creation and joins, per-player hidden hands, consistent authoritative game revision, selection and play of the opening 3-spades, restoration of the owner's session after desktop reload, and restoration of the invited player's session after mobile-emulated reload without a new guest registration.
- The invitation bug was real: a page opened with ?room=ROOM previously skipped auto-resume even when ROOM was the session's active room. The corrected logic resumes the same active room while leaving invitations to different rooms untouched. Focus/visibility event handlers also refresh stale room state and de-duplicate overlapping poll requests.
- **Scope limit:** GPU scene.js is isolated with a no-op renderer **only inside this browser test** to exercise UI/network/state without four simultaneous WebGL scenes overwhelming the CI runner. The 3D/game WebGL experience, actual Android/iOS phones, network fault injection, real Meta OAuth, real staging Atlas failover and production feature release remain unverified.
- Smoke: preview deployment for this commit READY, /api/health HTTP 200 with database=ready, authMode=guest, /api/auth/config required=false configured=false. Production read-only /api/health HTTP 200 with authMode=facebook. No production writes or promotions.


## 2026-11-12 — Complete four-human browser match and offline recovery
**GitHub Actions run 43173836888** (commit e605d4aa5baddccdf6165591956376a1e2066b6b): PASS Node 22 + 24. Four separate Playwright Chromium contexts used the real browser UI, Node HTTP API, and disposable local MongoDB 7 replica-set to finish a 37-action four-human round. Verified winner's empty hand, server winner identity, room settlement, exactly one winning payment (4× stake), precisely one original stake charged to each player, all-ready rematch, previous-winner opener, round increment, and one new stake per player.

**GitHub Actions run 43174471761** (commit 789717a54825624d8380b2b591c3d698cf1ad837): PASS Node 22 + 24. A Chromium browser context was put into genuine Playwright offline mode while a different human browser continued a legal card play; after reconnect the disconnected browser fetched the updated authoritative revision. UI changed from retry notice to accurate recovered notice. The suite then completed a 36-action four-human round with settlement and rematch, and all existing tests passed.

Verification scope: 13 unit/contract suites, 10,000 seeded simulations, real local MongoDB transactions, real browser UI/API actions, desktop and mobile viewport/touch emulation; only the scene.js GPU renderer is substituted by a no-op inside this isolated CI E2E. Playwright offline mode is a simulated browser network disconnect, not measured cellular packet loss or a physical Android/iOS test. Real Meta OAuth, Facebook-enabled staging, Atlas failover, WebGL performance, real low-bandwidth/latency, server restart and AFK remain pending. These results do not qualify the branch for production.
Preview for commit 789717a: Vercel READY, /api/health HTTP 200 database=ready authMode=guest, /api/auth/config required=false configured=false. Production read-only /api/health remains HTTP 200 database=ready authMode=facebook. No production promotion, destructive migration or new paid service.


## 2026-11-12 — HTTP process restart in an active four-person match
**GitHub Actions run 43175356003** (commit 6c70e87d114c04fad3f5a4287fd5f2bdbb04b940) PASSED on Node 22/24. The Node HTTP game server was killed and started as a fresh process against the same disposable MongoDB 7 replica set while four independent Chromium browser clients were seated and a round was active. After /api/health returned ready, each logged-in client retrieved its original seat, unchanged room revision, exactly its private hand, counts and top; no other player's hand was exposed. A human browser then committed another valid move, and the same room completed a 35-action match with correct winner wallet settlement and all-ready rematch. The test also retained offline/reconnect and browser reload coverage. This confirms local process restart recovery, not Vercel regional failover, MongoDB Atlas outage resilience, physical device performance, or real Meta OAuth.
Preview at commit 6c70e87: Vercel READY, health 200 database=ready authMode=guest, auth config required=false configured=false. Production read-only health 200 database=ready authMode=facebook. No production promotion, migration or paid infrastructure changes.


## V2 Sprint 1 — touch selection implementation (2026-11-12)
Code commit 5ee56121422f672a71adc32e8ab4c23e1072e4c5 introduced pointer-driven touch tap toggle and additive multi-card sweep. Commit 63cf7468832da413d2dfb877a82b2229fbae4a09 suppressed synthesized clicks to avoid double toggle. Mobile CSS blocks document panning during card touch, and tests/browser-e2e.cjs adds a real Chromium mobile-viewport test for tap twice, swipe across three cards, and clear. All moves remain server-authoritative. **Do not call this verified until CI 43186179161 passes Node 22 and Node 24**, and do not claim physical mobile hardware testing. Real device swipe, screen rotation and accessibility remain outstanding.

V2 follow-up commit 5b0171fe962d62bd221f73daa80fff86492fa71f changes render() to preserve unchanged hand card nodes during poll, avoiding pointer-capture and focus disruption; tests/browser-e2e.cjs now asserts the first card's DOM identity after a forced focus poll. CI acceptance run 43186519710 pending; physical-device validation not performed.

## V2 Sprint 2 — Three.js card mesh reuse
Scene hand sync now retains meshes across selection and hand changes (commits f40ed8c, eee0295). `scene-mesh-test.cjs` runs the actual sync function in a minimal mesh harness: no allocations on selection, existing card identity retained, one allocation for one new card, and fan X positions correct. This is a logic/resource regression, **not a GPU performance measurement**. CI runs on Node 22/24 are the acceptance gate; physical WebGL FPS, card-to-hand contact, character IK and memory profiling remain unverified.


## V10 challenge-mode acceptance evidence (2026-11-13)
Added `puzzle-core-test.cjs` (5 solvable puzzles, no duplicated physical cards across own hand/threats, invalid move refusal, and four intentional strategic traps). Extended `tests/browser-e2e.cjs` to select the actual lobby puzzle, win chapter 1 via UI card taps, unlock chapter 2, encounter strategic defeat, retry, use solver-based hint, and return to existing online flow. `server.cjs` static whitelist and `build.cjs` include the two new browser scripts. Production OAuth, real handheld device and WebGL FPS cannot be inferred from this test. CI results must be checked independently before release.
