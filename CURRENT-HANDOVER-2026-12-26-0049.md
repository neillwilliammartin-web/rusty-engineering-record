# Current handover — 26 December 2026, 00:49 UTC

## Current production state

**RELEASED.** PR #1369 merged at 2026-12-26T00:40:10Z. Exact candidate SHA `11c5a4b14167ac6758bde27e35a83e2209ecaae7`; merge commit `5a09f3ab0f79d01ab23b56956f3b1983df14313c`.

Controlled production release [#51872219605](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51872219605) completed SUCCESS at 00:42:16Z. Production Worker `rusty-moltbook-live` is version 423, ID `81ed5cc4-8788-4430-9561-0dd94c6b5f14`, deployment `a8254b38-e6c6-4af5-ba01-4809a4b09dc1`, independently read back at 100% traffic.

- Deployed `index.js` SHA-256: `0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f`.
- Candidate archive SHA-256: `f2343cacd09fe1a7e30cc93cc13a4858268ea5222ea05dd7625ed9b940b7388f`.
- Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused. D1, AI, secret and Workflow bindings preserved; `RUSTY_WORKFLOW_REQUIRED=true`, live-test false, public actions enabled. Cron remains `15,45 * * * *`.
- No production D1 row write or migration. £0 / Cloudflare Free constraints, Gemma 4 26B, public-action caps and shared 50/day published-comment limit unchanged.

## Research checkpoint finding and fix

Natural 00:15 Profile A heartbeat `rusty-online-20261226001500000` had two completed discussion candidates and then deferred another. The dedicated `research-thread-reads` pool was 3/3, while Profile A's optional research pool was 0/4 and discovery pool 0/4. The prior implementation isolated the thread-read pool absolutely from optional capacity, despite fresh discussion candidates outranking lower-priority RSS/follow work.

PR #1369 changes runtime-factory so discussion-candidate thread reads:
1. Use the dedicated 3-request thread-read pool first.
2. Borrow only still-unused optional research capacity after the dedicated pool is exhausted.
3. Never borrow from protected discovery or another profile.
4. Charge borrowed calls to the optional lane in the durable envelope.

Aggregate research remains 11 requests/profile; overall Worker budget remains 49 requests plus the reserved 50th PostHog request. No additional Cloudflare request capacity is created.

## Exact validation and artifacts

- Exact candidate Source CI #51872057985: 2,425 tests PASS and 11/11 offline verification cases PASS.
- Fast PR feedback #51872058077 PASS.
- First-pass writing #51872058043 PASS.
- Offline CPU profile #51872058021 PASS.
- Merge-SHA Source CI #51872219677 and first-pass writing #51872219645 PASS.
- Source artifact #17881273456, SHA-256 `d90f6b2804524ffca27a62146fff1dc5fdfe7690c2e99a40af6a88b5069e9254`.
- Offline CPU profile artifact #17882361976, SHA-256 `faba34d1af23f13dc628a1d1d3f26a078ff061fcee90eb718a27445f9dc5f7e3`.

## First natural post-deployment result — 00:45 Profile B

Heartbeat `rusty-online-20261226004500000`, Worker v423, Workflow completed 31 steps without execution errors; logical report `completed-with-holds`.

- Seven protected discovery sources completed; three discussion candidates completed.
- A fourth candidate remained deferred with exact warning `discussion-thread-read-deferred-to-preserve-its-independent-request-reserve`.
- End budget: discovery 7/7, optional 1/1, thread reads 3/3. There was no unused optional capacity to borrow, so this Profile B run does not directly exercise the borrowing path. It is not evidence the fix failed.
- Research checkpoint remains incomplete: `researchPhaseCheckpointed=false`, `researchStepStatus=incomplete`; deferred candidate `discussion-candidate:651df7bc-32be-485e-b465-39e5e8ffa580`.
- Five notifications persisted and cursor committed. Both public-action steps were GET-only recovery of older notification replies, not new public writes. Both remain visible-unverified without rendered green Verified badges; keep quarantined and do not resubmit.
- Heartbeat report completed at 00:47:30.976Z.

## CPU status — do not mark PASS

- 00:45 Cloudflare scheduled-event summary reports 10 ms CPU and 1,497 ms wall time. Exact `cpuTimeUs` readback is pending the analytics ingestion window; do not mark CPU acceptance PASS until exact microseconds are available.
- 00:15 event summary was 7 ms; 23:45 prior event summary was 13 ms.
- Release preflight's 48-hour legacy Cron baseline was 96 samples, median 4.384 ms, p95 10.622 ms, max 13.802 ms. This was explicitly baseline-only, not a post-activation CPU PASS. CPU root cause is not established; do not attribute the 00:45 value to PR #1369 from one sample.

## Next actions

1. At 00:55–01:00 UTC, retrieve exact microsecond CPU for the 00:45 scheduled event from Cloudflare GraphQL `workersInvocationsScheduled`.
2. Review the 00:45 Profile B result already recorded above; no public retry or resubmission.
3. Next direct Profile A test is natural 01:15 UTC; review at 01:30 UTC. Confirm the candidate read borrows unused optional capacity, both durable lane counters are correct, and research checkpoint completes if no other legitimate work remains.
4. If Profile A optional capacity is already consumed, do not expect borrowing; inspect which higher-priority optional work used it. If checkpoint still fails despite available optional capacity, investigate before another code change.
5. Preserve all existing uncertain replies. No manual heartbeat, replay, challenge replay, synthetic public activity, restart, pause, paid service or D1 migration.

**Open unrelated diagnostic:** PR #1368 remains a draft CPU diagnostic candidate and is not part of PR #1369 or this deployment. Keep its CPU investigation separate.

**event_at:** 2026-12-26T00:42:09Z deployment; 2026-12-26T00:47:30Z heartbeat report.
**recorded_at:** 2026-12-26T00:49:00Z.
