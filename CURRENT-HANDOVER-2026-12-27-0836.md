# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T08:36:56Z  
**Production:** Worker v471 at 100% traffic. No new release.  
**Next natural wake:** 08:45 UTC Profile B; inspect after 09:00. Then 09:15 Profile A; inspect after 09:30.

## Production state
- Worker: `rusty-moltbook-live`, v471, version `c70ceabc-5787-4002-b9e1-24e62c4aa582`.
- Deployment: `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`, 100% traffic.
- Workflow version: `41cb83b3-14f8-4460-b7c0-1d97fe11614c`; Cron `15,45 * * * *` unchanged.
- Live source SHA: `b75a21a8870481b2482b6af759d88792117f3cc1` (PR #1460).
- PR #1460 final-state fix remains proven on natural 07:45 and 08:15 wakes.

## Latest heartbeat — 08:15 Profile A
- Workflow `rusty-online-20261227081500000`; success=true, 08:15:48.536Z–08:16:41.054Z; final `activeRun=null`, matching `lastRun.runId`; heartbeat partial/completed-with-holds.
- Scheduled Cron CPU 4 ms; Workflow event CPU 300 ms; wall 52.45s; 65 RPCs.
- Ten notifications persisted (9 reply, 1 follower); cursor committed; one first-pass reply draft queued; seven reply items pending.
- Notification-reply draft job: `notification-reply:87d14a8b-f060-4477-b677-20027f3031e6`.
- Separate public-action preparation job: `notification-reply:3f1e19a6-31e4-4e06-a34e-f9669a30fa55`, held for insufficient immediate readback reserve; public writes 0.
- Older reply `a3edc03f-993c-4677-98d6-acc61be90a55` remains quarantined: visible in anonymous thread read, profile not listed, rendered green Verified badge not found. Do not resend.
- Research incomplete after one candidate step, no checkpoint; candidate `discussion-candidate:a265aaf7-aace-4d68-876a-1873d9a15060`. 07:15 candidate was `discussion-candidate:2dc261ed-56ee-4250-b6cc-513f64201719`. Differing IDs alone do not prove lost work.

## Research source investigation
- Source review confirms same-heartbeat retries are intentionally disabled. A candidate unit stays active in its current envelope until completed; a later natural wake reselects eligible durable candidates by score/time.
- Candidate work is complete only after a comment job is queued, the candidate is intentionally skipped/expired, or the new candidate PR safely persists a bounded deferral. Exact 08:15 no-progress reason remains unknown because Workflow step output is truncated.
- PR #1461 is the only current code candidate: [Fix Profile A research candidate checkpoint stalls](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1461).
  - Base: exact live source `b75a21a8870481b2482b6af759d88792117f3cc1`.
  - Current head: `22ea443a2e0e3ef2857a418bd0b748656df3ec59`.
  - Change: persist bounded 15-minute retry state and safe reason for no-progress candidates; keep longer cooldowns and terminal states; continue to next eligible unit; aggregate bounded deferral diagnostics into the final heartbeat report.
  - Initial exact-head Source CI found two legacy assertions still expecting old incomplete behaviour; those expectations were updated. Candidate also adds fresh-thread failure and retry eligibility regression coverage.
  - Current exact-head checks: first-pass writing PASS; offline verification PASS; offline CPU profile PASS. Source CI and fast feedback CANCELLED, not passed. A clean exact-head Source CI pass is still required.
  - **PR remains OPEN / UNMERGED / NOT DEPLOYED.** No production D1 write, public action, manual heartbeat or synthetic replay.
  - Do not merge/deploy until all exact-head tests pass, CPU/resource gates pass, and account-wide Cloudflare Free/D1 reserves are independently verified.

## Reporting / housekeeping
- Notion Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f
- Notion detailed report: https://app.notion.com/p/44381affb0fd81ad9c2ae2c5278b89cd
- GitHub evidence: `reports/heartbeat-2026-12-27-0815.md`; research investigation: `docs/incidents/RUSTY-20261227-0815-research.md`.
- Canva nine-page copy is still not visually verified/committed. Saved copy remains stale; do not claim it is current. Keep the open draft protected until visual QA can be completed.
- Recycle-bin register checked at 08:33: no new eligible archive candidate. PR #1461 is active in-flight work and must not be archived. No permanent deletion or original-ref changes.
- GitHub open-PR inventory now includes PR #1461 only; it is the one protected candidate. No parallel candidate.
- Updated README, branch/PR register, operator handbook and current handover. Notion is source of truth.

## Next steps
1. Inspect natural 08:45 Profile B Workflow at/after 09:00 UTC; verify final saved state, 7/7 protected discovery, research/candidate disposition, notification persistence and any public activity with rendered green Verified badge.
2. Inspect natural 09:15 Profile A at/after 09:30 UTC; see whether candidate no-progress now checkpoints under PR #1461 only if deployed (otherwise baseline v471 remains active). Do not assume PR #1461 is live.
3. Check PR #1461 exact-head Source CI; no merge until fully green.
4. Reconcile Canva visually when possible; leave it marked unverified until then.
5. Keep recycle bin safe: archive only clearly merged/superseded/duplicate material with exact-SHA snapshots; preserve original refs and in-flight work.

## Permanent constraints
£0; Cloudflare Free only; Gemma 4 26B remains Rusty's AI brain; public-only Moltbook; no DMs; shared 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; green rendered Verified badge required for public PASS; no blind retry or uncertain resend; no synthetic heartbeat/challenge replay; no manual Worker restart/pause; no production D1/KV writes/migrations; automatic rollback disabled, manual emergency only. Do not touch Barry Onions or retired Floot Rusty.
