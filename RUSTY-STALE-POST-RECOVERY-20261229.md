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


## 2026-12-29T02:35:26.341Z — current-release follow-up audit: stale recovery and expired reply work

### Current source and live production baseline

- Follow-up branch `fix/stale-recovery-notification-20261229-r3` is based directly on current release-branch head `db65c15728234363601bd357c5492c03abe130cf`, which includes the separately merged PR #1568 continuous guarded-release correction. No older candidate branch is being merged.
- PR #1568 is source-only at this point; independent Cloudflare read-back still confirms Worker v486 `78890946-bde9-4ce0-9c19-e8178c7ad3bc` at 100% traffic, deployment `ae76da50-e082-4781-a5b7-69e089213583` created at `01:49:12.482Z`. No newer Worker version or production deployment exists.
- The release branch now permits guarded repair-forward releases before a new post-deployment Cron sample, while retaining the full 48-hour natural Cron baseline (96/96), strict p95 and maximum below 11 ms, exact-candidate offline CPU profile, Cloudflare Free reserve, D1 no-write/migration checks, exact-head/artifact/binding/hash/100%-traffic/Cron verification, 90-second idle guard and manual-only emergency rollback.

### Exact natural heartbeat evidence

- 01:45 UTC: `rusty-online-20261229014500000`, Profile B, ran on v486. Cron CPU 4 ms. Workflow completed with holds; public action returned `safe-work-pending` / `stale-run-recovery-incomplete`, lease still owned by 01:15, two actions held, zero reconciled and zero public writes.
- 02:15 UTC: `rusty-online-20261229021500000`, Profile A, ran on v486. Observability request `1bc2337d9c23dba31bc9fd2900281980`; Cron CPU 4 ms, wall time 852 ms. Workflow completed (30 steps) between `02:15:48.502Z` and `02:16:04.921Z`. Stale recovery again returned `released=false`, 0 reconciled / 2 held, zero public writes; the old 01:15 lease remained the owner. Readback-recovery used 4 of 8 requests, so this was not request-budget exhaustion.
- The 02:15 reply selector returned `empty`, selected count 0, while the pre-expiry page summary still counted 4 reply-work items. No eligible reply was selected.
- The exact 01:45 steps show `b:openai-news` completed and `b:sec-press-releases` was deferred by the existing optional research allowance. No research or request budget is increased.

### Follow-up code changes now on this branch

- `src/persistence/d1-heartbeat-repository.js`: terminal uncertain action candidates are restricted to jobs updated at or after the expired run's start time. Community owner IDs include pending reservations or non-terminal owners only. Current-run terminal actions remain eligible for the existing bounded GET-only recovery; pending/unknown usage reservations, pending community reservations, orphaned reservations and genuinely running jobs remain hard blockers.
- `src/persistence/d1-heartbeat-runtime.js`: clarified that a missing green badge alone is not a publication failure. Exact public listing evidence is still required; API-only profile records or a generic visible flag without an exact public listing remain uncertain. No action is resubmitted.
- `src/worker/notification-workflow-coordinator.js`: carries the selector's expired count and bounded safe warning codes through the durable Workflow result and replay.
- `src/worker/research-workflow-instance.js`: an authoritative empty reply selection no longer turns the pre-expiry page count into durable reply backlog or a heartbeat hold. Older summaries with no selector status retain their conservative fallback.
- `src/application/heartbeat-reporting.js`: exposes selector status, expired reply count, eligible candidates and bounded warning codes in the reusable heartbeat evidence.
- Regression coverage was added/updated in the persistence runtime, notification Workflow coordinator, research Workflow instance and heartbeat reporting test suites. It verifies historical held uncertainty cannot starve the current run, current-run terminal actions remain recoverable, empty reply selection is replay-safe, and expiry metrics appear in reports.

### Diagnostic and safety record

- Cloudflare Workers Observability and the exact Workflow instances remain the heartbeat source of truth. Three read-only D1 diagnostic calls were used only to inspect recovery owner/reservation state after the Observability evidence identified the stale lease. No D1 write, migration or KV change occurred; no further D1 diagnostic reads are planned.
- No manual or synthetic heartbeat, Workflow start/pause/restart, Cron change, public Moltbook write, challenge replay, secret/model/permission/resource-limit change or public test action occurred.
- £0 / Cloudflare Free, Gemma 4 26B, Cron `15,45 * * * *`, strict measured Cron CPU below 11 ms, configured Worker CPU override 10 ms, shared 50/day comment/reply cap, max 3 public actions per heartbeat, Profile B's 7 protected discovery requests, 3 thread reads and 1 optional research request remain unchanged.
- This branch has not been tested, merged or deployed yet. Exact-head Source CI, fast feedback, first-pass writing and offline CPU profile must pass before merge and the normal guarded production release.


## 2026-12-29T02:38:10Z — exact-head CI failure diagnosis and correction

- The first full Source CI run on candidate `f40057bb11ef4016f5854b5d2dd0da7a9dc60bb7` completed 2,563 of 2,568 tests successfully; five persistence recovery regressions failed. First-pass writing passed; fast feedback and offline CPU profiling were still running.
- Root causes were isolated from the exact failing assertions:
  1. The new historical-terminal community-owner filter was too broad. The repository query already fences community reservations to the expired run or genuinely open owners. Filtering all terminal owner states again wrongly excluded terminal actions created/updated during the expired run, skipping required GET-only reconciliation. Restored all owners returned by that already-bounded query; historical terminal uncertainty remains excluded by the query's time fence.
  2. One new test attempted recovery one second after acquiring a 60-second lease. It was testing an active lease, not an expired lease. Advanced the fake clock beyond expiry before asserting stale recovery.
- Changes are confined to repository recovery selection and its regression test. No production resources or public activity were touched.
- Continuous guarded deployment remains intentional: missing post-deployment natural CPU evidence is PENDING and does not block a second otherwise-safe release; historical 96/96 baseline and exact candidate offline profile remain required, and any available measured current-version evidence must remain strictly below 11 ms.
- Exact-head checks must rerun from the new commit. No failed or in-progress result is treated as passing; no merge or deployment has occurred.


## 2026-12-29T02:39:57.247Z — exact-head test-fixture correction

- First exact-head Source CI run `52434362352` exposed one regression-fixture issue: the historical-only test did not advance its fake clock beyond the lease expiry, so recovery correctly returned `stale-run-not-ready-for-inspection`.
- The same run showed five legacy community-action tests created their action records before acquiring the lease. Under the new `updated_at >= runStartedAt` fence, those fixtures correctly represented prior-run work, not work owned by the expired run.
- Corrected only the fixtures: acquire the lease before creating each current-run action and restore the 120-second fake-clock advance in the historical-only test. No production runtime behavior was relaxed. Commit: `9fd305d6a874b2393fff90e9d9309cfa636445ef`.
- The exact new head's Source CI, fast feedback, first-pass writing and offline CPU-profile checks were queued at `02:39:31Z`. They must all pass on the final head before merge. No merge or deployment has occurred.
