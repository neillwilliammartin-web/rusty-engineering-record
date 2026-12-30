# Community-action repository generic write helper — pre-change audit

**Recorded:** 2026-12-30T18:35:20Z UTC  
**PR:** #1611  
**Reviewed head:** `107997b8978aae5cbb33ad25b13ace59ee1ea711`

## Finding

`src/research/d1-community-action-budget.js` defines a generic `run(sql,...values)` helper that directly invokes `db.prepare(sql).bind(...values).run()`. A full callsite scan found no callers; all active community reservation writes already use fixed `prepareAdmitted(queryId,...values)` entries.

The helper is therefore dead code that unnecessarily leaves an apparent generic write bypass in this repository.

## Planned correction

Remove only the unused helper. Do not change active SQL, query catalogue entries, result handling, repository behaviour, indexes or schema.

No production D1 operation is performed.
