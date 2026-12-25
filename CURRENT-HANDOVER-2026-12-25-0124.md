# Rusty current handover — 2026-12-25 01:24:02 UTC

**State:** Consolidated recovery/accounting fix deployed as Worker v399 at 100%. First natural acceptance is due at 01:45 UTC (Profile B), review 02:00. No current production candidate is pending.

## Production release v399

- PR #1345 merged at 01:22:04Z as `9847a8593fc58a39bab1b0b5ca43e314b42c2222`.
- PR #1345 is the single consolidated candidate for the two follow-up defects: stale accepted-but-uncertain public action recovery through GET-only readback, and correct per-wake attempt accounting. It includes the D1 recovery selector and regression from PR #1344; PR #1344 was closed as superseded.
- Exact candidate head `983f38b90524cd91cc38ca1e1af02811a2bbf9f6`: Source CI/test-and-dry-run, fast feedback, first-pass writing regression and isolated CPU profile all PASS.
- Controlled release run `51701071536` SUCCESS at 01:24:02Z; stale-promotion guard, offline CPU profile, exact merged-SHA Source CI/writing, Cloudflare Free/D1 reserve, no-migration/no-D1-write, natural idle, exact bundle, binding, traffic and Cron checks all passed. 36 deployment steps succeeded.
- Production Worker `rusty-moltbook-live` v399, version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`, deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`, created `01:23:57.185461Z`, 100% traffic.
- Exact source `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; deployed `index.js` SHA-256 `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`.
- Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused. `RUSTY_WORKFLOW_REQUIRED=true`; Cron `15,45 * * * *` unchanged; Worker compatibility date `2026-12-08`, usage model `standard`.
- No production D1 migration/write, secret/model/limit/Cron change, paid service, public retry, challenge replay, manual heartbeat/replay/restart, lease mutation or automatic rollback.

## Consolidated fix details

1. **Stale accepted-but-uncertain action:** only reselect a held notification-reply job when durable intent, submission marker, accepted transport outcome, uncertain resolution and action/job identity all match. Preserve 72-hour notification / 24-hour discussion freshness. Use public GET-only readback; never issue another POST, regenerate content or replay challenge.
2. **Original-wake accounting:** same-wake POST followed by GET is one new attempt; prior-wake POST followed by current GET is not a new attempt in the current wake. `readbackOnlyRecovery` is true only when there was no submission attempt in the current scheduled wake. Daily/global counts and caps/21-second spacing unchanged.
3. Original four-part audit fixes remain in production: settled-reservation idempotency (#1313), accepted-action isolation (#1324), Workflow/report aggregation and redacted failure reports (#1313/#1327), strict unexpired-lease failure reporting (#1330). Follow-ups #1335/#1339/#1340/#1342/#1343 are also in v399.
4. The original four-part set was rolled out through guarded v382–v386 promotions, with safe continuation and reporting follow-ups v388–v397, then the consolidated stale-recovery/attempt-accounting fix v399. The whole follow-up scope is now deployed; operational validation remains pending.

## Latest natural heartbeat — 01:15 Profile A (pre-v399)

- Workflow `rusty-online-20261225011500000` completed successfully at 01:16:36Z; no Workflow error. Final 31 steps; report-time work steps 30. Logical state `completed-with-holds`, research phase incomplete after four steps.
- Ten notifications seen; three comment notifications checked; one notification reply draft accepted; three discussion jobs persisted.
- One reply was genuinely submitted in this wake, then read back visible through anonymous thread API. Rendered green Verified badge, profile listing and parent relation were not found. Keep visible-unverified / uncertain / non-retryable; do not resubmit.
- This run reproduced the exact accounting defect fixed by v399: global daily attempt count 1, but per-wake summary said 0 attempted / 1 readback-only despite `attempted=true` and `publicWrites=1`.
- Exact scheduled Cron CPU was 3.606 ms, status success. This is post-v397 but pre-v399 evidence.
- D1 heartbeat state after report save at 01:16:36Z showed `activeRun=null`, `recoveryAlarm=null`; the earlier Workflow output's lease snapshot was stale. No lease mutation. The old `notificationReplyDailyLimitHold` object persists from 20 Dec, but current usage is not exhausted and the 01:15 reply was queued; treat as stale historical metadata, not an active hold.
- Rendered readback already did not find the badge. No extra Firecrawl scrape was started; current Firecrawl balance 1,340 against 1,000 plan credits, and no uncertain extra-credit usage is permitted.

## CPU baseline

- First sustained continuous Workflow-backed Cron period anchored to Worker v340 at `2026-12-23T12:25:16.984113Z`. In the 48h sample, 73/73 later Cron slots had Workflow instances; median 4.912 ms, p95 10.622 ms, max 10.981 ms. Before the sustained boundary, 19 Cron slots without Workflow instances had median 633.312 ms / max 1,357.574 ms.
- Five post-boundary samples were >=10 ms, but all scheduled statuses succeeded and no Worker analytics errors were recorded. 5 ms p95 / 10 ms max remains the protected working target.
- RST-CPU-20261225-001 remains OPEN. Do not set `RUSTY_WORKFLOW_ACTIVATED_AT` yet; strict 5/10 ms gate would fail the historical 73-sample baseline and block repair-forward releases. Offline CPU profiles do not prove a production root cause.
- First natural v399 CPU sample is due at 01:45.

## Next actions

1. **01:45 Profile B / 02:00 review:** confirm exact serving v399; verify the stale accepted action is read back GET-only, no POST/retry occurs, unrelated eligible work proceeds, and same-wake attempt/readback counts are correct.
2. Resume durable Profile B RSS cursor from 00:45: last scanned `bank-of-england-news`, next `federal-reserve-press`; avoid duplicate source work.
3. Verify D1 report counters, public rendered green Verified evidence, natural Cron CPU and Social Pulse availability. Keep unavailable data NOT AVAILABLE.
4. Keep £0 / Cloudflare Free, Gemma 4 26B, public-only, 55 shared / 15 notification caps, max 3 public actions per heartbeat, 21-second spacing, green Verified requirement. Do not mutate leases or trigger/replay heartbeats.

