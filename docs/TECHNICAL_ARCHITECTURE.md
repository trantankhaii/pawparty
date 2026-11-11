# Technical architecture
Browser HTML/CSS + global IIFE modules → same-origin Node Vercel API → MongoDB.
API adapter api/index.js imports server.cjs. game.cjs owns TLMN mutations; rules.js classifies/generates moves; skills.cjs applies catalog effects. bot-game.cjs and multiplayer share game.cjs.
server.cjs coordinates transactions; shop-service.cjs handles inventory and receipts; facebook-auth.cjs handles OAuth and hashed HttpOnly sessions. tables.cjs implements five separate extra games. Rendering remains separate in scene/characters/costumes/saloon/tables modules.
Collections: users, rooms, extraTables, inventories, shopTransactions, facebookSessions, registrationLimits.
## Realtime decision
Keep HTTP polling for stabilization. State is durable, not in Vercel memory. Timeouts advance on requests, so all-disconnected tables pause. Do not introduce WebSocket server inside a request function or paid infrastructure. Measure polling traffic and p95 response before choosing a persistent realtime host; retain Mongo authoritative transactions and replayable commands if transport changes.
## Verification layers
Unit: rules/game/skills. Contract: fake DOM and mock Mongo (not integration with actual driver). Needed next: disposable replica-set database, parallel clients, rollback/reconnect/idempotency; then authenticated preview browser.
## Release controls
Work on feature branch; preview only. No production promotion until required real DB/auth/multi-client gates pass. Secrets stay in environment. No destructive migrations. Existing app auth behavior preserved.
## Repository provenance
Local snapshot based on remote 42ab435. Publish changed files onto remote base tree, never push unrelated local snapshot history or replace entire remote tree.
