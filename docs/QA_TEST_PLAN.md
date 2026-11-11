# QA test plan
Baseline suites: server-test, online-test, ui-test, room-list-test, skills-test, shop-test, server-integration-test, god-hud-test, saloon-test, facebook-auth-test.
Use isolated process per suite to avoid mocks leaking. Fake Mongo tests do NOT certify actual concurrency/rollback.
Add regression fixtures before each fix. Legal moves compared with independent exhaustive subset classifier on seeded hands, tables, opener rules; preserve ordering/tie behavior.
10,000 seeded simulations: cap steps; 52 unique cards across hands/discard at every transition; illegal commands unchanged; no empty hand before winner; no wrong winner; four seats; opener and rematch cases; classic and skill runs.
Frontend: real lifecycle fixture with classList/dataset, check no swallowed errors; poll updates hand, stale selection pruned; finished/next round; leave restores handlers.
Required but pending: real Mongo parallel last-seat joins, double purchases, stale revision, lost response/retry, session reconnect, restart, timeout settlement; real Meta OAuth; mobile desktop browser full flow and FPS/RAM measurements.
