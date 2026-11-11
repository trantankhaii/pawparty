# QA report — 2026-11-11
Baseline Node v24.22.1: all 10 existing *test.cjs suites exit 0 (mock/unit tests).
Production read-only smoke: /api/health HTTP 200 database ready + facebook auth; /api/auth/config HTTP 200 required/configured true.
No real OAuth login, Mongo transaction/concurrency, mobile hardware, load, FPS or browser play test performed this cycle yet.
Final local gate passed: 50 JavaScript modules syntax-checked, 12 suites passed, 10,000 seeded simulations passed, 24 public assets built. Unit/contract test success is not staging or production verification.

## Regression evidence
- Before fix: online-test failed: expected 1 selected card after opponent swap, actual “Đôi · 2 lá”. After reconciliation: passed, including waiting/play/finished screens and polling.
- Before receipt fix: replay after event eviction returned 400 “Bàn vừa thay đổi”. After fix: replayed=true, use count still 1.
- Bot rematch fixture: immediate instant winner, exact +300 per win, duplicate start does not re-credit.
- rules-test: 4,864 candidate lists exactly equal independent legacy oracle, including unsorted hands and order.
- simulation-test: 10,000 seeded deals, 447,008 moves, 9,149 hide/boxing activations, 307 instant wins; longest ordinary match 78 moves. 52-card conservation checked after mutations. 10.352 seconds on Node v24.22.1. Full result: evidence/simulation.json. Other four skills covered by existing unit tests, not the 10k skill scheduler.
- No FPS, real device, real OAuth, load or actual Mongo transaction claim is made.
