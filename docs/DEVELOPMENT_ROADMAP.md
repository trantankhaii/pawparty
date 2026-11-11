# Paw Party — Evidence-based roadmap

## Phase 1: Stabilization (ship gate)

1. Confirm `npm test` and `npm run vercel-build` in CI for the reconnect branch.
2. Verify legacy room recovery after refresh for guest and Facebook-cookie sessions.
3. Test 4 real devices/clients joining the same room on a staging Atlas database, including simultaneous play and dropped connections.
4. Verify Meta OAuth callback and `AUTH_MODE=facebook` in a configured staging deployment.
5. Add server-side concurrency, idempotency and deadline advancement checks; investigate players stuck in an in-progress game.
6. Record exact revision, failures and reproduced steps before any production promotion.

**Done when:** A full 4-player match, refresh/reconnect and a rematch are verified on separate devices, with zero critical rule, auth or wallet errors.

## Phase 2: Core game experience

- Property-based tests for the existing Tiến Lên rules, especially special chopping and first turn.
- Separate gameplay state updates from rendering; eliminate mobile card selection overlays.
- Accessibility/touch sizing, portrait/landscape testing and measured FPS on representative devices.
- AI bot difficulty levels with no access to hidden opposing hands.

**Done when:** Existing modes pass engine tests and target-device interaction checks, not just mocked DOM tests.

## Phase 3: Content expansion

- Define a stable mode interface for classic, God Cards, fast play and daily challenges.
- Implement **one** new mode end to end before adding another; test rewards, rules and matchmaking.
- Expand God Cards only after designing counters, limits and conservation rules.
- Add character customization, 3D previews and shop/inventory integration with server-authoritative ownership.

**Done when:** All UI controls are functional; no fake inventory, preview or gameplay buttons.

## Phase 4: Social ecosystem and LiveOps

- User profiles, friend invites, presence, ranked seasonal play and tournaments.
- Meta friends only through actual granted API capabilities; internal friend system as fallback.
- Economy balancing, event configuration and tracking of repeat engagement without pay-to-win ranked mechanics.

## Phase 5: Hardening

- Repeated real-Atlas integration, load tests and fault injection.
- Backups, rollback playbook, observability and issue triage.
- Production release only when staging evidence and approval exist.

## Working rule

Do not mistake implementing a handler for shipping a feature. Every milestone needs code, error handling, test evidence and device or staging verification as appropriate. Work only through small reviewable branches and PRs.
