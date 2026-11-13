# Animation System — V2 Audit

## Existing state
scene.js already implements Three.js scene, camera, table and character effects. This sprint has not proven skeletal IK, physical card-to-hand contact, realistic joints, or non-penetration on a real GPU. The Chromium E2E deliberately replaces scene.js with a stub and cannot be cited as proof of 3D animation quality.

## Proposed architecture
Animation state machine driven by authoritative room event IDs and a separate cosmetic timeline. Each event is idempotent and can be skipped after reconnect. Character locomotion / seated idle / look-at / selecting / playing / reacting / winning are visual states; they never mutate the game engine. For card throw, define hand attachment point, release time, and table landing anchor; verify GPU rendering before declaring completion.

## Quality gates
- Frame capture on desktop WebGL and actual midrange Android GPU.
- Hands and cards contact without intersection; clothing/skin variants valid.
- Reduced-motion preference and animation skip.
- No duplicated event on room polling/reconnect.
- FPS and memory measurements for 10 consecutive rounds.

Status: architecture specification, **not implemented or verified**.

## V2 implementation — GPU hand mesh lifetime
`scene.js` now reuses existing Three.js hand-card meshes on selection updates and when cards remain in the hand, rather than recreating all 13 meshes for every tap. The frame loop continues interpolating each mesh toward its selected offset. `scene-mesh-test.cjs` extracts and exercises the real sync implementation using a lightweight mesh harness to assert no allocations on selection, identity retention and exactly one allocation for a new card. This is a resource-lifetime optimization, **not** proof of IK, cinematic character animation, or real GPU frame rate.
