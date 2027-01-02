# Community-action public-send bypass review — 1 January 2027

**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`  
**Review scope:** every public-action transport route reachable from the current scheduled/Workflow path, with emphasis on legacy send bypasses around the D1 `action_submission` fence.  
**Disposition:** source audit only; no production fence, migration, resource access or cutover approval.

## Confirmed shared sender path

The generic `post`, `ordinary-comment` and `notification-reply` route uses `submitPublicActionWorkUnit()` in `src/application/heartbeat-engine.js`. It persists a prepared `action_submission` marker, atomically calls `beginPublicActionSubmission()`, and invokes `platform.submit()` only when the marker returns exactly `started`. Existing started/receipt/readback states do not authorise another POST.

The durable public-action Workflow calls the heartbeat runner with `deferPublicSubmissionToCoordinator: true`; the generic job path returns a prepared action for the coordinator to submit and read back.

## Confirmed active bypass: follow-agent and thread-participation

The community-action branch is reached earlier in `runHeartbeat()`:

- `src/application/heartbeat-engine.js` selects `follow-agent` and `thread-participation` at the community-action branch and calls `executeCommunityActionJob()` before the generic `deferPublicSubmissionToCoordinator` check.
- The branch does not honour the defer flag. It returns after the community executor has performed its own transport/readback.
- The production Workflow path calls this same heartbeat runner from `runPublicActionPreparationStep()` with `deferPublicSubmissionToCoordinator: true`. The coordinator explicitly documents that joined-thread comments complete their own POST/readback inside that step. Therefore this is not merely an unreachable legacy fallback.
- `executeCommunityActionJob()` saves the intent, creates/reuses a community reservation, persists the job as running, then calls `communityActions.submit(intent)`. It subsequently performs community readback, saves the outcome and settles/releases/quarantines the community reservation. It does **not** call `savePublicActionPreparation()`, `beginPublicActionSubmission()`, `savePublicActionSubmissionReceipt()` or `completePublicActionSubmissionReadback()`.
- `MoltbookCommunityActionClient.submit()` is a real POST adapter for `follow-agent` and `thread-participation`. The thread route posts a comment; the follow route posts a follow.

The production config currently sets `RUSTY_WORKFLOW_REQUIRED: "true"`, so the durable Workflow route is the normal configured entrypoint. The old scheduled fallback remains in source and must still be covered if configuration changes or old Worker versions remain deployed.

## Why the current D1 fixture fence does not cover this route

The local fixture triggers in `tests/fixtures/d1/public-action-authority-fence.sql` guard `action_submission` records in `rusty_runtime_records`. They do not guard the separate `rusty_community_action_reservations` table used by `createD1CommunityActionBudgetRepository()`.

The community reservation repository inserts a new `pending` row before the direct POST. A reused pending reservation takes a readback-only reconciliation path; a released reservation requires a new attempt key. However, the pending reservation does not distinguish “reserved but not yet sent” from “POST may already have happened”. It is therefore not an adequate atomic send-start marker for cutover or crash recovery.

Blocking only new community-reservation inserts would still leave a race: a Worker could create a pending reservation before fence activation and continue to POST afterwards. A separate atomic pending→started claim, tied to the exact job/intent/reservation and fenced in the same D1 transaction, is required. Already-started community actions then need the same receipt/readback drain treatment as the generic sender.

## Dormant direct vote adapter

`MoltbookCommunityActionClient.vote()` also calls the direct POST adapter. `runAutonomousResearchCycle()` calls `sources.vote()` only when `settings.votingEnabled === true` and an authoritative vote-status reader is available. The current production runtime builds default research settings without enabling `votingEnabled`, so this path is disabled by default. It nevertheless remains an unfenced transport capability: keep it unavailable in production until it uses the same atomic public-action start/receipt/readback protocol, or explicitly hard-disable the port.

## Required engineering correction

1. Route follow-agent and thread-participation through the same durable public-action submission lifecycle, or implement an equivalent shared lifecycle in the same `action_submission` authority table.
2. Bind the marker to the exact community reservation key as well as the job, intent, action kind, profile, heartbeat and UTC day. Validate the reservation owner/state before preparation and recheck its pending state in the atomic start SQL.
3. Do not call `communityActions.submit()` unless the atomic start result is exactly `started`. Already-started and receipt/readback states must be GET-only.
4. Persist a bounded transport receipt and final authoritative readback in the same submission marker lifecycle; keep community-budget settlement idempotent and tied to the same reservation.
5. Extend fixture fence tests to cover the community-action path, including a reservation created before fence activation but not yet started. The start must be rejected after activation; an already-started action may only finish receipt/readback.
6. Keep the vote adapter disabled until it is governed by the same fence/marker.
7. Re-audit the complete deployed Worker/Workflow entrypoint and retry inventory after the change. Preserve all pre-fence pending/uncertain community actions for GET-only reconciliation; never replay a POST to resolve ambiguity.

This is a correction to Job 9 (D1 fence and legacy-send drain), not a separate deployment job. The previous 90% offline estimate was too high because the community-action sender had not been included in the audit. Re-rate Job 9 to **70% offline / 0% production** until the bypass is covered and exact-head tests pass.

## Safety boundary

No production D1/KV/DO/AI/Workflow reads or writes, migration, fence activation, Worker deployment, heartbeat, public Moltbook action or paid resource was used. No Barry Onions resource was touched. PR #1675 remains draft and unmerged.
