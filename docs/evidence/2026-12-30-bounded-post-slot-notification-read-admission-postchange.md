# Bounded post-slot and notification read admission — post-change evidence

**Recorded:** 2026-12-30T19:05:32.295Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `3cbb1d48800fc2b61b17afd1a2d352b010dde15a`

## Change verified

Three fixed D1 reads in `src/persistence/d1-heartbeat-repository.js` now use catalogue IDs and the shared `allAdmitted()` boundary:

- `heartbeat-post-slots-by-day-read`: validates a real UTC calendar day; preserves the fixed 2,000-row cap and scheduled-time ordering.
- `heartbeat-pending-notifications-read`: validates an integer result limit from 1 to 500; preserves pending-state filtering and creation-time ordering.
- `heartbeat-pending-notifications-with-jobs-read`: validates an integer result limit from 1 to 500; preserves the notification-to-reply-job left join and ordering.

The query SQL is stored in fixed constants. The repository call sites no longer pass these SQL strings through the generic `all(sql,...values)` helper.

## Regression coverage

The provider-boundary regression rejects an impossible UTC date and out-of-range notification limits before the provider's `prepare()` is called. It also confirms each of the three valid query shapes prepares once.

The test is in `tests/persistence/d1-heartbeat-repository.test.js`.

## Scope and remaining work

This closes only the three listed bounded read paths. The heartbeat repository still contains generic `all`, `run` and `firstBounded` call sites, and the metered wrapper still exposes ordinary `prepare(sql)`. Universal D1 pre-execution admission is not complete and remains a release blocker.

The stale-run action-intent recovery query was also bounded separately: the combined owner set and matching intent rows have 2,001-row sentinels, and overflow returns a held/unsafe-to-release result. Its owner-first indexed lookup is retained without a global sort. That work has a separate pre-change audit and regression coverage.

## CI state at recording

On exact head `3cbb1d48800fc2b61b17afd1a2d352b010dde15a`:
- First-pass writing regression: passed.
- Rusty source CI: running.
- Offline CPU profile: running.
- Independent Cron watchdog: queued.
- Fast PR feedback: queued.

The offline CPU profile is not production CPU evidence. Production CPU acceptance must be measured from natural Cloudflare heartbeats after a separately authorised deployment. No live Cloudflare API call, production D1 query or migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

PR #1611 remains draft, open and undeployed.
