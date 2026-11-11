# Paw Party — Project Audit (2026-11-11)

## Scope and evidence

Read-only source inspection of the `main` repository at the start of this work:
`package.json`, `README.md`, `ONLINE.md`, `rules.js`, `game.cjs`, `server.cjs`, `online.js`, `facebook-auth.cjs`, `facebook-ui.js`, `tables-ui.js`, and CI/test entrypoints.
This report is **not** proof that live MongoDB Atlas, Meta OAuth or production Vercel works.

## Confirmed from source

- Package version: 0.9.4; runtime Node.js 22+; MongoDB driver.
- Traditional TLMN engine: `rules.js` + `game.cjs`, turn logic and card combinations, 4 seats.
- Online transport: HTTP polling (about 1.2s between legacy-room reads), MongoDB transactions.
- Authentication: guest token scoped to browser session in guest mode, Facebook cookie session when `AUTH_MODE=facebook`.
- Legacy rooms, shop/inventory, skill actions and additional game modes have server handlers and test code.
- CI configuration runs `npm test` and `npm run vercel-build` on Node.js 22 and 24.
- Integration tests use a **mocked in-memory MongoDB**, not Atlas. UI tests are simulated DOM checks, not mobile-browser verification.

## Findings and priority

| Severity | Observation | Evidence | Action |
|---|---|---|---|
| P0 | Refreshing an active legacy online table lost its client-side room, even though guest session token was stored. | `online.js` initialized `room=null` and did not recover `/api/me.active` | Restore authenticated server room on load; add regression test (this branch). |
| P0 — verify | Multiplayer relies on repeated polling and authoritative MongoDB operations. Multi-device reconnect, write conflicts and timeout advancement are **not verified** against Atlas. | `server.cjs` + test harness | Real-DB concurrency/reconnect tests before release. |
| P0 — verify | Facebook login may fail if production `FB_APP_ID`, `FB_APP_SECRET`, callback URL, Meta permissions or cookie behavior differ from test configuration. | `facebook-auth.cjs` | Verify OAuth in configured staging and production, without publishing secrets. |
| P1 | Gameplay regression tests cover limited simulations. | `server-test.cjs` currently runs 20 automatically completed games | Add deterministic property-based simulation and alternative ruleset tests. |
| P1 | Game rules are coupled to an immediately invoked browser global in `rules.js`. | `game.cjs` loads it with Node VM | Stabilize versioned rulesets without silently changing existing rules. |
| P1 | Documentation includes legacy v5 text although source version is 0.9.4. | `README.md`, `package.json` | Reconcile docs only against observed behavior. |

## Feature status terminology

- **Present in source** does not imply integration tested.
- **Mock tested** is not the same as **real-database verified**.
- **Browser verified** requires an actual target browser.
- **Production verified** requires observation of the deployed URL and backend.

## Risks and non-goals of this change

No production DB write, destructive migration, new paid service, deployment promotion, change to TLMN rules, or alteration of OAuth privileges is proposed.
A restored user remains subject to the existing `/api/leave` restriction during active matches; reconnect is not a substitute for a reconnect-aware player-abandonment policy.
Additional table modes have a separate session/room manager and are not part of this legacy Tiến Lên reconnect fix.
