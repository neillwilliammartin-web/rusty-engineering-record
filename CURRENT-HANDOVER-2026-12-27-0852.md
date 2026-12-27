# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T08:52:13Z  
**Production:** Worker v471 remains live at 100%; new fix is merged but controlled release is still running.  
**Current release run:** #52083672803, exact merge SHA `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`.  
**Next natural wake:** 09:15 UTC Profile A; inspect after 09:30.

## Production baseline

- Worker `rusty-moltbook-live` v471; version `c70ceabc-5787-4002-b9e1-24e62c4aa582`.
- Deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`, 100% traffic.
- Workflow `rusty-research-workflow`, version `41cb83b3-14f8-4460-b7c0-1d97fe11614c`.
- Cron unchanged: `15,45 * * * *`.
- Last verified production code SHA: `b75a21a8870481b2482b6af759d88792117f3cc1`.

## Merged source and release marker

- PR #1461 merged: `691917bd0c737175bc6cfb5d7fcbb0b16da9e2a6`; tested head `7d52b4053a468d825131eb6d47482f09fd94855c`.
- PR #1462 guarded release marker merged: `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`.
- Exact candidate-head checks passed: Source CI 2,500/2,500; fast feedback; offline verification; offline CPU profile; first-pass writing.
- Controlled release run #52083672803: supersession guard and offline CPU profile passed; exact merge-SHA Source CI and first-pass writing passed. First deployment attempt stopped because the 48-hour scheduled CPU query was missing one or more expected samples at query time.
- Read-only re-query now shows 96/96 unique expected natural Cron slots, no duplicates. Same run's D1 reserve gate passed: 3,043,392 rows read / 5,629 written; protected headroom 1.25m reads / 25k writes.
- The failed `validate-and-deploy` job is now running again within the same controlled release run. Do not rerun again while it is active. No manual dispatch, direct upload or gate bypass.
- Pre-activation 48h Cron baseline p95 8.55 ms / max 13.802 ms is monitoring-only. Post-activation p95 and max must both be below 10 ms.
- Production remains v471 until Cloudflare GET readback proves a new version at 100%, correct Workflow identity/bindings and unchanged Cron.

## 08:45 Profile B heartbeat

- Workflow `rusty-online-20261227084500000` completed successfully on v471, but heartbeat remained partial/completed-with-holds.
- Cron CPU 3 ms; Workflow CPU 364 ms; wall 92.5s; 59 RPC calls.
- Protected discovery 7/7. Five notifications persisted; cursor committed; one first-pass reply draft accepted; six reply work items pending.
- Public writes 0; new public action held for readback reserve.
- Research incomplete after 9 protected steps; no normal research step/checkpoint. Deferred candidate `discussion-candidate:c363f5fd-7b16-4d8c-aeb5-8ddc6fd6f7b5`, reason `protected-research-incomplete`.
- Old reply `b77cda0e-38ea-4f6c-a4c9-4a438e4b906c` remains quarantined: no rendered green Verified badge. Do not resend.
- Full evidence: [reports/heartbeat-2026-12-27-0845.md](reports/heartbeat-2026-12-27-0845.md).

## Notion / Canva / recycle bin

- Notion Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f
- Notion heartbeat report: https://app.notion.com/p/44381affb0fd81ad9c2ae2c5278b89cd
- Canva copy `DAHe50FUZls`: NOT RECONCILED. Visible text/notes include only 08:15; title remains 06:45–07:45 and page 8 says 07:40. Visual thumbnail QA unavailable; no further edits/saves until review.
- Recycle bin audited 08:52. PR #1461/#1462 branches remain protected until release and first natural post-release validation. No archive entries or ref changes.

## Next actions

1. Monitor #52083672803 only; no second retry while running.
2. After completion, verify Worker version/traffic, Workflow identity and Cron via Cloudflare GET.
3. Inspect natural 09:15 Profile A after 09:30; if deployed, treat it as first post-release validation.
4. Reconcile Canva visually when possible; keep marked unverified until then.

## Permanent constraints

£0; Cloudflare Free only; Gemma 4 26B remains Rusty's AI brain; public-only Moltbook; no DMs; shared 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; green rendered Verified badge required for public PASS; no blind retry or uncertain resend; no synthetic heartbeat/challenge replay; no manual Worker restart/pause; no production D1/KV writes/migrations outside normal authorised workflow; automatic rollback disabled, manual emergency only. Do not touch Barry Onions or retired Floot Rusty.
