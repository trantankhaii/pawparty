# Development roadmap
## Active cycle: stabilization
1. Record upstream audit and current service evidence.
2. Reproduce stale hand selection and false-positive online test, then fix.
3. Replace exhaustive legal-move enumeration with equivalent structured generation; validate against independent exhaustive oracle.
4. Run 10,000 seeded complete matches with conservation, valid-turn and winner checks.
5. Fix bot/online instant-win parity; add explicit compatibility rules metadata.
6. Publish feature branch + reviewable diff; do not merge unverified production changes.

## Next priority
- Verified rewarded-ad completion; never equate timer with watching.
- Atlas staging verification and database failover/rollback (local MongoDB replica-set CI now passes).
- Real Facebook login + two browser sessions + room completion.
- Offline bot practice without auth or server coin changes.
- Durable action receipts, room expiry/refunds, 2–4 seat readiness, AFK and server clock UI.
- Four fair bot levels accepting only own cards and public history.
- Strict classic/skill mode contracts and optional scoring variants.
- Rendering lifecycle, touch layout, mobile hardware performance.
- Internal friends, history/statistics, cosmetic progression.
- Ranked, daily challenges, tournaments only after foundational gates.

## Phases and release gate
Phase 1 is NOT complete until a full bot and multiplayer match passes in real staging browsers/devices with verified Facebook OAuth; local MongoDB server-handler full match now passes. Later phases follow user brief: experience → content → ecosystem → optimization → production.
No estimated completion percentages. Each item tracks Implemented / Tested / Integrated / Staging Verified / Production Verified independently.

## Cycle completed locally
Items 1–5 of this stabilization cycle are implemented and tested; see QA_REPORT.md. Feature branch/preview is the publication step. Phase 1 remains open. Proposed mode/skill evaluations are in MODE_PROPOSALS.md and SKILL_PROPOSALS.md.

## 2026-11-12 milestone
Local replica-set concurrency, server-side match completion and rematch are passing in both CI Node versions. Next priority: configure an isolated Facebook-enabled preview, verify Meta callback and two independent real browsers; validate Atlas transactions under network loss and real mobile performance. Phase 1 remains open.

## Resume milestone — 2026-11-12
Completed on stabilization PR #8: reconnect UI state from authenticated legacy-room API, safely skip explicit invitations and extra-table sessions, test guest/Facebook paths. CI passed (run 43148448566). Next gate is Facebook-authenticated staging Atlas multi-browser/physical-phone refresh and reconnect; local Chromium guest-session E2E is now passing; also test real network drops, timeout/AFK and reconnect after server restart. Stay in Phase 1 and keep PR in draft.

## Chromium gate milestone — 2026-11-12
Local browser E2E with four Chromium contexts and isolated MongoDB passes, including desktop owner reload, mobile-viewport same-room invitation reload and single opening move. Node 22/24 CI run 43154856215 green. Next: Meta OAuth staging environment, non-mocked WebGL performance on target phones, full UI match to settlement in the browser, network interruption/restart, AFK and request retry. Phase 1 remains open.


## Full-browser match and network reconnect milestone — 2026-11-12
Done in stabilization PR #8: four independent Chromium UI clients can finish a complete human-played match and start a rematch; tests validate settlement, wallet stake invariants and the previous-winner opener (run 43173836888). Playwright offline one-client/online recovery while another human makes a move is green (run 43174471761). Scene WebGL is isolated in this test only; no physical-device graphics claim. Next highest priority: Facebook-authenticated staging E2E, genuine phone WebGL/touch UX, server restart / AFK / slow network and MongoDB Atlas failover; keep production blocked until the separate release gates pass.


## Process restart milestone — 2026-11-12
Local Node process restart during a four-browser room is now tested and green (run 43175356003). Verified MongoDB authoritative state survives server process replacement and human UI can keep playing through settlement/rematch. This is not a test of Atlas failover or actual multi-region Vercel. Next Phase-1 release gaps remain: authenticated Meta login on isolated staging; non-mocked 3D UI/FPS and touch on physical Android/iOS; AFK, constrained bandwidth and retry edge cases; production observability and rollback. No production promotion.


## V2 Sprint 1 (2026-11-12)
First reversible implementation in PR #8: touch gesture selection, multi-card sweep, regression test. CI and physical-device gates remain explicit. Next: verify CI, test overlapping cards and rapid tap/swipe on real devices, fix polling-induced hand re-render, then tackle animation event sequencing. New modes/lobby/IK should not be shipped before core interaction is verified.


## V10 playable-content milestone
Implemented a real solo puzzle mode in `puzzle-core.js`/`puzzle.js` with five solver-verified challenges; new eight-card lobby mode launcher routes to seven *existing* online modes. Browser/CI checks are mandatory before deployment. Next creative work should prioritize (a) timed challenge variant only if server-independent fair scoring can be verified, (b) full saloon lobby 3D only with measured GPU budgets and practical device fallbacks, (c) table animation event timelines with cancel/replay continuity, (d) social systems that respect Meta friend permissions, (e) authoritative anti-abuse and economy audits. The rest of V2 studio ambition is **not implemented** by this milestone.
