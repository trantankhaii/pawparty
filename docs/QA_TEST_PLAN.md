# QA test plan
Baseline suites: server-test, online-test, ui-test, room-list-test, skills-test, shop-test, server-integration-test, god-hud-test, saloon-test, facebook-auth-test.
Use isolated process per suite to avoid mocks leaking. Fake Mongo tests do NOT certify actual concurrency/rollback.
Add regression fixtures before each fix. Legal moves compared with independent exhaustive subset classifier on seeded hands, tables, opener rules; preserve ordering/tie behavior.
10,000 seeded simulations: cap steps; 52 unique cards across hands/discard at every transition; illegal commands unchanged; no empty hand before winner; no wrong winner; four seats; opener and rematch cases; classic and skill runs.
Frontend: real lifecycle fixture with classList/dataset, check no swallowed errors; poll updates hand, stale selection pruned; finished/next round; leave restores handlers.
Completed in local MongoDB CI: concurrent last-seat joins, double purchase, stale revision, full four-player game, authenticated HTTP room recovery and rematch. Pending: Atlas failover/rollback, dropped-network response/retry, actual browser reconnect, server restart, timeout settlement; real Meta OAuth; mobile/desktop browser flow and FPS/RAM measurements.

## Real MongoDB test gate
Run real-mongo-test.cjs only with a disposable localhost replica-set on port 27017. The test rejects remote URIs, uses randomized database names, drops its own test data and is excluded from the ordinary wildcard unit runner. CI provisions MongoDB 7 on the runner. Never point this test at production or preview data.

## Browser restore gate
Automated online-resume-test.cjs covers room-state restoration on a simulated DOM, session handling, correct waiting/playing/finished views and invitation precedence. Before release, exercise Playwright or real Chrome sessions with a configured isolated Facebook staging environment: create/join a four-player room, refresh one participant, verify identical revision and secret hand, advance turns, disconnect/reconnect, leave/rematch, and confirm no new accounts or duplicate wagers. Record actual environment, steps and logs.

## Browser UI E2E now in CI
Node 24 CI provisions Playwright Chromium and runs tests/browser-e2e.cjs against local HTTP server and disposable MongoDB. It tests four independent browser identities (one touch/mobile viewport emulation), room creation/join, private card access, first card play, same-revision server snapshots and reload restoration of desktop owner and mobile invited player. Only GPU scene.js is stubbed for test isolation; game logic, HTTP and MongoDB remain real. Passing run: 43154856215. Additional release gates: Meta OAuth real callback, independent physical devices with WebGL, complete match/rematch UI, drop/reconnect, server restart, Atlas failover and load/FPS/RAM measurement.


## Full UI match and browser offline/online coverage — passing
tests/browser-e2e.cjs on Node 24 uses Chromium browser contexts and actual HTTP/MongoDB to play Tiến Lên to winner, verify payout and rematch. Run 43173836888 green. Expanded test calls context.setOffline(true) for an inactive-seat client, commits a genuine UI move from an online peer, then restores the disconnected context and checks revision convergence and recovery notice. Run 43174471761 green. The GPU scene is stubbed for this test only and not considered validated. Pending release gates: Meta OAuth real user callback and Facebook-gated staging, full WebGL on physical phones, interrupted write / stale retry, slow/mobile data network and websocket-less poll scale, database cluster failover and process restart. Do not claim production verified from these isolated results.


## Process restart coverage — PASS locally
Run 43175356003 reboots Node server.cjs while four live Chromium browser sessions are in one match. The same disposable MongoDB replica set persists the game state. Checks include server health, identical player seat/secret hand before and after restart, unchanged revision, continuing play via the user-facing card controls, winner settlement and rematch. This does not exercise a true Atlas election or Vercel cloud regional outage. Test fault-injection against staging Atlas, low-bandwidth mobile networks, physical WebGL, Facebook Login and AFK handling before production.
