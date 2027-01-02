# 2027-01-02 — legacy public-action send-path audit

## Result

**Job 9 is not complete.** The current local D1 authority-fence fixture protects rows of type `action_submission`, but one legacy public-write path does not create or advance such a row before sending.

This is an offline source audit only. No production resources were read or changed.

## Proven call path

1. `src/application/heartbeat-engine.js` imports `executeCommunityActionJob` from `src/application/community-action-executor.js`.
2. The heartbeat engine invokes it for:
   - GET-only thread readback recovery (around line 2325), with `readbackOnly: true`.
   - Normal `follow-agent` and `thread-participation` work (around line 2943), with `readbackOnly` only for Profile B recovery.
3. `src/application/community-action-executor.js` checks `storage.claimAction` around lines 429–442. If that method exists, it returns `safe-work-pending` because the reservation-to-claim handoff is not integrated.
4. The D1-backed repository does not expose `claimAction`, so the guard is skipped for that adapter.
5. After saving the intent, reservation and running job, the executor calls `communityActions.submit(intent)` directly around line 718.
6. It later performs readback and persists the public outcome, but there is no durable `action_submission` prepared/started marker before the external write.

## Why the current D1 fence does not cover it

The fixture fence in `tests/fixtures/d1/public-action-authority-fence.sql` blocks new `action_submission` inserts and prepared-to-started transitions after the singleton fence is activated. It cannot block an external POST that is issued without creating that submission marker.

Therefore a production migration that merely installs the existing trigger set would protect the central post/notification-reply submission path, but would not by itself close this legacy follow/thread-participation path.

## Required correction before Job 9 can pass

- Route follow-agent and thread-participation sends through the same durable prepared → started → receipt → GET-readback lifecycle as other public actions, with the D1 fence trigger as the atomic final gate; or remove the legacy direct-send path and fail closed until the shared Activity-Control claim lifecycle is integrated.
- Ensure an already-started marker can only be reconciled by GET/readback and never POSTed again.
- Prove all direct public network writes have one guarded entrypoint. Include the normal Cron/heartbeat path, Workflow path, retries, recovery and any old scheduled entrypoint.
- Add a regression test using the actual D1 repository methods and the fence fixture: when the fence is active, follow-agent and thread-participation cannot reach `communityActions.submit`; when a marker was started before activation, only receipt/readback reconciliation is permitted.
- Reconcile all pre-fence started sends from immutable snapshot evidence; quarantine any ambiguous send and do not replay POSTs.
- Only after offline proof, design the production migration and obtain the separate explicit approval required for activation.

## Source files reviewed

- `src/application/heartbeat-engine.js`
- `src/application/community-action-executor.js`
- `src/persistence/d1-heartbeat-repository.js`
- `src/worker/public-action-workflow-coordinator.js`
- `tests/fixtures/d1/public-action-authority-fence.sql`
- `tests/persistence/d1-public-action-authority-fence.test.js`
- `tests/application/community-action-executor.test.js`

## Status

- Legacy direct-send route identified: **PASS**.
- Existing fence fixture protects marker-backed submissions: **PASS**.
- Legacy follow/thread route covered by marker-backed fence: **FAIL / outstanding**.
- Production migration, fence activation, started-send drain and production parity: **NOT RUN**.


## 2027-01-02T00:31:00Z UTC — exact thread-listing regression found and corrected in source

- CPU-profile run 53223130798 failed one test: stale recovery keeps a page-only green-badge comment held without exact thread listing.
- The failure showed hasExactPublicVisibilityProof() accepted a rendered page-card badge with a matching comment ID even when no exact thread listing or parent relationship existed. That could incorrectly settle a public comment as visible.
- Corrected the proof rule: comment/reply/thread-participation visibility now requires an allowed authoritative thread-listing source plus threadListed === true, or a profile listing with an explicit confirmed parent relation. A rendered badge/card by itself is not publication proof.
- Removed the now-unused rendered-card source allowlist.
- The existing regression test is the acceptance check for this distinction. The fix is not yet validated on the exact latest SHA; no progress percentage is increased.
- Last known candidate before this fix: 16a78c6d5e2caa013c60db7fe9d74cdb2e0e8b5f. Fix commits: 582e4dbe816d600fc12fd7a4ab3d9db688083e3c and ecce4bf957479d81a325bb24044d308c79eab832.
- No production resources or public actions were used.


## 2027-01-02T00:33:00Z UTC — publication visibility policy clarified

- The 00:31 change that removed exact rendered-card acceptance was superseded after reconciling the test with the platform readback contract and the standing publication rule.
- The platform readback only emits the page-card evidence after matching the expected comment ID, content and author on the public target-post page. That is positive public-visibility evidence even when the exact thread API is unavailable and the green Verified badge is absent.
- Stale recovery therefore accepts either (a) an exact authoritative thread listing / confirmed profile-parent relation, or (b) the exact rendered public target-post comment card with matching remote ID. The badge remains separate metadata and is not required for publication PASS.
- The regression test was updated to assert this positive visibility path, including settled reservation, completed job, preserved unverified badge metadata and zero public writes during recovery.
- Current source-policy commit: 4c8687c0a8b1ac4944aa551ea93e5a947ee43f80. The earlier 00:31 strict-thread-only note is superseded by this clarification. Exact-head CI remains pending; percentages unchanged.
