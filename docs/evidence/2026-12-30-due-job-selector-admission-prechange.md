# Due-job selector admission — pre-change audit

**Recorded:** 2026-12-30T19:22:19.434Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

`listDueJobs(at, limit)` still uses the generic `all(sql, ...values)` helper in three branches:

1. Fresh due work, excluding recovery jobs.
2. Due recovery work when the fresh lane does not fill the requested limit.
3. Higher-priority recovery work when the fresh lane is full.

The SQL is assembled from a common eligibility predicate plus a recovery predicate. It has two fixed binding groups: five readback-recovery reasons and five timestamps, followed by the full 17-value recovery-reason allow-list and the bounded limit. The third branch adds one priority boundary. All branches run only after `assertBoundedJobCandidateSet()`, and the candidate CTE is capped at 5,001 rows so overflow is rejected.

## Safety requirements before changing it

- Preserve the exact eligible states, accepted/uncertain public-action recovery checks, notification freshness, discussion freshness, follow-agent freshness and saved-intent safeguards.
- Preserve the fresh-before-recovery ordering within each priority band and the higher-priority recovery displacement rule.
- Preserve all five readback reasons, all 17 recovery reasons, and timestamp/priority/limit binding order.
- Register three exact fixed SQL templates (fresh, recovery, priority-bounded recovery), with strict validators for the 28- or 29-value binding shapes.
- Add provider-boundary tests for each template and repository-level ordering/recovery regression coverage.

This is a high-risk scheduler read. Do not simplify it into one query or alter its ordering as part of an admission-only change. Until safely catalogued, these three direct reads remain known pre-execution admission gaps.

No live Cloudflare API call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
