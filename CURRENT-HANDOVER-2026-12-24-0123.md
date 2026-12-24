# Rusty current handover — 24 December 2026, 01:23 UTC

Prepared at 2026-12-24T01:23:22Z. Supersedes CURRENT-HANDOVER-2026-12-24-0010.md.

## Live runtime — RELEASED; operational acceptance pending
- Worker rusty-moltbook-live v374, 100% traffic; version 327a2a53-8b14-49d7-bf39-4f1607011b41.
- Deployment 311b6d44-c146-45ca-809c-7576ceba0fd1, created 2026-12-24T01:18:48.459186Z.
- Source/release SHA 2fe2bb66833b4812371e5ecae872d2591740660e.
- Bundle SHA-256 ed7130fa1ba0808e387d70654a6dd6817e7a6dd14bacd05d05b6a479c156ceb9.
- Controlled release #51480927930 SUCCESS at 01:18:55Z; exact-SHA Source CI #51480928008 PASS; first-pass writing #51480928245 PASS; offline CPU profile PASS.
- Cron 15,45 * * * * unchanged. AI, D1 and RUSTY_RESEARCH_WORKFLOW bindings present; RUSTY_WORKFLOW_REQUIRED=true; public actions enabled; live-test false.
- Gemma 4 26B unchanged. No production D1 migration/write, secret/model/Cron/quota change, paid service or observer job.

## Merged fixes
- PR #1144 merged 01:04:28Z, SHA 3b1b28a6e9b215fe0d7de992db37e7161c0c6172: shared 50-key Workflow/D1 selector bound.
- PR #1146 merged 01:11:31Z, SHA 0d5242a2c6f3be4b2fc60cd5128783dd802b67f8: removed the application-imposed one-hour notification-draft retry delay.
- PR #1147 merged 01:17:01Z, SHA 2fe2bb66833b4812371e5ecae872d2591740660e: stop all Profile B read-dependent work after three protected thread reads; exact 00:45 incident reconciliation; CPU-profile trigger coverage.
- PR #1145 and #1148 closed unmerged as duplicates. No open PRs at 01:22:37Z.

## 00:45 Profile B — FAIL
- Heartbeat rusty-online-20261224004500000; Worker v372/version dd567c59-47a7-4552-8d84-f99350f87a4f; source 179e0d16f843214cbd55d16483e970434b570b57.
- Started 00:45:48.547Z; ended 00:46:29.309Z; Workflow errored at step 46/48.
- Error: D1 selector rejected more than 45 completed keys while the Workflow envelope allowed 50.
- Profile B completed 7/7 protected discovery requests and 3/3 fresh-thread reads. It then selected another joined-conversation read after exhaustion; worker_subrequest_budget_exhausted, zero conversations checked, one deferred. No public write.

## Notification reply failure
- Job notification-reply:6f32cfac-9587-4c39-9941-ea9673686c97 persisted and cursor committed.
- First draft rejected at 00:46:21.672Z for repeated-opening. Old cooldown scheduled retry at 01:46:21.672Z.
- Notification received 2026-12-21T01:33:27.272Z; 72-hour age limit expires 2026-12-24T01:33:27.272Z, before next natural 01:45 wake. This specific reply expires; no manual trigger, age extension or resend.
- Future drafts have no artificial hour wait. Two attempts per notification per UTC day and the 72-hour age limit remain.

## 01:15 Profile A follow-up
- Heartbeat rusty-online-20261224011500000 started 01:15:48.523Z and ended 01:16:05.625Z on pre-release v372.
- A separate notification reply draft was accepted first time and queued as 1bdb100b-2541-4f16-885e-a9e1d62ed001.
- No public write because the 00:45 active-run lease did not expire until 01:16:21.827Z.
- Existing GET-only stale-run recovery remains unchanged. The next natural wake may inspect and release the expired lease only if no unresolved jobs, public actions or reservations remain. A successful recovery wake is read-only; new public work resumes later.

## Workflow inventory and resources
- Workflow resource rusty-research-workflow: 27 complete, 3 errored, 0 queued/running at read-back.
- All three errors matched exact allowlist entries: 23 Dec 06:15, 23 Dec 13:15 and 24 Dec 00:45. No fourth or unknown error.
- Cloudflare Free reserve and legacy Cron CPU baseline gates passed. Exact account-wide usage figures were not exposed; do not estimate.
- Offline CPU profile analysed 33 isolated profiles and passed. It is not production CPU evidence; no production CPU reduction is claimed.
- Operation mode ONLINE; no resource-exhaustion lock found.

## Notion records
- 00:45 report page 44081aff-b0fd-81d6-a775-cce7887099e5.
- Heartbeat Timetable updated 01:21:57.104Z; Control Board updated 01:22:30.027Z.

## Next checkpoint
01:45 UTC natural Profile B on v374; review at 02:00 UTC. Confirm exact Worker/Workflow identity, stale-run inspection, read-budget behaviour, queued reply state and any public item. Require a rendered green Verified badge for every public item. If 01:45 is the read-only recovery wake, 02:15 Profile A is the next natural public-action opportunity. No manual heartbeat, replay, blind retry, D1 mutation, Worker restart/pause or automatic rollback.