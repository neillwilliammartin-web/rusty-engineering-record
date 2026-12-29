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
