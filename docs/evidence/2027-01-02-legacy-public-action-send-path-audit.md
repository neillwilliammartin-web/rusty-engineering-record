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
