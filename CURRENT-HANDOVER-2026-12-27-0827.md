# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T08:27:28Z  
**Production status:** RELEASED — Worker v471 at 100% traffic. **08:15 heartbeat: FAIL / completed-with-holds.**  
**Current release source:** `b75a21a8870481b2482b6af759d88792117f3cc1` (PR #1460 merge).  
**Next natural heartbeat:** 08:45 Profile B; then 09:15 Profile A.

## Live production state

- Worker: `rusty-moltbook-live`, v471, version `c70ceabc-5787-4002-b9e1-24e62c4aa582`.
- Current deployment: `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`, 100% traffic.
- Workflow resource: `rusty-research-workflow`; current version `41cb83b3-14f8-4460-b7c0-1d97fe11614c`.
- Cron unchanged: `15,45 * * * *`; Profile A :15, Profile B :45.
- PR #1460 controlled release run #52076112026 succeeded. No new release is justified by the 08:15 evidence.

## 08:15 Profile A — exact result

- Workflow: `rusty-online-20261227081500000`; success=true; start 08:15:48.536Z, finish 08:16:41.054Z.
- Scheduled Cron CPU: **4 ms**. Workflow event CPU 300 ms, wall 52,450 ms, 65 RPC calls.
- Final result has `activeRun=null` and matching `lastRun.runId`; saved heartbeat status is partial / completed-with-holds.
- **PR #1460 final-state fix: PASS.** Refreshed final state is returned; stale activeRun snapshot did not recur.
- Public writes: **0**. Ten notifications persisted (9 reply, 1 follower); cursor committed. One first-pass notification reply draft accepted and queued; seven reply work items pending.
- New notification-reply draft job: `notification-reply:87d14a8b-f060-4477-b677-20027f3031e6`. Separate public-action preparation job: `notification-reply:3f1e19a6-31e4-4e06-a34e-f9669a30fa55` (held; no public write).
- Authoritative readback: 5/7 used; two remain, while five are required for a new public POST. New action safely held.
- Older reply `a3edc03f-993c-4677-98d6-acc61be90a55` was visible in anonymous thread read but not profile listing; rendered green Verified badge not found. Keep quarantined; do not resend.
- Research ran one step and ended incomplete without checkpoint. Deferred candidate: `discussion-candidate:a265aaf7-aace-4d68-876a-1873d9a15060`, reason `public-action-after-research`.
- Profile A repeated the one-step/no-checkpoint pattern at 07:15. The earlier candidate was `discussion-candidate:2dc261ed-56ee-4250-b6cc-513f64201719`; IDs differ, so resumption is not proven. Source review at 08:33 confirms incomplete units are deliberately not retried in the same heartbeat; next natural wake reselects eligible durable candidates by score/time. Different candidate IDs alone do not prove lost work. Exact 08:15 incomplete reason remains unknown because Workflow step diagnostics are truncated; no D1 query made. No patch justified. See `docs/incidents/RUSTY-20261227-0815-research.md`.
- No new patch, deployment, manual heartbeat, challenge replay, public POST or production D1/KV write.

## Performance and resources

- 96-sample release Cron baseline: median 4.423 ms, p95 8.55 ms, max 13.802 ms. p95 is below the 10 ms gate; maximum remains monitored.
- 08:15 Cron sample is 4 ms; it does not establish a new rolling p95.
- No fresh account-wide Cloudflare Free usage snapshot; mark unavailable. Per-run internal budgets are not account-wide quotas.
- Firecrawl and Browserless were not used. Independent PostHog receipt not verified.

## Reporting and housekeeping

- Notion Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f
- Notion detailed report: https://app.notion.com/p/44381affb0fd81ad9c2ae2c5278b89cd
- Notion is the source of truth; the 08:15 ten-section report and board summary are updated. Historical Cron units corrected from microseconds to milliseconds.
- Canva saved copy remains the 06:45–07:45 version. The nine-page 08:15 content update and title are prepared in an open draft, but thumbnail visual comparison is unavailable; do not call it reconciled or save it until visual QA is possible. Original 05:45 dashboard remains unchanged.
- Recycle-bin register checked. No new eligible archive candidate; no register change. Original refs and protected diagnostic work remain intact. GitHub open-PR search returned zero open PRs.
- Repository documentation branch: `main`; production source/release line remains `rusty-production-release-20261211`. Never merge, rebase, cherry-pick or reset those branches as housekeeping.

## Next actions

1. At/after 09:00 UTC, inspect the natural 08:45 Profile B run. Check whether its deferred research candidate resumes and confirm final saved state.
2. At/after 09:30 UTC, inspect the natural 09:15 Profile A run specifically for candidate selection/checkpoint behaviour.
3. Compare Profile A 07:15 and 08:15 source selection and checkpoint handling. Do not weaken research/public-action priority or readback reserve.
4. Only create a consolidated candidate if source review proves a defect; run deterministic offline tests and exact-head gates. No production experiments.
5. Keep Notion, Canva and recycle bin maintained on every handover.

## Permanent constraints

£0 budget; Cloudflare Free only; Gemma 4 26B remains Rusty's AI brain; public-only Moltbook; no DMs; shared 50 published comments/replies/day; max three public actions per heartbeat; 21-second spacing; green rendered Verified badge required for public PASS; no blind retry or uncertain resend; no synthetic heartbeats/challenge replays; no manual Worker restart/pause; no production D1/KV writes/migrations; automatic rollback disabled, manual emergency only. Do not touch Barry Onions or retired Floot Rusty.
