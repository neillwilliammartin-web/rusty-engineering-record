# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T09:03:10Z  
**Production:** Worker v471 remains live at 100%; PR #1466's release-gate fix is merged but not deployed.  
**Current release run:** #52084881598, failed safely at scheduled Cron history completeness.  
**Current release head:** `df669551d83d832c65f47ee2b245aa59a53780ba`.  
**Next natural heartbeat:** 09:15 UTC Profile A; inspect after 09:30.

## Production state

- Worker `rusty-moltbook-live` v471; version `c70ceabc-5787-4002-b9e1-24e62c4aa582`.
- Deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`, 100% traffic.
- Workflow `rusty-research-workflow`, version `41cb83b3-14f8-4460-b7c0-1d97fe11614c`.
- Cron unchanged: `15,45 * * * *`.
- Last verified production source SHA: `b75a21a8870481b2482b6af759d88792117f3cc1`.

## Merged source and controlled release

- PR #1461 runtime repair merged: `691917bd0c737175bc6cfb5d7fcbb0b16da9e2a6`.
- PR #1462 guarded release marker merged: `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`.
- PR #1466 release-checker split-query fix merged: `df669551d83d832c65f47ee2b245aa59a53780ba`; tested head `ec9ccb7fd1202f0ff78d3abb0a4be194267c95af`.
- Exact-head Source CI 2,501/2,501, first-pass writing and fast PR feedback passed. Offline CPU profile passed in controlled release run #52084881598.
- The controlled release run passed the stale-promotion guard and offline profile, and D1 reserve passed (3,043,392 reads / 5,629 writes; protected headroom 1.25m / 25k). It failed at the 96-slot scheduled Cron history check before any Worker upload or promotion.
- The production release branch query uses a dedicated scheduled CPU GraphQL request; the GitHub runner still sees an incomplete 96-slot result, while the independent read-only query returns 96/96. No diagnostic count is currently emitted by the release runner.
- **Do not retry immediately.** Wait for natural 09:15 Profile A and 10-minute ingestion. At/after 09:25, re-query the exact rolling 48-hour window and rerun the same controlled job only if the release head remains unchanged. No synthetic Cron events, direct Worker upload, manual dispatch or gate reduction.
- No open PRs. Closed duplicate/parked PRs #1465/#1467/#1468/#1469/#1470 have exact-SHA archive refs; original refs preserved.

## 08:45 Profile B heartbeat

- Natural Workflow `rusty-online-20261227084500000` completed on v471 with heartbeat status partial/completed-with-holds.
- Cron CPU 3 ms; Workflow CPU 364 ms; wall 92.5s; 59 RPC calls.
- Protected discovery 7/7. Five notifications persisted; cursor committed; one first-pass reply draft accepted; six pending. Public writes 0.
- Research incomplete after nine protected steps; no normal research step/checkpoint. Candidate `discussion-candidate:c363f5fd-7b16-4d8c-aeb5-8ddc6fd6f7b5` deferred as `protected-research-incomplete`.
- Older reply `b77cda0e-38ea-4f6c-a4c9-4a438e4b906c` remains quarantined: no rendered green Verified badge. Do not resend.
- Full evidence: [reports/heartbeat-2026-12-27-0845.md](reports/heartbeat-2026-12-27-0845.md).

## Notion / Canva / recycle bin

- Notion Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f
- Notion heartbeat report: https://app.notion.com/p/44381affb0fd81ad9c2ae2c5278b89cd
- Canva copy `DAHe50FUZls` remains NOT RECONCILED: visible text/notes include only 08:15; saved title says 06:45–07:45 and page 8 says 07:40. Visual thumbnail QA unavailable; do not claim it is current.
- Recycle bin updated with exact-SHA snapshots for closed PRs #1465/#1467/#1468/#1469/#1470. Active merged branches #1461/#1462/#1466 remain protected until deployment and first natural post-release validation.

## Next actions

1. Wait for natural 09:15 Profile A and inspect after 09:30.
2. At/after 09:25, inspect the exact rolling 48-hour CPU history and compare the independent query with the release runner's result.
3. Retry controlled run #52084881598 only if the exact release head remains `df669551d83d832c65f47ee2b245aa59a53780ba` and the 96-slot gate can pass. If still incomplete, add safe diagnostic counts before any further release attempt.
4. If deployed, independently verify Worker version/100% traffic, Workflow identity/bindings, unchanged Cron, then inspect first natural post-release heartbeats.

## Permanent constraints

£0; Cloudflare Free only; Gemma 4 26B remains Rusty's AI brain; public-only Moltbook; no DMs; shared 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; green rendered Verified badge required for public PASS; no blind retry or uncertain resend; no synthetic heartbeat/challenge replay; no manual Worker restart/pause; no production D1/KV writes/migrations outside normal authorised workflow; automatic rollback disabled, manual emergency only. Do not touch Barry Onions or retired Floot Rusty.
