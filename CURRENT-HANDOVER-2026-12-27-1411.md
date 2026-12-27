## 2026-12-27T17:05:00Z UTC — PR #1503 consolidation confirmed; midnight release preparation

- Current candidate: PR #1503, branch `release/after-d1-reset-20261228`, DRAFT/open/unmerged/mergeable; exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, base `2973b54d8572ef17714c18c74b250a92eaef9c69`, 14 changed files. This supersedes earlier 14:12 handover wording that called #1503 marker-only.
- The single candidate contains the runtime and regression changes for first-pass-only public writing, terminal handling of failed editorial drafts, one-pass challenge solving with ambiguous/failed candidates skipped, stale unsubmitted comment-job expiry in bounded batches, correct daily capacity accounting that excludes old held/deferred/recovery backlog, notification drafting without historical open-queue capacity scans, and GET-only recovery for uncertain public actions. Existing scheduler-priority and release-checker fixes are already in the release base.
- Exact current-head CI is green: Source CI 2,514/2,514; fast feedback 2,514/2,514; first-pass writing 154/154; offline verification PASS; offline CPU/component profile PASS (40 profiles). Offline checks do not prove live Moltbook success.
- D1 efficiency remains a partial follow-up: the notification-side historical open-queue scan is removed. The separate heartbeat open-job refresh remains because a previous once-per-heartbeat cache optimization could miss late-arriving public-intent/readback reservations. Do not reintroduce that optimization or weaken safety; a narrower indexed reservation/readback query needs separate offline design and tests.
- Fresh read-only D1 Insights at 17:05Z: `rusty-balls-v1-live` 3,926,410 reads / 10,006 writes / 10,850 queries. Hard headroom: 1,073,590 reads / 89,994 writes. Protected working ceilings: 3.75m reads / 75k writes; reads exceed the working ceiling by 176,410, writes remain 64,994 below. This is not hard-quota exhaustion.
- Hold merge until after 2026-12-28T00:00:00Z. Re-read account-wide D1 usage after reset; require reads <3.75m and writes <75k. Then recheck exact PR/head/base/owner/only-open-candidate guards and let the normal controlled release workflow run. Any failed natural Cron, D1 reserve, exact artifact, no-write/migration, Workflow/binding, staging or final bundle/100% traffic gate stops before promotion.
- Production remains Worker v477 / 100% traffic. No production upload, staging, Workflow activation, D1/KV write, migration, manual heartbeat, challenge replay or public Moltbook action was performed in this review. Canva remains UNVERIFIED.
- Audit correction: earlier handover text saying #1503 was marker-only is superseded. #1503 now includes the runtime source and tests; it is not deployed until the controlled release succeeds.

---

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
- One Moltbook challenge-answer attempt. If ambiguous, unsupported or not confidently solvable immediately, abandon that candidate and move on. No retry or replay.
- Never queue comments for future publishing. Create a durable public-action intent only after the draft passes first time, a current daily slot is available, the source is fresh, the challenge is confidently solvable and all safety gates pass. Otherwise skip/expire.