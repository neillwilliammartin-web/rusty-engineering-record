# Due-job selection read admission — pre-change audit

**Recorded:** 2026-12-30T19:23:13.290Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

`listDueJobs(at, limit)` performs one bounded fresh-job query and up to two bounded recovery queries through the generic `all(sql,...values)` helper. These are three SQL shapes built from a common eligibility predicate, with fixed recovery-reason lists and timestamps. The result is merged in memory so fresh work wins within equal priority, while higher-priority recovery can displace lower-priority fresh work.

The method calls `assertBoundedJobCandidateSet()` first, which uses an admitted query and fails closed above 5,000 candidates. The three subsequent SELECTs nevertheless bypass the catalogue. They must be admitted without changing:
- the 5,001-row indexed candidate CTE and overflow guard;
- due-time, notification expiry, discussion freshness and follow-agent freshness rules;
- readback-only recovery predicates and one-shot public-action safeguards;
- priority ordering, fresh-before-recovery tie-breaking and bounded result count.

## Planned correction

Register the exact fresh, full-recovery and higher-priority-recovery SQL shapes. Validate their fixed reason lists, timestamps, priority threshold and result limit before provider `prepare()`. Replace only the three generic reads with admitted reads and add provider-boundary tests for each shape.

This is a high-risk scheduling path: if exact SQL and binding parity cannot be demonstrated, leave it unchanged rather than risk dropping or reordering eligible work.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
