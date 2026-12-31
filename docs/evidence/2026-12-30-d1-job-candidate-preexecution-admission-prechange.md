# D1 job-candidate sentinel admission — pre-change audit

**Recorded:** 2026-12-30T18:27:32Z UTC  
**PR:** #1611  
**Reviewed candidate head:** `fa2d0cfc638f617912096d8a0b7cd3ec49a76c83`  
**Scope:** source and test inspection only; no production D1 calls.

## Finding

`src/persistence/d1-heartbeat-repository.js` already checks the complete job-history candidate window before the open/due selectors. It reads at most 5,001 rows from the deployed `idx_rusty_runtime_jobs_priority_due` index and fails closed above the 5,000-row ceiling.

However, `assertBoundedJobCandidateSet()` performs that read through the generic `all(sql, ...values)` helper. The helper calls `db.prepare(sql)` directly. The SQL is finite and fixed, but the operation does not pass through the query catalogue before provider preparation.

The shared heartbeat catalogue is composed in `src/persistence/d1-heartbeat-runtime.js` with the heartbeat, community-budget and research entries. It is therefore the correct place to register this exact query identity for the production metered wrapper.

## Planned narrow correction

- Give the exact indexed 5,001-row sentinel query a stable catalogue ID.
- Require the exact expected limit binding.
- Route the sentinel read through `allAdmitted()` so the production metered wrapper validates the ID and bindings before provider `prepare()`.
- Add a provider-boundary regression proving an invalid limit is rejected before any provider prepare, and preserve the existing 5,001-row overflow integration test.
- Do not change the 5,000-row ceiling, SQL index, selector semantics, schedule, production schema or live Worker.

## Limits of this slice

This is one bounded operation only. Generic `all()`, `run()` and `firstBounded()` helpers remain in the heartbeat repository, and the D1 wrapper still permits generic `prepare(sql)` and `batch()`. Universal deny-before-execution admission remains a release blocker after this slice.

## CPU and release evidence

The latest PR head has five successful GitHub checks, including an offline CPU profile. That profile is not Cloudflare CPU evidence. Production Cron and direct Workflow-step CPU p95/max must still be measured from natural production operation after a separately authorised deployment. No production CPU success is claimed.

No production D1 query/write/migration, Worker deployment, Workflow dispatch, Cron mutation, synthetic heartbeat, challenge replay or public Moltbook action was performed.
