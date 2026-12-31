# PR #1611 exact-head validation and production CPU gate — continuation checkpoint

**Recorded:** 2026-12-30T19:34:34.271Z UTC  
**Reviewed PR head:** `4415676c39a4bc96c1fffe7a39aca2739fa3848a`  
**Branch:** `fix/rusty-d1-governor-20261230`

## Current source and evidence state

- The latest code-bearing change reviewed for this continuation is `3fd0426d43911572855c17ecd8d42337891064c3`. It makes the heartbeat research-record fallback prepare the exact SQL string returned by local catalogue admission, rather than discarding that admitted string and preparing a separate constant.
- Pre-change audit: `docs/evidence/2026-12-30-heartbeat-research-save-fallback-prechange.md`.
- The latest PR head `4415676c39a4bc96c1fffe7a39aca2739fa3848a` is documentation-only after that code-bearing change.
- PR #1611 remains draft, open, unmerged and undeployed.

## Exact-head validation

The earlier run set for `c270438906ee8409db6db651df02ab469a0887ea` was cancelled during branch advancement. It is not evidence for the later code-bearing commit or this current documentation head. No workflow runs were returned for the current head at the time of this checkpoint. Source CI, fast feedback, first-pass writing regression, independent Cron watchdog and offline CPU profile must be rerun against a stable final head. Do not carry forward results from older SHAs.

## Production CPU acceptance

The owner is correct: offline Node profiles cannot establish whether the Cloudflare CPU fixes work. Production acceptance requires an authorised deployment, followed by natural `:15`/`:45` heartbeats and direct Workflow-step CPU observations. Report actual Cron and Workflow p95/max against the strict below-10-ms target. Do not create synthetic heartbeats, manually dispatch Workflow steps, replay challenges, or trigger public activity to test CPU. Automatic rollback remains disabled; if production CPU misses the target, diagnose and repair forward.

## Remaining release gates

1. A separately authorised read-only production count must confirm the job-history table is at or below the candidate's 5,000-row hard ceiling. No live count has been performed.
2. The published Cloudflare D1 Insights contract still provides no documented completeness watermark or maximum reporting delay. The candidate deliberately records account-wide snapshots as unverified and the governor fails closed. Do not invent a completeness guarantee or deploy a governor that would silently treat stale/incomplete usage as safe.
3. The research/learning index migration decision remains separate. Supporting PR #1633 was closed without merge; migration 0012 is not part of this Worker candidate. Any replacement migration needs a separate size/cost/headroom assessment and fresh explicit approval before production application.
4. All five required workflows must pass on the stable final candidate head.

## Safety

No live Cloudflare API call, production D1 read/write/migration, Worker deployment, Cron mutation, Workflow dispatch, synthetic heartbeat, manual wake, challenge replay or public Moltbook write was performed. Fresh explicit authorisation remains required for live Cloudflare/production actions. Do not touch Barry Onions.
