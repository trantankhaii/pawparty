# Paw Party — QA status (2026-11-11)

## Regression targeted by this change

- Refreshing a legacy online room retains tab-scoped guest token but forgets the room UI.
- The new client reads `/api/me.active` and `/api/room?id=...`, enters the authoritative server room, and does **not** issue a new guest-registration or room-creation request.
- Invitation URLs and separately managed extra-table sessions bypass automatic legacy-room restore.

## Test evidence

A mocked-DOM regression scenario was added to `online-test.cjs` for an ongoing game, using a simulated reload and existing guest token.
**Execution results: pending GitHub Actions CI.** Do not count this as passed until jobs complete.

## Not verified in this pass

- Real Atlas transaction consistency/concurrent clients.
- Facebook OAuth end to end.
- Browser WebGL graphics, touch responsiveness, FPS.
- Vercel production deploy and functional smoke test.

## Release condition

Do not merge or promote solely on a static code inspection. Confirm CI, then verify reconnect and four clients on staging.
