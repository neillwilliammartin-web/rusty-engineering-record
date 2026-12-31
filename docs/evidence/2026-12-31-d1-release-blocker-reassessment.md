# D1 release-blocker reassessment

**Recorded:** 2026-12-31T01:37:28.474Z UTC  
**Candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`  
**Candidate source head inspected:** `63fc78d18e56f828eaadb211a6da621a51ae1e12`

## 1. Account-wide reporting completeness

- The reconciler queries account-wide D1 Insights and verifies the exact requested date window, result count, database identifiers and monotonic counters.
- Cloudflare's response used by this repository does not expose a completeness watermark. The five-minute end offset is a reporting-lag allowance, not proof that the provider has finished reporting.
- The reconciler correctly records `status: estimated`, `completenessStatus: estimated`, a null watermark and an explicit reason. It must never label these counters provider-verified.
- The current governor recomputes and validates the estimate from the persisted counters and time window. It uses the greater of a fixed observed baseline and the current-day average over a 30-minute tail horizon, multiplied by two.
- This is a conservative planning estimate, not a mathematical upper bound on unbounded provider delay or unobserved activity. Do not describe account-wide reporting as complete. The only safe release posture without a provider watermark is estimate-only, preserve the 25% reserve, include pending reservations and unknown activity, and close additional D1 work when the estimate reaches the working ceiling or the snapshot is stale/regressed/malformed.
- Do not invent a provider watermark or silently convert the estimated snapshot to verified. A provider completeness guarantee or independently complete account-level usage source is required before the word "complete" can be used.

## 2. Pre-execution per-query limits

- The current query catalogue validates exact SQL templates and binding shapes before calling the provider's `prepare`. Raw/unadmitted statements and unsupported operations are rejected on the metered Worker database wrapper.
- The catalogue currently does **not** carry a uniform, explicit per-query maximum for rows read and rows written. Binding validation plus SQL `LIMIT` clauses and the workflow-step budget are not, by themselves, proof that every individual query has a defensible worst-case cost.
- Some paths are bounded by indexed key lookups or capped ID arrays; others use parameterised limits or CTE windows. Each needs an auditable cost classification and a verified SQL-plan/index basis. Queries that cannot be bounded must fail closed before provider prepare.
- Therefore this blocker remains open. Do not claim every D1 query has an explicit pre-execution cost ceiling yet.

## 3. Durable paging migration

- The candidate's former `0010_research_scan_cursors_and_generations.sql` conflicted with the already-used migration sequence. It has been removed from the Worker candidate's production migration directory; the offline SQLite fixture remains under `tests/fixtures/d1/`.
- Separate PR #1634 carries `0012_research_scan_cursors_and_generations.sql` and a manual-only migration workflow. The workflow verifies the exact commit and SQL hash, stages only migration 0012, and checks the migration ledger, two tables and four generation triggers.
- PR #1634 is open and unmerged. Its workflow has not been dispatched. No production schema change has occurred.
- The schema must be applied before deploying the Worker code that depends on these tables. Production activation still requires a fresh explicit approval, a current account-wide usage/headroom check, confirmation of the exact production migration history, and a timestamped audit record. The migration must not be run merely because its PR is green.

## Exact-head validation observed

At candidate head `63fc78d18e56f828eaadb211a6da621a51ae1e12`:
- Rusty source CI: passed.
- First-pass writing regression: passed.
- Offline verification regression: passed.
- Independent Cron wake watchdog: passed.
- Offline CPU profile: passed (diagnostic only).
- Fast PR feedback was still in progress at the last poll.

These tests do not close the three release blockers above. No live Cloudflare/D1 calls, migration, deployment, Workflow dispatch or public Moltbook action was performed during this review.
