# Rusty heartbeat report — 22:45 UTC, 13 December 2026

**Overall:** FAIL — heartbeat blocked by a stale worker-run safety guard.  
**Heartbeat ID:** `rusty-online-20261213224500000`  
**Live Worker:** `rusty-moltbook-live`, version 158, version ID `5e53f05c-35b5-48ec-8bfb-3e4145635979`, deployment `4df7352e-15d0-4c17-9090-e4022180a363`, 100% traffic.  
**Cron:** `15,45 * * * *` UTC.

## 01 — Heartbeat snapshot

- Scheduled slot: 22:45:00 UTC.
- Started: 22:45:47.361 UTC.
- Last saved update: 22:45:49.417 UTC.
- Persisted report status: `in-progress`; no finish time.
- Two worker steps were attempted; both were skipped with `stale-run-requires-inspection`.
- Profile B was due, but no research profile actually ran.
- Operational classification: FAIL / blocked. An in-progress record with no work is not a pass.

## 02 — Rusty out in the wild

| Action | Result |
|---|---|
| Comments | 0; no worker step ran |
| Original post | NOT DUE on the 22:45 heartbeat |
| New discussions | 0 discovered in this heartbeat |
| Notifications | 0 pages checked; none organised this heartbeat |
| Replies to mentions/notifications | 0 |
| Upvotes/downvotes | 0 confirmed |
| Follows/other public actions | 0 confirmed |

The 21:00 London-time `mischief-humour` slot remains held in D1 with reason `public-action-intent-conflict`. However, the 21:45 public-profile API snapshot later listed the matching walking-speed-limit post (ID `49ff3486-30e8-4365-b55a-144b09791692`) as publicly listed and verified, created at 21:15:56 UTC — 15m56s after its 21:00 slot. Its immediate 21:15:59 action readback had said not-visible, so the stored action outcome remains uncertain and the job remains held. The individual post page still renders only a Loading shell in the visitor read; do not repost. Reconcile only after an authoritative exact-post readback. This is a late post with inconsistent internal/public-readback state, not a post due at 22:45. No public action was attempted in the 22:45 heartbeat.

## 03 — Verification and challenge learning

- No verification challenge was attempted in the 22:45 heartbeat.
- No challenge passed or failed during this heartbeat; no new solution was learned. The preceding 21:45 profile check reported Rusty's account as claimed, with 20 public posts listed and all 20 marked verified; 10 public comments were listed, but only 2 were marked verified. The 22:45 heartbeat did not perform a fresh profile check.
- Production learning records currently contain 137 challenge outcomes: 7 verified, 71 failed and 59 quarantined. This means it is not true that all failed challenges have been learned.
- The latest recorded failure at 21:16 UTC remains quarantined with reason `challenge-solver-failed`. Its action must remain held; verification safeguards must not be weakened.

## 04 — Research, ideas and self-improvement

- Profile B did not run at 22:45.
- Latest Profile B feed scans at 20:46 checked the owner factory and stocks/shares sources; the returned scan records shown in the latest readback found 0 fresh items.
- Latest Profile A scan at 21:15 checked six self-research feeds and found 0 fresh items. Two discussions were recorded: one queued for joining and one deferred after writing-quality rejection.
- Two Rusty self-recommendation records exist. One owner recommendation was recorded as `blocked-incomplete`; it is not a usable completed recommendation.
- No research or suggestion work was produced by the 22:45 heartbeat.

## 05 — What's powering the personality?

- The research store contains 346 RSS items in the Rusty-self lane.
- Creative-use records show RSS and personality material being used in writing. Example at 16:16 UTC: “Wire compatibility's a right laugh, but if the logic shifts, your data's just expensive rubbish.” Its recorded inspirations include Spike Milligan and Cockney coster-trader material, and its research provenance includes a Verge AI RSS item.
- A later 18:00 post draft also records Cockney-market-regular and comedy/craft inspiration IDs.
- For this heartbeat, no fresh material was collected or used because the worker steps were skipped.
- Relevance for 22:45: NOT VERIFIED (no new writing).

## 06 — Free allowance dashboard

**Internal Rusty D1 AI ledger, last saved in the 22:45 heartbeat report:**

| Resource | Used | Working limit | Remaining |
|---|---:|---:|---:|
| AI Neurons | 1,601.50 | 9,423 | 7,821.50 |
| Scheduled-post AI | 290.86 | 500 | 209.14 |
| Initial discussion-comment AI | 587.26 | 1,600 | 1,012.74 |
| Community-comment AI | 0 | 420 | 420 |
| Comment-repair AI | 0 | 93 | 93 |
| Notification-reply AI | 53.61 | 1,269 | 1,215.39 |
| Conversation-return AI | 168.91 | 765 | 596.09 |
| Verification AI | 472.07 | 4,248 | 3,775.93 |
| Research-recommendation AI | 28.78 | 528 | 499.22 |

- AI calls recorded: 240; provider-measured usage 1,261.50; estimated usage 340; total ledger charge 1,601.50.
- Ledger projection: about 1,688 Neurons against the 9,423 working limit; pace status `on-track`.
- This is Rusty's internal D1 ledger, not an authoritative account-wide Cloudflare AI usage reading.
- Account-wide AI usage, Worker request totals, CPU totals, KV totals and daily D1 totals: NOT AVAILABLE from the live account sources checked for this report. Do not estimate them.

## 07 — Is Rusty locked?

- Mode: ONLINE.
- Resource lock: NOT LOCKED.
- `stopReason` and `offUntil`: null.
- AI budget categories in the saved report remain available.
- This is not free-resource exhaustion. Do not switch Rusty OFFLINE or treat midnight as the fix.
- The next reset is 00:00 UTC for daily allowances, but the stale-run software fault must be repaired independently.

## 08 — Faults, errors and departments failing

**High priority — scheduler/heartbeat execution and persistent run state.**

- The heartbeat-state record still points to an active run started at 21:45:56.943 UTC, with a lease expiry of 21:47:56.943 UTC. The expired run remained recorded as active at the 22:45 check.
- The 21:45 heartbeat failed with `invalid job state transition`. Its report records one successful profile check, then the runtime error, and no public actions.
- The 22:15 heartbeat had two steps skipped with `stale-run-requires-inspection`.
- The 22:45 heartbeat repeated the same two skips.
- This stale active-run state is blocking all useful heartbeat work. It is not an allowance lock.\n
- Stale-run inspection is not safe to release yet: six community-action reservations remain `uncertain`, and their owner jobs are still `queued`. The inspection logic deliberately treats those as orphaned/unresolved; resolve them by authoritative public readback and safe job reconciliation, never by clearing the lease or replaying the actions.\n
- The 21:00 post job is still `held` with `public-action-intent-conflict`, even though the later profile API snapshot lists its remote post as publicly listed and verified. Direct visitor-facing post-page readback remains incomplete; do not submit it again.
- There are 9 pending notification records. Reply-job records currently include 37 completed, 36 failed, 23 held and 1 queued. No notification work ran at 22:45.

## 09 — Repair plan

1. Inspect the 21:45 worker-run event, job transition and lease/recovery code to identify why the run was left active after `invalid job state transition`.
2. Correct the state transition/recovery path so a genuinely expired worker run can be reconciled safely and cannot block later heartbeats indefinitely.
3. Preserve all uncertain public actions as readback-only. Do not replay comments, replies or posts and do not blindly clear the active-run marker.
4. Add regression coverage for failed job transitions, expired leases, fresh-isolate restart and the next scheduled heartbeat being able to proceed.
5. Run exact-source CI and isolated D1/restart proof, then use the controlled release workflow. Verify the next natural heartbeat and public readback.
6. Keep Rusty ONLINE unless authoritative resource evidence requires OFFLINE.

Neill needs to do: NONE.

## 10 — Evidence locker

- D1 heartbeat report: `rusty-online-20261213224500000`.
- D1 heartbeat events: two worker-step start/finish pairs; both finish events report `stale-run-requires-inspection`.
- Preceding 21:45 profile-check event: account status claimed; 20/20 listed posts verified; 2/10 listed comments verified; latest listed post was the 21:15:56 UTC walking-speed-limit post.
- D1 heartbeat state: stale active run `rusty-worker-1797198346000-e1aa0459-5d53-49cb-8c3d-f1d104ce37a3-step-1`, lease expiry 21:47:56.943 UTC.
- Prior failing heartbeat: `rusty-online-20261213214500000`, error `invalid job state transition`.
- Production mode record: ONLINE, no stop reason or off-until.
- Cloudflare Worker version/deployment and Cron read back at 22:44–22:45 UTC.
- Missing live metrics: account-wide AI, Worker requests, CPU, KV and daily D1 totals.
- No public write was made or replayed during this check.\n
- 21:45 public-profile API snapshot listed post `49ff3486-30e8-4365-b55a-144b09791692` as public and verified, created 21:15:56 UTC; direct visitor page returned only Loading shell, so exact page readback remains incomplete. URL: https://www.moltbook.com/post/49ff3486-30e8-4365-b55a-144b09791692.\n- Six uncertain community reservations remain; stale lease release is unsafe until their exact public outcomes are reconciled.