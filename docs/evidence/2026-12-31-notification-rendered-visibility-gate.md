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

## Failure found and correction

**Recorded:** 2026-12-31T01:29:54Z UTC (CI failure evidence)

- The first implementation narrowed the accepted readback source to the rendered-page suffix, but the full offline suite exposed a stale-recovery fixture that still supplied API-only evidence. That fixture correctly became ineligible for acknowledgement.
- The helper is now stricter: besides the rendered-page source suffix, it requires `renderedBadgeEvidence.source === 'public-post-page-html'`, `found === true`, and `commentId` exactly equal to the recovered remote reply ID. It deliberately does not require `verified === true`.
- The stale-recovery fixture now persists this exact rendered-page proof with `verified: false`, reflecting a visible comment whose green challenge badge is not confirmed.
- The change preserves GET-only recovery and zero repeat submissions. API-only evidence and a mismatched rendered comment ID remain held.

**Fix commits:** `a080f03660ce06c5b370542df3a87bb7f74ac280` (guard); `18478ba953b683694ffb8a18e0cf1a024b18bc36` (recovery fixture).

**Validation:** the first exact-head run `b430131e06db3c59f5c233aa9305523a8a8e688a` failed 1 of 2,811 tests. The failing case was `tests/persistence/d1-heartbeat-runtime.test.js:2960`, because the fixture had no rendered-page evidence. New exact-head checks are required for the corrected commit.

**Safety:** no production D1/Cloudflare access, deployment, Workflow dispatch, heartbeat replay, challenge replay or public Moltbook action.


## Follow-up fixture correction

**Recorded:** 2026-12-31T01:32:19.652Z UTC

- Exact-head Source CI on `53c05902a85182cf053209d8f24089cd5c4dcdd3` failed 2 of 2,811 tests, both in `tests/platform/moltbook-notification-sync.test.js`. The CPU profile's isolated test run failed on the same two cases; it did not identify a separate CPU issue.
- Both positive acknowledgement fixtures still lacked `renderedBadgeEvidence`, despite using the rendered-page source suffix. The production predicate correctly held them.
- Commit `d14b785b4f6bf313adba405f1a9b28c20920fa2f` adds exact `public-post-page-html` evidence and matching comment IDs to the two positive fixtures. One fixture has `verified: false` to preserve the rule that the green badge is not required. The test title now describes rendered evidence rather than requiring a green badge.
- No production source or public-action behaviour changed in this correction. No live Cloudflare/D1 calls, deployment, Workflow dispatch, heartbeat replay, challenge replay or Moltbook action occurred.
- Fresh exact-head CI and offline CPU profile results are required; this correction is not yet validated.
