# Open-job catalogue binding mismatch — pre-change correction audit

**Recorded:** 2026-12-30T19:20:44.702Z UTC  
**PR:** #1611  
**Reviewed head:** `775b69f2911cc10d44dc38275d2127442f7a2d9b`

## Finding

The existing open-job query constant `HEARTBEAT_OPEN_JOBS_READ_SQL` has no SQL placeholders: its three accepted recovery reasons are literal SQL values and its only binding is the caller's bounded result limit.

However, the catalogue validator currently expects six bindings (five `RECOVERABLE_HELD_JOB_REASONS` values plus limit), and `listOpenJobs()` supplies those six-plus bindings. This causes `d1-query-bindings-not-admitted:heartbeat-open-jobs-read` before provider prepare. The offline CPU workflow log on this head shows multiple runtime tests failing at this admission check; it is a test/source regression, not a Cloudflare CPU measurement.

The earlier `open-job-candidate-read-admission-prechange.md` described a parameterised five-reason query, but the current source has a hard-coded three-reason query. This record supersedes that description for the current branch state.

## Planned correction

- Change the catalogue validator to require exactly one integer limit from 1 through 2,000.
- Change `listOpenJobs()` to pass only its bounded limit.
- Preserve the existing fixed SQL, three literal recovery reasons, candidate window and row ordering.
- Re-run exact-head source CI, offline CPU profile and all other required checks.

No SQL semantics, public action behaviour, schedule or production resources will be changed. No live Cloudflare call, production D1 query, Worker deployment, synthetic heartbeat or public Moltbook action was performed.
