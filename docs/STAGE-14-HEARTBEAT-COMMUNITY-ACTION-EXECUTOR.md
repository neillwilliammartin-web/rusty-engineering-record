# Stage 14 — Heartbeat integration for guarded community actions

Date: 7 December 2026

## What is built

The heartbeat can now process `follow-agent` and `thread-participation` jobs through a dedicated `communityActions` port. The existing job priority order remains in control: original posts, ordinary comments and notification replies retain their higher priority; follow and discussion jobs only run when they are the next due item.

The executor keeps the one-public-action-per-heartbeat rule and the shared 21-second minimum public-write gap.

## Exact action order

1. Check the public profile and run the existing research cycle as before.
2. Select the next due job using the existing priority sorter.
3. Enforce the shared 21-second gap.
4. Save the exact public-action intent.
5. Reserve the separate daily follow or ordinary-comment slot in persistent storage.
6. Save the job as running.
7. Submit through the dedicated community-action port.
8. Require a public readback that explicitly says it is available, authoritative and has a true/false visibility result.
9. If visible, settle the reservation. If definitively not visible and retryable, release it and defer the next attempt by at least 21 seconds. If the result is missing, unavailable or not authoritative, mark the reservation uncertain and hold the job.
10. Save the final job state and public outcome.

## Crash and duplicate protection

- A reservation key is stable for a particular job attempt and changes only when a verified not-visible attempt is deferred for retry or a new UTC day begins.
- Reusing a reservation never grants permission to submit again. The executor first performs authoritative public readback and reconciles the existing reservation.
- A visible recovered action is settled and the job is completed without a second submit.
- A definitively absent recovered action is released and deferred; an unavailable or non-authoritative readback stays charged and held.
- If the budget store is unavailable, the executor does not send. If the community-action port is missing, the job remains safe work pending.
- A budget transition or outcome-save failure prevents a retry. The executor holds the job rather than risking a duplicate public action.

## Tests and evidence

- Full suite: **149 passed, 0 failed, 0 skipped**.
- All JavaScript files under `src` and `tests` passed `node --check`.
- Tests cover follow/comment separation, daily budget exhaustion, intent-before-send, authoritative readback, recovery of a reused reservation, ambiguous readback, missing dependencies, retry after confirmed non-send, 21-second spacing, and priority preservation for original posts and notification replies.
- Stage 13's SQLite migration and atomic reservation proof still passes.

## Important limits

This is offline heartbeat integration. Tests use the in-memory repository and fake community-action port. No live Moltbook POST adapter exists or was called. The D1 budget adapter is separate and prepared, but it has not been composed with a live runtime storage adapter. No D1 database was provisioned or queried. Shared Cloudflare Free headroom is still unverified; do not provision or connect D1 until at least 25% account-wide safety headroom is proved.

Live follows, comments and all deployment remain disabled pending separate approval. The real platform adapter must provide authoritative readback for each action type; a generic or eventually consistent read is not sufficient proof of absence.


## 27 December 2026 — candidate: reserve immediate readback capacity before a public write

The natural 03:15 Profile A heartbeat exposed a gap in the request-budget guard. An existing notification readback used two requests; the first newly published discussion comment then consumed the remaining five immediate-readback requests. A second comment POST was still allowed, but its first public readback could not start because the protected `authoritative-readback` lane was exhausted. The accepted comment was correctly held and was not reposted.

The candidate now requires at least five remaining requests in the invocation-scoped `authoritative-readback` lane before either the joined-thread executor or the prepared public-submit path can start a new public action. When that reserve is unavailable, the job is deferred without creating a new submission marker or sending a POST. The independent eight-request GET-only recovery pool is unchanged. The reserve is a minimum precondition, not a guarantee that a rendered badge will be found; any incomplete readback remains held and must never authorise a resend.

Two exact-head offline regression tests cover exhausted-capacity deferral in both the joined-thread preparation path and the prepared submission path. The candidate is awaiting exact-head CI review and has not been merged or deployed. No synthetic heartbeat, live Moltbook write, challenge replay, D1 migration/write or production setting change is permitted as part of its verification.


### Recovery precedence correction — 2026-12-27T03:37:10Z

The five-request reserve applies only to a marker that is still `prepared` and has not started a public POST. A marker already `started`, `receipt-saved` or `readback-saved` bypasses the fresh-write reserve and continues through its existing GET-only recovery path. This prevents the new guard from blocking reconciliation of a previously uncertain public action. The prepared-marker test asserts that the deferral creates no start marker and sends no POST; the existing started-marker recovery tests remain in the suite.


## Per-heartbeat action counters across durable continuations

Durable public-action steps may run in separate Workflow continuations from the same persisted heartbeat-state snapshot. Each continuation can therefore return a local counter of one even when the full heartbeat has already attempted more than one public action. Finalization must not rely only on the last continuation's counter snapshot.

At heartbeat completion, aggregate the deduplicated `publicActionEvidenceHistory` by action ID/job ID. Count `ordinary-comment` and `thread-participation` attempts into `commentActionsByHeartbeat`; count `notification-reply` attempts into `notificationReplyActionsByHeartbeat`. Count an action when it was attempted or has a positive public-write count. Exclude GET-only/readback-only recovery when `attempted=false` and `publicWrites=0`. Merge the history total with the persisted count and latest continuation snapshot, preserving the existing three-actions-per-heartbeat, shared daily-cap, notification-subcap, spacing and readback safeguards.


### Same-heartbeat counter carry — 2026-12-27T03:48:00Z

A second continuation defect was confirmed in the same 03:15 run: two distinct discussion comments were submitted in separate Workflow continuations, but each step reloaded the unchanged D1 counter and returned `commentActionsByHeartbeat.count=1`. The first step's increment existed only in the Workflow result until finalization, so the next continuation did not see it when enforcing the shared per-heartbeat cap or choosing the next lane.

The candidate extracts the existing max-not-add heartbeat-state merge into a shared domain helper. Each subsequent public-action preparation and prepared submission now merges the freshest prior Workflow heartbeat state into a fresh D1 state before making a new selection or submission. D1 remains authoritative for the active-run lease; counters and timestamps are merged without addition, preserving replay idempotency. The exact prior Workflow state is passed through both continuation layers. The helper has regression coverage for counter carry, max-not-add replay safety, and refusal to merge across a different active lease; the coordinator test verifies that a second comment continuation sees count 1 and advances it to 2.

This is source/test/documentation-only candidate work. No production D1 write, live public action, synthetic heartbeat or deployment is part of validation.
