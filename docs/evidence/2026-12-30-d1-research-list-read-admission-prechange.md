# Research history-list reads — pre-change audit

**Recorded:** 2026-12-30T17:54:06.186Z UTC
**PR:** #1611
**Reviewed branch:** `fix/rusty-d1-governor-20261230`
**Reviewed PR head:** 39518681e211ad63468f50cacbcd1d9bb0e83d62
**Affected file:** `src/research/d1-research-repository.js`

## Finding

`listResearchRecords()` uses the catalogue for other research operations but executes its list reads through a generic `all(sql, ...values)` helper. That helper calls `db.prepare(sql).bind(...values).all()` directly. The SQL is assembled from optional kind/lane predicates, so these four variants are not individually admitted before provider prepare:
- no filter: ordered research history with a bound LIMIT;
- kind only: kind-filtered ordered history with a bound LIMIT;
- lane only: lane-filtered ordered history with a bound LIMIT;
- kind and lane: the materialised 2,001-row kind-index candidate window with lane selection and caller LIMIT.

The kind+lane variant already has a finite source ceiling and overflow rejection. The other variants use LIMIT but have no explicit catalogue entry or validation of the filter binding / limit. This is a pre-execution admission gap; it is not evidence that the current queries are unbounded in returned rows, nor does LIMIT alone prove a bounded source scan.

## Planned correction

Add fixed SQL catalogue entries for the four list shapes, validate exact binding count/types/lengths and integer limits (0–2,000), and route each list read through `prepareAdmitted(...).all()`. Preserve the existing predicates, index hint, ordering, candidate overflow behaviour and cache semantics. Add provider-boundary tests proving malformed bindings are rejected before provider `prepare()`. No generic SQL string will be admitted.

## Safety

Offline source-only change and tests. No live Cloudflare/D1 call, migration, Worker/Workflow/Cron change, deployment, heartbeat or public Moltbook action.
