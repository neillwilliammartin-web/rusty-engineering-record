# Open-job candidate admission — corrective post-change evidence

**Recorded:** 2026-12-30T19:21:38.614Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact source head:** `9fe388bb68830b8bedeed02c1ccbae1a1a64ee7e`

## Correction

The first admission version mismatched the repository's 17-item `RECOVERABLE_HELD_JOB_REASONS` list. Its validator expected five reasons, and the SQL only contained five reason placeholders, while the repository supplied all 17. The CPU-profile workflow exposed this through heartbeat runtime tests: `heartbeat-open-jobs-read` was rejected before provider prepare.

The correction now:
- retains the indexed 5,001-row candidate CTE and existing overflow sentinel;
- keeps the original queued/deferred, held public-action and completed uncertain thread-participation selection rules;
- uses 17 SQL placeholders for the recovery-reason ordering clause;
- validates exactly 17 fixed reason bindings plus one safe result limit (1–2,000);
- passes the 17 reasons and limit from `listOpenJobs()`.

The provider-boundary regression already present in the test suite supplies the full 17-reason list, rejects an altered reason and invalid limits, and checks a valid query prepares exactly once.

## Validation status

The earlier CPU-profile workflow at commit `3106d67bd48db98f48f0aa7b164c5c3e6dc813fc` failed in heartbeat runtime tests because of this binding mismatch. The corrective source is now at `9fe388bb68830b8bedeed02c1ccbae1a1a64ee7e`. Required checks have not yet been observed for this exact head; no passing result is claimed.

No live Cloudflare API call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Production CPU effectiveness still requires authorised deployment and natural heartbeat evidence.
