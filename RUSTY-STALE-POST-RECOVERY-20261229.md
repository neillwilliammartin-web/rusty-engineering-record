# Rusty stale-run recovery investigation — 29 December 2026

## 2026-12-29T02:02:19Z — pre-change evidence and decision

### Exact natural heartbeat evidence

- Heartbeat: `rusty-online-20261229014500000`, Profile B, scheduled 01:45 UTC.
- It ran on the previous Worker version `8670d0b1-3bd1-4166-9dad-43def9dc920f`; it predates the guarded v486 deployment.
- Workflow completed at 01:46:48.781Z, but the report was `completed-with-holds`.
- Cron CPU was 4 ms.
- Public-action step returned `safe-work-pending`, reason `stale-run-recovery-incomplete`; recovery returned `released:false`, reason `stale-run-has-unresolved-work`, 0 positively reconciled actions and 2 held actions. Public writes: 0.
- The prior lease belonged to `rusty-online-20261229011500000`, started 01:16:02.400Z and expired 01:46:02.400Z.
- The durable step result does not expose the final inspection blocker counts (running jobs, unresolved actions, pending usage reservations, pending community reservations, or orphaned community reservations). This is a confirmed observability gap; the exact reason the lease remained locked cannot be distinguished from the step summary alone.

### Notification and research findings

- Notifications: 5 read and persisted; inbox page cursor committed.
- Notification post queue: 1 post processed, `more-pending`, 29 remaining. This is bounded queue continuation, not evidence of a failed Workflow.
- `replyWorkPendingCount=2`, but the selected post's comment step returned `no-eligible-comment`; both reply-selection steps returned `empty`. The count is sourced from the page's pending-notification count and is not proof that two eligible reply jobs were selected.
- Profile B used its 7 protected discovery requests, all 3 permitted discussion-thread reads, and its 1 optional research request. The `b:openai-news` RSS item was safely checkpointed as deferred. No budget increase or fourth thread read is appropriate.

### Code review finding

The stale recovery routine processes saved public-action intents in bounded batches and holds uncertain actions after GET-only readback. It also settles orphaned AI reservations only when the reservation owner ID begins with `ai-`. A stale post job that is still `running` but stopped before saving its public-action intent is not part of the action-intent recovery batch; an AI Neurons reservation owned by that post job ID can therefore remain pending and pin the lease. This is a narrow code-level gap worth closing with fail-closed checks.

The current recovery summary also omits the final inspection's blocker counts. The patch will expose only bounded counts and safe job-kind categories, not record IDs or content.

### Planned repair and safeguards

1. For stale `post` jobs only, inspect running jobs that have no saved public-action intent and no saved public outcome. Never infer absence from a failed lookup.
2. Settle only their existing `aiNeurons` reservations at the recorded estimate. Any other bucket, missing estimate, lookup failure, or state mismatch remains a hard blocker.
3. Mark confirmed pre-publication drafts held with a terminal, non-retryable reason. No draft regeneration and no public POST.
4. Add regression tests for the abandoned pre-publication post path and for fail-closed handling.
5. Add blocker counts to the durable Workflow step result so the next genuine natural heartbeat can prove whether recovery cleared.
6. Preserve all existing limits, first-pass rules, 50/day public comment cap, 3 thread reads per heartbeat, 7 protected Profile B discovery reads, 1 optional Profile B research request, CPU <11 ms acceptance, £0/Cloudflare Free, Gemma 4 26B, no D1 migration, no manual trigger, and no synthetic heartbeat.

### Release decision

This is an offline source/test candidate only. No production database read/write, public action, Worker/Workflow/Cron change, secret change, quota change, or deployment has been performed. Merge and deploy only after exact-head CI and the normal guarded release workflow pass every existing gate. The 01:45 evidence remains pre-v486 and must not be represented as proof of v486 behaviour.

## 2026-12-29T02:02Z — patch implementation

- Added a narrow recovery path for a stale `running` post job only when both the saved public-action intent and saved public outcome are confirmed absent. This is pre-publication work; no submission marker can be created before the intent under the existing runtime contract.
- The path settles only existing `aiNeurons` reservations at their recorded estimates, then marks the abandoned draft terminally held. Any non-AI reservation, missing estimate, missing repository method, failed lookup, saved intent or saved outcome leaves the job untouched and the lease blocked.
- The recovery result now reports the count of abandoned pre-publication post drafts and privacy-safe final blocker counts/kinds (no IDs, draft text or secrets).
- Added offline regressions for successful safe abandonment and for a non-AI reservation remaining a hard blocker. Updated Workflow summary assertions.
- This is still an offline candidate. Exact-head CI, release gates and the next genuine natural heartbeat remain required.

## 2026-12-29T02:05:10Z — exact-head CI failure and correction

- Exact candidate `0c42a38cb28095fc1ef6e7601178635f95327182` completed the full offline suite with 2,562 passing tests and 1 failing assertion.
- The sole failure was the fallback `stale-run-recovery-unavailable` response retaining its old summary shape while the test expected the new stable fields. The recovery implementation and new stale-post regressions did not fail.
- Corrected the fallback response to include `abandonedPrePublicationPostCount: 0` and `inspectionBlockers: null`, keeping the public result schema consistent. No production action or deployment occurred.
- Exact-head CI must be rerun after this change; no prior result is treated as passing.


## 2026-12-29T02:18:14.164Z — follow-up pre-change audit: historical stale-action starvation and expired-reply accounting

### Updated source and production baseline

- Current source base is the exact release-branch merge commit `0e68d7ca97ca67311d86aca2bccde17456a3c445`, which includes PR #1566 (the bounded abandoned-pre-publication-post recovery and blocker-count diagnostics). This follow-up is based on that merged source; it does not replace or undo PR #1566.
- PR #1566's exact merge-commit Source CI and first-pass writing checks passed. Its guarded release run `52430576563` stopped at the production CPU/reserve gate because **no natural Cron invocation had yet occurred since Workflow activation at 01:49:12.482Z**. This is a safe gate stop, not a deployment or a code-test failure.
- Independent Cloudflare read-back still shows Worker version `78890946-bde9-4ce0-9c19-e8178c7ad3bc` (v486) at 100% traffic, deployed at 01:49:12.482Z. No newer Worker was promoted.

### Corrections from the exact 01:45 Workflow instance

- The exact Workflow steps show `b:openai-news` **completed**. `b:sec-press-releases` was the feed deferred after Profile B's existing optional research request was consumed. The earlier statement that OpenAI News itself was deferred is incorrect; no request-budget increase is justified.
- The two reply notifications in the page were dated 18 November. The selector returned `empty` with zero selected candidates. The page's `replyWorkPendingCount=2` is a pre-expiry count, not proof of two eligible reply jobs.
- The page cursor was committed and advanced; `more-pending` with 29 remaining is the expected bounded continuation, not a stuck cursor.

### Additional root cause and code gap

- The current release-source D1 repository query still adds a broad set of up to 2,000 held/completed/failed jobs with uncertain outcomes to every stale-run owner set. It does not restrict those terminal jobs to records updated during the expired run. Old historical uncertainty can therefore consume the two-action recovery allowance ahead of work from the expired run.
- The community-reservation owner list also includes uncertain reservations owned by terminal held jobs. Those reservations remain conservatively accounted, but without a pending reservation they are already quarantined and must not keep a later lease pinned.
- Keep the Stage 62 recovery guarantee: terminal uncertain actions **updated during the expired run** and lacking saved readback evidence still receive the bounded GET-only recovery. Do not simply remove all terminal-action recovery. Exclude historical terminal uncertainty outside that run, and isolate terminal uncertain community owners only when no pending community reservation exists.
- `createWorkflowNotificationSyncSummary` and `workflowHeartbeatReportStatus` currently treat a pre-expiry page count as durable reply backlog/hold even when reply selection returned `empty`. The durable selection wrapper also discards the selector's existing `expiredNotificationCount` and safe `expiryWarnings`. That can make expired notifications appear outstanding and can block independent public work.

### Planned follow-up patch

1. Restrict terminal uncertain action owners to jobs updated at or after the expired run's start time; preserve current-run terminal recovery and the two-action cap.
2. Include community owners for pending reservations or non-terminal owners. Keep terminal uncertain reservations conservatively charged, but exclude their terminal owner from stale recovery if no pending reservation exists.
3. Keep pending/unknown usage reservations, pending community reservations, orphaned reservations and genuinely running jobs as hard lease blockers.
4. When notification selection returns `empty`, do not treat the page's pre-expiry pending count as durable reply backlog or a heartbeat hold. Preserve conservative fallback for older Workflow summaries with no selector status.
5. Propagate only expiry counts and bounded safe warning codes through the durable Workflow result and reusable heartbeat report. No notification content, IDs or draft text is added to the report.
6. Add regressions for historical held uncertain jobs, terminal uncertain community owners, pending reservation blockers, empty reply selection, durable replay and heartbeat report metrics.

### Diagnostic and release safeguards

- Cloudflare Workers Observability and the exact Workflow instance remain the heartbeat source of truth. This follow-up investigation used three read-only D1 diagnostic calls only to inspect the recovery owner/reservation state after the Observability evidence identified the stale lease. No D1 writes, migrations or KV changes occurred. Do not use production D1 for routine heartbeat reporting and do not repeat these diagnostic reads.
- No manual heartbeat, Workflow start/pause/restart, Cron change, public Moltbook write, challenge replay, secret/model/permission change, quota increase or production Worker action has occurred.
- Preserve Cloudflare Free / £0, Gemma 4 26B, shared 50/day comment/reply cap, maximum 3 public actions per heartbeat, Profile B's 7 protected discovery requests, 3 thread reads, 1 optional research request, and strict Cron CPU **below 11 ms**. No limit changes are part of this patch.
- Do not retry the guarded release before the genuine 02:15 UTC natural Cron has completed and the 90-second idle boundary is clear. No synthetic heartbeat or manual trigger is permitted.


## 2026-12-29T02:20:20.464Z — post-change audit: follow-up patch committed; exact-head checks pending

- Candidate branch: `fix/stale-recovery-starvation-20261229-r2`, based directly on current release-branch merge commit `0e68d7ca97ca67311d86aca2bccde17456a3c445` (PR #1566 retained).
- Recovery source change: `7da9717cdcfff2d88a1e1d2ba8ea7ec5e1504421`; regression test: `52cce05d46cc7ba3dd4c51295aedd503b0bf41eb`.
  - Terminal uncertain action owners are now bounded to jobs updated during the expired run.
  - Uncertain community reservations owned by terminal held/completed/failed jobs remain accounted but are not treated as in-flight owners unless a pending reservation also exists.
  - Running jobs, current-run queued/deferred intents, pending/unknown usage reservations, pending community reservations and orphaned reservations remain hard recovery blockers.
  - The Stage 62 current-run terminal-action recovery path remains intact; no public action is resubmitted.
- Durable notification selector change: `7531d463d3e754accaeec9e49df4225929d6c82c`; regression test: `b86e98f0a37a788bb0244c9f57773116c04e42ec`.
  - The selector's existing expired count and bounded warning codes now survive the durable Workflow step and replay.
- Workflow accounting change: `313a3f045dbe2b518d79c0c47c0e3d01980fdc95`; regression test: `1e9ef1a28748dec6c9cd5b611a0e99d200006690`.
  - An authoritative empty reply selection no longer turns the page's pre-expiry count into durable reply backlog or a heartbeat hold. Older summaries without selector status retain their conservative fallback.
- Heartbeat report change: `68df8886fdf7f988dd2684dd5f70cccb612de7f1`; regression test: `b61e9320d8d7d09f776b16c62123dfda63a4bcb2`.
  - Reports now show expired reply count, eligible candidate count, selector status and safe expiry warning codes; an empty selector is not labelled as reply processing held.
- No CPU threshold, Cron, Worker binding, request budget, AI model, secret, public action, challenge handling, comment cap, D1 migration, D1 write or KV write changed. The existing PR #1566 pre-publication recovery remains present.
- Exact-head Source CI and first-pass writing checks have **not yet completed** on this branch. No PR merge or production deployment has occurred. Production remains v486 at 100%.
- The earlier branch `fix/stale-run-recovery-starvation-20261229-r1` is superseded by this branch, which includes the latest merged PR #1566 source. It has no PR and is not a release candidate.


## 2026-12-29T02:21:19.519Z — 02:15 natural heartbeat confirms the blocker remains

- Exact heartbeat: `rusty-online-20261229021500000`, Profile A, scheduled Cron `15,45 * * * *`.
- Cloudflare Workers Observability request ID: `1bc2337d9c23dba31bc9fd2900281980`; Worker version `78890946-bde9-4ce0-9c19-e8178c7ad3bc` (v486).
- Cron invocation outcome `ok`; CPU **4 ms**; wall time 852 ms.
- Exact Workflow instance `rusty-research-workflow/rusty-online-20261229021500000`: completed, 30 steps, no Workflow error; start `02:15:48.502Z`, end `02:16:04.921Z`.
- Public-action step returned `safe-work-pending` / `stale-run-recovery-incomplete`; stale recovery `released=false`, `reconciledActionCount=0`, `heldActionCount=2`; `publicWrites=0`. The active lease still belongs to the 01:15 heartbeat and its 01:46 recovery alarm. The 02:15 run therefore confirms the recovery blockage is still live on v486.
- Readback-recovery lane at the public-action step: 4 used of 8, 4 remaining. This was **not** a request-budget exhaustion failure.
- Notification reply selector returned `empty`, `selectedCount=0`; the pre-expiry post-queue summary still reported 4 reply-work items. No eligible reply was selected. This confirms the need to separate raw page counts from eligible reply backlog.
- Profile A discovery used the four protected source reads; optional research and thread reads were unused. No public post/comment was published or attempted.
- This is the first genuine natural Cron invocation since Workflow activation at 01:49. The natural-invocation prerequisite for a guarded retry is now satisfied; do not trigger a release until the exact-head checks pass and the 90-second Cron idle boundary is clear.
- No manual or synthetic heartbeat, Worker/Workflow control action, D1 write, public write or secret/configuration change was performed.


## 2026-12-29T02:24:28.838Z — candidate consolidation audit

- The stale-run recovery and expired-reply changes developed on `fix/stale-recovery-starvation-20261229-r2` have been copied into the existing owner-approved release-lifecycle candidate branch `fix/continuous-safe-deployment-20261229-r1`.
- **PR #1567 is now the single candidate** combining the release-gate correction with the recovery and notification fixes. Its base remains the exact current release merge commit `0e68d7ca97ca67311d86aca2bccde17456a3c445`; PR #1566's pre-publication recovery changes remain included.
- The combined change set contains the release workflow/runbook/test/decision note plus the stale recovery repository fix, notification selector/workflow/report changes, regression tests and this incident record.
- The PR title retains the explicit `[Owner-approved release lifecycle]` marker required by the protected-workflow parity check. This records the user's standing authorization for safe Rusty fixes and release work; it does not waive any release gate.
- Exact combined-head Source CI, fast feedback, first-pass writing and offline CPU-profile checks must all pass before merge. The prior checks on the pre-consolidation PR head do not count as evidence for the combined head.
- The intermediate `fix/stale-recovery-starvation-20261229-r2` and earlier `fix/stale-run-recovery-starvation-20261229-r1` branches are superseded and are not release candidates. No production deployment has occurred.


## 2026-12-29T02:26:09.828Z — release workflow duplicate-block correction

- Review of the combined PR head found an accidental 734-line duplicate tail appended to `.github/workflows/deploy-live-release.yml`. It was not safe to merge in that state.
- Restored the workflow file byte-for-byte from the reviewed clean PR commit `5c0799e6b114b6f24b687cfc7e20873b29877fd8`. Correction commit: `da9d293a045c341256369865fb31623eb44aa7ba`.
- Read-back confirms the workflow is back to 1,073 lines, retains the intended full 48-hour / 96-slot Cron baseline and strict below-11-ms checks, retains the exact-candidate offline CPU profile and 90-second idle guards, and no longer passes the just-deployed activation timestamp. No other release workflow steps were removed.
- The malformed combined head was not merged or deployed. Exact-head checks must be rerun on the corrected branch before any merge.
