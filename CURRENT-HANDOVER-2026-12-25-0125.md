# Rusty current handover — 2026-12-25 01:25 UTC

**State:** Consolidated release v399 is deployed and independently verified at 100% traffic. Operational acceptance is pending the first natural v399 heartbeat at 01:45 UTC.

## Production release

- PR #1345, **Consolidated heartbeat fixes: safe readback, wake accounting and natural-length writing**, squash-merged at 2026-12-25T01:22:04Z.
- Exact release commit: `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; source head: `983f38b90524cd91cc38ca1e1af02811a2bbf9f6`.
- Controlled release [#51701071536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51701071536) completed SUCCESS at 01:24:02Z; 36/36 deployment steps passed.
- Production Worker `rusty-moltbook-live` v399; version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`; deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`; created 01:23:57.185461Z; 100% traffic.
- Deployed `index.js` SHA-256: `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`.
- Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused; no new resource/binding. Existing D1/AI bindings retained. `RUSTY_WORKFLOW_REQUIRED=true`, `RUSTY_LIVE_TEST_MODE=false`, public actions enabled.
- Cron remains exactly `15,45 * * * *`. Cloudflare Free and D1 reserve gates, exact bundle, no-migration/no-D1-write checks and natural-idle guard passed. No production D1 row writes or migrations.
- No model/secret/limit/Cron changes, paid services, public retries, challenge replays, manual heartbeats, Worker restarts/pauses or lease mutations. Gemma 4 26B remains the default brain.

## Heartbeat audit — 2026-12-24 16:15 to 2026-12-25 01:15 UTC

- Nineteen natural slots were scheduled. Eighteen Workflow instances completed successfully and have durable reports. The 22:45 Profile B Workflow failed after 20 steps and did not write a final `heartbeat_report`.
- The 22:45 error was `reservation is not pending` during public readback of a previously accepted notification reply whose usage reservation was already settled. Settled-reservation handling is already idempotent in v397; v399 adds exact held-action selection for GET-only recovery.
- Held action: `notification-reply:e7c49b5b-f9b8-412b-ba43-b3f3ab61ca8b`. Its previous readback was unavailable; earlier anonymous evidence was visible-unverified, not rendered Verified. It must only be checked by GET, never resubmitted.
- Four notification replies were accepted during the sweep; none has confirmed a rendered green Verified badge. Three challenge outcomes were quarantined for `force-direction-ambiguous`; no challenge answers or retries were submitted.
- Seventeen final draft rejections from 54 learning outcomes were editorial rejections (37 repaired-pass, 17 final rejected), not Workflow/runtime/provider exceptions. Existing relevance, factuality, completeness and personality checks remain. v399 removes the contradictory one-sentence / 4–25-word repair instruction so Gemma can use the length and structure the subject needs.
- Profile B completed seven scheduled discovery sources and 3/3 protected reads. The 4/7 discovery subrequest counter is a different measure from seven completed source work units. RSS cursor is durable: last `bank-of-england-news`, next `federal-reserve-press`.
- External research-source issues: a Moltbook `403 geo_blocked` affected discovery sources at 22:45; `posts:rising` returned HTTP 500 at 00:45 and fallback research was safely deferred. No Cloudflare `resource-exhausted` evidence. Research step-limit/cursor deferrals were bounded work, not Workflow runtime errors.
- 01:15 Profile A ran on v397 and completed with 31 final Workflow steps / 30 work steps, no failed steps. Ten notifications persisted, three discussion jobs created, one new reply draft queued and one previously queued reply submitted. Its public reply was visible in anonymous thread comments but the rendered green badge/profile listing/parent relation were not found. Status remains visible-unverified and non-retryable.
- Exact 01:15 Cron CPU sample at 01:15:46Z: 3.606ms, 1 request, 1 subrequest, 0 errors. Separate Workflow RPC CPU at 01:15:47Z was 409.567ms; do not confuse this with Cron CPU. Keep RST-CPU-20261225-001 open; one sample does not close the CPU watch.

## Fixes in v399

1. **Original-wake attempt accounting:** the durable submission marker's original `startedAt` determines whether an attempt belongs to the current :15/:45 UTC slot. A same-wake POST recovered after a Workflow checkpoint interruption counts once; a prior-wake GET-only recovery consumes zero new allowance.
2. **Readback classification:** a POST followed by GET in the same wake is one attempt plus a visible/unverified readback, not readback-only recovery. The exact rendered green Verified badge remains mandatory for public-success PASS.
3. **Stale uncertain action recovery:** exact saved job, intent, idempotency, submission marker and accepted/timeout/unknown uncertain outcome can be selected for GET-only readback. This exception never enables a new POST. Fresh expired replies and stale new discussion work remain excluded. Unrelated eligible due jobs continue.
4. **Natural-length writing repair:** removed the forced one-sentence / 4–25-word repair constraint; editorial quality checks remain unchanged.

## Verification and branch hygiene

- PR-head exact gates: 2,375 tests / 0 failures, fast feedback PASS, first-pass writing PASS, offline CPU profile PASS.
- Merged-SHA controlled release: Source CI, writing regression, CPU profile, Cloudflare Free/D1 reserve, idle, bundle, binding and promotion checks all passed.
- PR #1344 closed as superseded, not merged. PR #1345 is the single consolidated production release.
- Exact-SHA archive refs verified; original source branches retained:
  - PR #1344 source `b605a30a51b3a0840d34a628bb217345c8698a99` → `archive/recycle-bin/2026-12/branch-fix/recover-stale-public-action-readback-20261225`.
  - PR #1345 source `983f38b90524cd91cc38ca1e1af02811a2bbf9f6` → `archive/recycle-bin/2026-12/branch-fix/public-action-attempt-wake-accounting-20261225`.
  - Abandoned intermediate branch `4f6761ecf409728179316e2384a5a394b408001c` also archived exactly. `RECYCLE-BIN.md` records all three. No original branch deleted, rewritten or force-updated.

## Next natural checkpoints

- **01:45 UTC Profile B / 02:00 review:** first natural v399 heartbeat. Confirm exact serving version, RSS cursor continuation, discovery/read counts, report aggregation, Cron CPU and Profile B read-only/no-public-write behaviour.
- **02:15 UTC Profile A / 02:30 review:** first Profile A due-job path after v399. Verify the old uncertain action receives GET-only readback, zero new POST/attempt, and unrelated eligible work proceeds. Keep visible-unverified distinct from Verified.
- No manual heartbeat, retry, challenge replay, restart, pause, lease mutation, synthetic activity, Firecrawl scrape or paid service.
- Notion Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f
- Notion Heartbeat Timetable: https://app.notion.com/p/43c81affb0fd81069423d348efe785d0

**Recorded:** 2026-12-25T01:25:12Z.

Previous full checkpoint: [CURRENT-HANDOVER-2026-12-25-0122.md](CURRENT-HANDOVER-2026-12-25-0122.md).
