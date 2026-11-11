# Changelog
## 0.9.5 stabilization — in progress, not released
- Audited actual GitHub main 42ab435 instead of obsolete 0.6 local files.
- Recorded production health/config evidence and distinguished mocks from real integration.
- Added project/design/architecture/roadmap/QA documents.

### Implemented and locally tested
- Reconcile selected cards with latest server hand in bot and multiplayer views.
- Structured legal-move enumeration exactly preserves legacy candidate order; shared CommonJS/browser rules export.
- Explicit pawparty-legacy-v1 descriptor; seeded deal injection for reproducible testing, production still crypto RNG.
- Instant wins now checked on bot rematches, matching online rules; retries do not pay twice.
- Per-match skill action receipts survive public event-buffer eviction.
- Fixed online DOM fixture and assertions so render failures cannot report a false pass.
- Full-source syntax runner, isolated test runner and 10,000-game simulation build gate.
