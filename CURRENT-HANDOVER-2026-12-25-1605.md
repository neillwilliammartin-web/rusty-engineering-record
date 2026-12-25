# Rusty Moltbook Agent — current handover

**As of:** 2026-12-25T16:05:18Z

## Production and release

- Production Worker `rusty-moltbook-live` remains **v417 at 100%**. Version `d131cf49-bc7f-4933-9cda-db17798b427f`; deployment `525b38a5-4838-44bf-8017-784676d83ec0`; bundle SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`.
- PR #1364 merged at 15:44:37Z as `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, but **is not deployed**. Controlled release run #51809172783 passed account-wide Free/D1 reserve and legacy Cron CPU baseline checks, then stopped at the safe Cron-gap / heartbeat-idle gate while the natural 15:45 Workflow was active. No upload, staging, traffic shift or production mutation occurred.
- Do not manually deploy, restart, pause, roll back, trigger a heartbeat, replay a challenge, write production D1 or create synthetic public activity. Retry the failed controlled release job only after the active-run/recovery lease clears and a fresh safe-idle check can pass.
- Cron remains `15,45 * * * *`; existing Workflow resource `rusty-research-workflow` reused; no D1 migration or production row write. Cloudflare Free only, £0, no paid service/upgrade/overage.

## Latest natural heartbeats

- 15:45 Profile B: instance `rusty-online-20261225154500000`; completed 15:48:01.688Z; 33 steps; `success=true`, no Workflow error; logical status `completed-with-holds`.
- Profile B used 7/7 protected discovery requests and 3/3 thread reads. Three discussion drafts failed first-pass editorial review but all three were repaired and accepted into the queue; none was publicly submitted. Five notifications processed; cursor checkpoint committed. One new notification reply draft was accepted.
- One notification reply was submitted: job `notification-reply:0572ff75-b153-429d-a4cf-8615bf3bc240`, remote ID `3ca90dd9-a901-4d0e-b7bb-e5a9a7dd8b24`. Anonymous thread readback found it, but no green Verified badge, profile listing or rendered listing was confirmed. Observability recorded `status=quarantined`, `verified=false`, reason `challenge-solution-failed-local-checks`, `attemptCount=4`, `challengeReliabilityClass=failed`, decision `must-remain-held`. **Do not resubmit.**
- Older notification reply remote ID `1f8a1bae-6917-4df1-896c-e9f869fb6db0` was readback-only recovery, not a new write; it also remains visible-unverified. Do not resubmit.
- Active-run lease expires `16:17:32.148Z`; next GET-only readback recovery alarm `16:17:57.708Z`. The 16:15 Profile A slot may be deferred by this lease; review the genuine natural result at 16:30.
- 15:15 Profile A also completed with holds: scheduled-post content was incomplete/unpunctuated, no public write; notification cursor was held. The 15:45 Profile B subsequently committed its notification cursor.

## Observability and public verification

- Exact Workers Observability query used dataset `cloudflare-workers`, service `rusty-moltbook-live`, heartbeat ID `rusty-online-20261225154500000`: three info-level events, zero error-level events; Workflow event CPU 821 ms, wall time 133,263 ms, 67 RPC calls, outcome `ok`.
- No `RST-WDG-006` event was found in the 15:45–16:00 window; separate watchdog sample is NOT AVAILABLE. The workflow CPU figure is not a per-step CPU profile.
- Firecrawl rendered profile scrape showed the profile-level Verified badge and existing verified posts, but neither target comment ID appeared in the profile Comments tab. Read-only Comments-tab interaction timed out. Firecrawl balance remained 1340 credits (1000 plan credits) on readback; no decrement reported.
- Historical `notificationReplyDailyLimitHold` metadata still shows the old 15/day marker from 20 December with reset 21 December, but this was not an active hold in the 15:45 run (`holds=[]`). Current publishing policy is one shared **50 published comments/replies per UTC day across both profiles**, with no separate notification-reply sub-cap. Maximum three public actions per heartbeat; existing spacing and verification safeguards unchanged.
- 17-department scorecard for the 15:45 review: 4 PASS, 6 PARTIAL, 2 PENDING, 4 NOT DUE, 1 NOT AVAILABLE. Do not calculate a blended health percentage.

## Current code candidates

- PR #1366 is the **single canonical follow-up**, ready for review, open/unmerged, branch `fix/20261225-repair-attempt-reservation-accounting`, exact head `8391f3d682cb5c6b24480639895125bc239d1341`, base merge `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`.
- Exact-head gates on #1366: Source CI PASS, fast PR feedback PASS, first-pass writing PASS, offline CPU profile PASS. Separate challenge-fixture offline verification is N/A under its documented path filter; Source CI's exact offline acceptance-proof generation passed. Cloudflare Workers and Pages check suite is not one of the five repository release gates.
- PR #1366 adds explicit pre-inference quota-lock/reservation tagging, removes the ambiguous untagged D1-query heuristic, tags quota-lock persistence failures after provider invocation, settles AI usage before propagating persistence failures, and keeps idempotent deferred D1 writes. The per-notification cap remains three provider inferences/day (one initial plus at most two repairs). Gemma 4 26B remains default.
- Duplicate PR #1367 closed unmerged; exact head `82b6d63c42d18656030e5aecb38da142fc829e2c` archived. Post-merge source branch tip `fc48de4eadd8713c8a3dc084aa99f01a12811aa1` and earlier duplicate `d1b9` are separately archived; original source refs remain unchanged.
- Do not merge #1366 until the f4f controlled release has been safely promoted and the next natural heartbeat has been reviewed.

## Next actions

1. Observe only the natural 16:15 Profile A slot; review at 16:30 UTC. Do not manually trigger or replay it.
2. At/after the 16:17:32 lease expiry and 16:17:57 recovery alarm, inspect the actual Workflow instance and confirm no active Workflow/run remains. Do not clear state manually.
3. When genuinely idle and with enough gap before the next :45 Cron, rerun only the failed job in controlled release workflow #51809172783. It must re-run the safe-idle and all promotion checks on exact merge SHA f4f. No manual Worker deployment.
4. Verify the exact deployed Worker version/bundle/100% readback, then review the next natural heartbeat before considering PR #1366 merge.

## Report

Full ten-section 15:45 report and 17-department scorecard: [Notion — 15:45 Profile B, reviewed 16:00](https://app.notion.com/p/44181affb0fd81c8a25ac7bdcf73babd?pvs=204).

**prepared_at:** `2026-12-25T16:05:18Z`.
