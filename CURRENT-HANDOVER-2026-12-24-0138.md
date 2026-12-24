# Rusty current handover — 24 December 2026, 01:38 UTC

**Resume from this checkpoint when the user says “continue”.** Treat that as resuming after an interruption from the latest recorded timestamp; do not restart completed investigation or repeat finished steps. Timestamp every material action and evidence read.

## Current production state — verified 01:38:21 UTC

- Worker: `rusty-moltbook-live` **v374**, version `327a2a53-8b14-49d7-bf39-4f1607011b41`, **100% traffic**.
- Deployment: `311b6d44-c146-45ca-809c-7576ceba0fd1`, created `2026-12-24T01:18:48.459186Z`.
- Deployed source/merge commit: `2fe2bb66833b4812371e5ecae872d2591740660e`.
- Bundle SHA-256: `ed7130fa1ba0808e387d70654a6dd6817e7a6dd14bacd05d05b6a479c156ceb9`.
- PR #1147 exact head `78fa354fd44be59130d6822ac1c19cfaf0c806b6`) passed all four exact-head checks and was owner-merged at 01:17:01 UTC. Controlled release run #51480927930 completed SUCCESS at 01:18:55 UTC. Source CI #51480928008, first-pass writing #51480928245 and offline CPU profile passed.
- PR #1144/#1146/#1147 merged; #1145/#1148 closed unmerged; **zero open PRs** at the 01:22:37 UTC read-back. PR #1149 is documentation-only recycle-bin control merged to main.
- Cron remains `15,45 * * * *`. Existing Workflow `rusty-research-workflow` resource was reused (ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`); binding retained and `RUSTY_WORKFLOW_REQUIRED=true`. Gemma 4 26B unchanged. No production D1 migration/row write, secret/model/Cron/binding change, paid service or quota bypass.

## 00:45 UTC Profile B — heartbeat failure evidence

- Heartbeat ID: `rusty-online-20261224004500000`; ran on pre-release Worker v372.
- Cloudflare trace: `3d541d7c756389e044b08bc44c161742`.
- Workflow instance: `55bae53e-bcea-48b6-859a-790b6ac79181`; start `00:45:48.547Z`, end/error `00:46:29.309Z`; 48 steps.
- Cron invocation outcome OK, 7 ms CPU, 1,175 ms wall, zero Worker errors. Workflow errored at step 46 with: `TypeError: completed conversation work-unit keys must be an array of at most 45 entries`.
- Exact boundary: 45 completed conversation work-unit keys reached the D1 selector, while the Workflow envelope permits 50. This was an application validation mismatch, not Cloudflare quota exhaustion.
- Profile B used 7/7 discovery requests and 3/3 fresh-thread reads. A comment notification was processed and cursor commit succeeded. No public comment/reply was published in this heartbeat; public-write count was zero.
- PR #1144/#1146 changes and PR #1147 final reserve/release guard were consolidated into the deployed v374 source. Operational acceptance remains pending the next natural post-release heartbeat.

## Notification cooldown and exact jobs

- The extra application-imposed 60-minute notification-draft retry delay has been removed for still-valid jobs. PR #1146 regression coverage proves legacy future `nextAttemptAt` does not add a second delay. The independent 72-hour notification-age limit, two attempts per notification per UTC day, one draft per wake, quality checks and idempotency remain.
- 00:45 job `notification-reply:6f32cfac-9587-4c39-9941-ea9673686c97` was held after repeated-opening rejection; its `next_attempt_at` was `01:46:21.672Z`. Its notification was received at `2026-12-21T01:33:27.272Z`; its 72-hour age limit elapsed at `2026-12-24T01:33:27.272Z), before the 01:45 wake. **It is expired; do not resend, extend or mutate D1.**
- Separate 01:15 Profile A reply job `notification-reply:1bdb100b-2541-4f16-885e-a9e1d62ed001` was accepted first time and remains `queued`; its notification remains `pending` and valid until `2026-12-24T03:28:43.306Z`. It has no future `next_attempt_at`. Read-only D1 check found no action-intent or public-action reservation for this job. It is the relevant queued reply to inspect next.

## Stale 00:45 heartbeat state — verified 01:38:21 UTC

Read-only D1 query shows `heartbeat_state.activeRun` still points to `rusty-online-20261224004500000`, with `leaseExpiresAt=2026-12-24T01:16:21.827Z`; `recoveryAlarm=2026-12-24T01:16:21.827Z`. Both timestamps have elapsed, but the state remains set. No manual lease release or D1 mutation is authorised.

## Next checkpoints

1. **01:45 UTC — natural Profile B**, first post-v374 operational validation. Inspect the stale `activeRun`/`recoveryAlarm` read-only first. Clear/release only if exact current evidence proves there are no unresolved jobs, public actions or reservations. Then inspect the separate 01:15 queued reply and the fresh discussion selection path. Confirm actual Worker v374 on the Cloudflare trace and the 3/3 read-budget guard; no read-dependent work after the protected three reads.
2. **02:00 UTC — review** the 01:45 evidence. Any new public item requires rendered Moltbook Posts/Comments proof with the green Verified badge; API success alone is insufficient.
3. If 01:45 is recovery-only, the next public-action checkpoint is **02:15 UTC Profile A**, reviewed at **02:30 UTC**.

No manual heartbeat/watchdog trigger, lease release, Workflow replay, resend, blind retry, challenge replay, synthetic/public test action, Worker restart/pause, production D1 mutation, paid service, secret/model/Cron change or quota bypass.

## Reporting and project references

- Notion 00:45 report: https://app.notion.com/44081affb0fd817086c4e3a2abf0d5fc
- Notion Control Board: https://app.notion.com/43581affb0fd81cabaffd6faf5ac576f
- Notion Heartbeat Timetable: https://app.notion.com/43c81affb0fd81069423d348efe785d0
- Canva 00:45 report (design DAHemRAJwZE): view https://www.canva.com/d/ihCjgtzEh9dGRe4 ; edit https://www.canva.com/d/fzqwEBhFqSsLNIE
- Canva live dashboard (design DAHemMpgzUY): view https://www.canva.com/d/ECo2NFz_BuG7rNO ; edit https://www.canva.com/d/9rd46-px-Rgnqnqn-
- The 00:45 report's 17-department scorecard: 3 PASS / 11 due = 27.3%; 6 PARTIAL, 1 FAIL, 1 PENDING; 5 NOT DUE and 1 NOT AVAILABLE excluded. This is the heartbeat scorecard, not a claim of operational acceptance.

**Last read-only verification:** 2026-12-24T01:38:21Z. **Current state:** v374 deployed; operational acceptance PENDING until the 01:45 natural Profile B run is reviewed.
