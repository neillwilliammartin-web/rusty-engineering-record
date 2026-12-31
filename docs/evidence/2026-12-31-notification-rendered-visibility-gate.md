# Notification acknowledgement rendered-visibility gate

**Recorded:** 2026-12-31T11:30:00Z UTC  
**PR:** #1611  
**Reviewed head:** `d6c384a8730765d830e9964e80ff26d93a71e7da`

## Before-change finding

- `isConfirmedVisibleNotificationReply()` in `src/platform/moltbook-notification-sync.js` accepts bare thread-comments readback source names as well as source names suffixed with `+rendered-public-post-page`.
- `src/platform/moltbook-community-action-client.js` appends that suffix only when its separate rendered public post-page check finds the exact remote comment ID.
- Therefore the acknowledgement guard currently permits a thread-list-only result to pass without the rendered-page match. The selector and acknowledgement both reuse this predicate.
- The acknowledgement step does not perform another public read, which is desirable for bounded reads; it must instead require the already persisted rendered-page evidence from the original readback.
- The green challenge Verified badge is separate metadata and is not required. Exact rendered public visibility is the publication criterion.
- Planned narrow correction: accept only the four exact source names ending in `+rendered-public-post-page`; keep exact ID, authoritative thread listing, parent/post/job identity and timestamp checks; retain held behaviour for missing/ambiguous evidence. Update positive fixtures to carry rendered-page proof and add/retain a negative API-only case.

## Safety boundary

No public submission or retry changes. No live Cloudflare/D1 access, migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action. This is an offline source/test correction only.