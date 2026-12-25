# Rusty current handover — 2026-12-25 01:00:40 UTC

**State:** PR #1343 is merged and its exact release is live. Operational acceptance is still PENDING the next natural heartbeat. No runtime PR is open.

## Production release

- PR #1343 merged at 00:45:21Z; tested head `9b84c5b76978ff7de873b0e8024c30be13fcaf07`; exact merge/release SHA `38fa5d29a3351f3fb440b135c866fff47996a054`.
- Controlled release run #51696312009 completed SUCCESS at 00:47:35Z; 36/36 release steps succeeded. Exact-SHA Source CI/test-and-dry-run, first-pass writing regression, fast feedback, offline CPU profile (33 profiles), and stale-promotion guard passed.
- Production Worker `rusty-moltbook-live` v397, version `f072fa4c-f3d8-4409-8152-4e6d7c483c77`, deployment `d3f4302b-e445-47e3-903a-eb5655c76326`, 100% traffic; deployed `index.js` SHA-256 `68cd89395415efde691707b68fe0469f75f3c96299307a4a4d325eff9b4d2e05`.
- Cron remains `15,45 * * * *`; existing Workflow resource and binding unchanged. Release gates confirmed Cloudflare Free and D1 reserves, no D1 migration, no production D1 row writes, unchanged schedule, and exact bundle. Gemma 4 26B, all caps, secrets, and public-action safety logic unchanged.
- PR #1343 fixes a per-wake reporting omission: a nested readback-only recovery event for an earlier accepted reply was omitted from the saved wake summary entirely (0 attempts / 0 visible), while global historical totals showed the earlier submission and a separate readback list showed visible-unverified. The new summary includes visible-unverified and readback-only counts without incrementing new attempts. It preserves the green Verified requirement and does not change selector, retry, challenge, idempotency, or public-write behaviour.

## Natural heartbeats before v397

### 00:15 UTC — Profile A

- Workflow instance `rusty-online-20261225001500000` completed successfully at infrastructure level; no Workflow error. 31 final step entries; report-time 30 work steps before the final PostHog summary step. Logical result remains `completed-with-holds / FAIL`.
- Ten notifications were seen and persisted (9 replies, 1 follower); three notification replies remained pending; page cursor held; post queue had more pending.
- Older reply `notification-reply:72c6e30f-ba00-4803-8d08-b82e4f752c6e` was checked readback-only. Anonymous thread API showed it visible, but rendered page HTML did not confirm the comment or green Verified badge; profile listing and parent relation remained unconfirmed. State visible-unverified / uncertain / non-retryable. No resubmission.
- This heartbeat predates v397 and cannot validate PR #1343.

### 00:45 UTC — Profile B

- Workflow instance `rusty-online-20261225004500000`: `success=true`, no Workflow error, 29 final Workflow steps (28 work steps before final summary). Logical result `completed-with-holds / FAIL`.
- Five notifications seen and persisted (all replies); one comment work unit processed; one notification reply draft was rejected on its second and final allowed attempt (`writing-quality-rejected`, `editorial-plain-language-below-minimum`, failed category `technicalOverload`, total 9/10). It remains held; no third generation and no public write. Job `notification-reply:c71bd235-514b-4030-a226-f330fd7f5daf`; page cursor held; post queue `more-pending`.
- All seven scheduled Profile B discovery sources and discovery finalisation completed; protected fresh-thread reads 3/3 (11/11 protected research steps). The discovery-request counter 4/7 and optional research lane 1/1 are different measures from completed source work units.
- The next RSS feed was deferred because the protected subrequest lane was exhausted. D1 cursor `feed-scan-cursor:b` was read back active: last scanned `bank-of-england-news`, next `federal-reserve-press`, `feedBudgetExhausted=true`; feed request not sent. It is retained for natural Profile B resumption at 01:45. This is a safe bounded continuation, not a lost checkpoint or failed discovery source.
- Public writes 0. Social Pulse and cross-heartbeat identities/history NOT AVAILABLE. This heartbeat predates v397.

## CPU and performance investigation

- Exact first 100%-traffic Workflow-enabled production promotion is now established: Worker v360, deployment `a0f3daeb-c2a9-401b-b0eb-f0a0fb9faaba`, reached 100% at `2026-12-23T22:25:17.944206Z`; source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`. This is the activation boundary from Cloudflare deployment history and the release runbook.
- Prior Workflow-era Cron baseline (49 samples from 2026-12-24T00:00Z) remains above the internal targets: p95 10.622 ms, max 10.939 ms; 22/49 above 5 ms and 3/49 above 10 ms; zero failed Cron statuses. Keep targets unchanged (p95 <5 ms, max <10 ms).
- The release workflow deliberately leaves `RUSTY_WORKFLOW_ACTIVATED_AT` blank and the check baseline-only. Do not set the activation value yet: strict post-activation enforcement would currently fail against that baseline. `RST-CPU-20261225-001` remains OPEN to identify and reduce over-target natural Cron CPU before enabling the strict gate.
- Raw natural Cron telemetry for 00:45:47.717Z on v395 recorded CPU 4 ms, wall time 751 ms, outcome `ok`. The 00:15 sample was 3.932 ms. These are pre-v397; post-v397 CPU validation is pending 01:15.
- Offline CPU artifact #17813266583 contains 33 profiles. Largest offline application hotspots included `scoreMoltbookEditorialDraft`, `runAutonomousResearchCycle`, `runHeartbeat`, notification `sync`, and research `readState`. The artifact explicitly uses isolated tests without live credentials; it is not production CPU evidence and does not identify the cause of live Cron outliers. No code optimisation is justified from this artifact alone.
- Observability query-cost warning: the 00:45 filtered telemetry query read 257,756 rows / 131,967,807 bytes to return two events (one Cron CPU sample and one Workflow-start log). A separate prior broad query scanned 8,604,202 rows / 124,281,265 bytes and returned only two scheduled-start events without CPU. Avoid repeating broad event queries; use the established narrow Cron metric source when the next natural sample exists.

## Other investigation outcomes

- `RST-HB-20261225-005` CLOSED as expected projection behaviour: legacy D1 `heartbeat_state.lastRun` tracks lease-managed public-action completions, not every Workflow instance. `activeRun=null`, `recoveryAlarm=null`, no running Workflow instances. No D1 write or lease mutation.
- Recycle-bin archive verified exact SHA: source branch `fix/wake-readback-not-attempt-20261225` and archive ref both resolve to `9b84c5b76978ff7de873b0e8024c30be13fcaf07`; original branch retained. `RECYCLE-BIN.md` updated. No open PRs at the last check.
- No synthetic heartbeat, replay, manual trigger, restart/pause, challenge replay, blind public retry, D1 migration/write, paid service, plan upgrade, or model/cap change.

## Next natural acceptance

1. **01:15 UTC Profile A; review 01:30 UTC.** Confirm exact serving v397 identity; new per-wake readback-only classification (0 new attempts, 1 visible-unverified, 1 readback-only where the old item appears); Workflow/report consistency; due notification work; natural Cron CPU; rendered public Posts/Comments and green Verified badge for any new item.
2. **01:45 UTC Profile B; review 02:00 UTC.** Confirm the saved `federal-reserve-press` feed cursor resumes without repeating completed discovery sources or duplicating a feed request.
3. Keep unavailable Social Pulse, Cloudflare Free usage and Firecrawl balance explicitly NOT AVAILABLE. No manual heartbeat/replay/restart/lease mutation.

## Evidence timestamps

- PR merge: 00:45:21Z; controlled release success: 00:47:35Z.
- v397 deployment: 00:47:23.332798Z; Workflow 00:45 completion: 00:46:27.892Z.
- RSS cursor update: 00:46:27.690Z; D1 readback: 00:55:12Z.
- Legacy heartbeat-state readbacks: 00:52:01Z and 00:55:32Z.
- First Workflow-enabled production promotion: 2026-12-23T22:25:17.944206Z.
- This handover checkpoint: 2026-12-25T01:00:40Z.

