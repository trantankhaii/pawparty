# Technical architecture
Browser HTML/CSS + global IIFE modules → same-origin Node Vercel API → MongoDB.
API adapter api/index.js imports server.cjs. game.cjs owns TLMN mutations; rules.js classifies/generates moves; skills.cjs applies catalog effects. bot-game.cjs and multiplayer share game.cjs.
server.cjs coordinates transactions; shop-service.cjs handles inventory and receipts; facebook-auth.cjs handles OAuth and hashed HttpOnly sessions. tables.cjs implements five separate extra games. Rendering remains separate in scene/characters/costumes/saloon/tables modules.
Collections: users, rooms, extraTables, inventories, shopTransactions, facebookSessions, registrationLimits.
## Realtime decision
Keep HTTP polling for stabilization. State is durable, not in Vercel memory. Timeouts advance on requests, so all-disconnected tables pause. Do not introduce WebSocket server inside a request function or paid infrastructure. Measure polling traffic and p95 response before choosing a persistent realtime host; retain Mongo authoritative transactions and replayable commands if transport changes.
## Verification layers
Unit: rules/game/skills. Contract: fake DOM and mock Mongo (not integration with actual driver). CI now runs the actual MongoDB driver against a disposable local replica set and tests parallel clients, settlement and rematch. Needed next: Atlas failover/rollback, browser reconnect across devices, authenticated Facebook preview.
## Release controls
Work on feature branch; preview only. No production promotion until required real DB/auth/multi-client gates pass. Secrets stay in environment. No destructive migrations. Production Vercel requires AUTH_MODE=facebook and fails closed otherwise; preview may use guest accounts for isolated testing.
## Repository provenance
Local snapshot based on remote 42ab435. Publish changed files onto remote base tree, never push unrelated local snapshot history or replace entire remote tree.

## Observed environments on 2026-11-12
Production /api/health reports database ready with Facebook auth. The latest preview reports guest auth with Facebook unconfigured and a separately named preview database. Vercel READY is not proof of Facebook end-to-end behavior. Production fails startup if AUTH_MODE is not facebook.

## Browser lifecycle and verification
Legacy-room client stores transient UI state in online.js. On boot it reads the authenticated server profile's active room and latest room snapshot, including when the URL's invite points at that same active room. A different invite and extra-table session retain precedence. Visibility/focus events trigger server resynchronization; poll requests are single-flight per session epoch. Playwright CI exercises four actual browser UI contexts plus local MongoDB/HTTP. To avoid oversubscribing CI with four WebGL scenes, scene.js is stubbed only inside this E2E, so WebGL/mobile hardware validation remains a separate gate.


## Browser connectivity lifecycle (2026-11-12)
online.js uses a single in-flight room poll per session epoch; focus, visibilitychange and online events request resynchronization. A transient polling failure records a retry notice; after /api/room and /api/me succeed again, the notice is replaced with a recovered message only if the retry notice has not been superseded by a skill/game event. The 4-context Chromium E2E toggles one context's network offline while other clients keep playing, then validates recovery. Actual mobile network and physical device graphics are not covered. Server-authoritative room revisions, card ownership, settlement, and rematch are verified against real local MongoDB via UI. Realtime architecture remains HTTP polling over Vercel serverless; load and operational cost should be assessed before scaling.
