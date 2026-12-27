# Rusty Moltbook Agent — D1 usage and comment backlog diagnosis

**Checked:** 2026-12-27T14:12:17.793Z UTC  
**Production:** Worker v477 / 100% traffic. No deployment, production D1 write, migration or public Moltbook action occurred in this diagnosis.

## D1: protected reserve breached, hard daily allowance not exhausted

Read-only Cloudflare D1 Insights for 2026-12-27 00:00:00–14:07:40.877 UTC:
- Live database `rusty-balls-v1-live` only: 3,765,789 rows read, 8,347 written, 9,159 queries.
- Cloudflare Free daily hard read allowance: 5,000,000. Protected working ceiling: 3,750,000 (1,250,000 held in reserve).
- At 14:07, 1,234,211 reads remained to the hard limit; the working ceiling was exceeded by 15,789. Earlier wording that implied the entire daily allowance had been exhausted was incorrect.
- Earlier snapshots: 08:45 = 3,043,392 reads / 5,629 writes; 13:45:55 = 3,731,333 / 7,889; 13:54:21 and 14:07:40 = 3,765,789 / 8,347. No further increase was visible between 13:54 and 14:07.
- D1 Insights returned 564 query patterns; their row-read totals sum to 3,629,171, below the account total, so this is not a complete decomposition. The largest query was a one-off queue-age diagnostic reading 477,659 rows to return 3 grouped rows. A specific-record diagnostic lookup pattern read 118,842 rows across six executions. Literal record-ID/time-window and record-type inventory queries show that operator investigations materially contributed; Cloudflare Insights does not identify the caller, so do not attribute every such query conclusively.
- Runtime-shaped patterns also show repeated queue/job selectors, candidate scans, notification joins and usage-reservation checks. No D1 index recommendations were returned. Avoid further broad D1 scans; future diagnosis should use narrow Insights metadata and exact record evidence.

## Comment queue: confirmed planner accounting defect

The 366 open comment jobs were:
- 239 queued original thread-participation jobs (oldest 19 Dec).
- 53 queued notification replies (oldest 21 Dec).
- 29 deferred thread jobs held by the daily cap.
- 19 queued readback-only recoveries.
- 16 queued follow-up comments.
- 6 deferred visible-but-unverified notification replies.
- 3 deferred accepted/verification-pending replies.
- 1 deferred minimum-gap thread job.
Additionally, 9 notification-reply jobs were running with prepared submission markers and no recorded public outcome; these were outside the 366.

The planner subtracts all 366 open jobs from the shared 50/day allowance, so it computes zero dailyCommentSlots. This wrongly counts stale, held, recovery and deferred records as today's publishable commitments. The queue is not 366 comments ready to publish, but it is an unacceptable durable backlog and a confirmed capacity-accounting flaw.

## Required operating policy

- One draft attempt and one editorial pass. If it fails or the review result is missing/invalid, terminally skip that candidate; no repair loop and no deferred comment job.
- One Moltbook challenge-answer attempt. If ambiguous, unsupported or not confidently solvable immediately, abandon the candidate and move on. No retry or replay.
- Never queue comments for future publishing. Create a durable public-action intent only after the draft passes first time, a current daily slot is available, the source is fresh, the challenge is confidently solvable and all safety gates pass. Otherwise skip/expire.
- Count only eligible immediate submissions and active daily reservations against today's remaining 50/day cap, not every historical open record.
- Preserve shared 50 published comments/replies per UTC day, max 3 per heartbeat, 21-second spacing, exact public readback and rendered green Verified badge. Visible-but-unverified outcomes stay quarantined and are never resent.
- Preserve GET-only reconciliation for uncertain public outcomes. Do not fabricate or backfill the legacy null editorial-review record.

## Release position

PR #1503 remains draft and must not be merged before 2026-12-28T00:00:00Z. It is a marker-only trigger for already merged scheduler/release-checker fixes; it does **not** implement the newly required first-pass/no-backlog behavior. Do not treat it as the complete fix. The next runtime candidate must include the policy above and focused D1 read-efficiency fixes, pass tests, then go through the normal controlled release after the UTC reset and a fresh reserve check. Production remains v477 / 100%.

Notion source of truth: https://app.notion.com/44381affb0fd81ad9c2ae2c5278b89cd  
Control board: https://app.notion.com/43581affb0fd81cabaffd6faf5ac576f  
Canva remains UNVERIFIED / NOT RECONCILED. Recycle-bin safeguards unchanged.
