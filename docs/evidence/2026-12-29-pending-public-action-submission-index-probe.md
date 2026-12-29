# Pending public-action submission selector: partial-index probe

**Recorded:** 2026-12-29T23:14:00Z UTC  
**Source reviewed:** `src/persistence/d1-heartbeat-repository.js:listPendingPublicActionSubmissions`  
**Method:** Local Python SQLite 3.46.1 synthetic fixtures, using the current query shape and current migration indexes. No Cloudflare, D1, KV, Worker, production or Moltbook operation.

## Current query and plan

The selector returns at most 50 prepared/started/receipt-saved submission markers. It joins the matching action intent and owning job by the composite primary key, optionally joins an outcome, applies the existing running/deferred due-time or terminal-visible-outcome rules, and orders by the job priority saved in JSON followed by submission creation time and ID.

With the existing `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)`, SQLite used that index only on its `record_type` prefix to enumerate action submissions. It then performed primary-key lookups for intent, job and outcome and used a temporary B-tree for the joined priority/time ordering. The query's 50-row LIMIT does not bound how many historical submission markers are inspected before 50 eligible results are found.

## Candidate partial index

Explored, but did not adopt:

```sql
CREATE INDEX idx_rusty_action_submissions_active
ON rusty_runtime_records(state, created_at, record_id)
WHERE record_type='action_submission'
  AND state IN ('prepared','started','receipt-saved');
```

This index excludes `readback-saved` markers, which the selector does not return. With `ANALYZE` statistics or an explicit `INDEXED BY` in the query, SQLite selected the partial index and still performed the same primary-key joins and temporary final ordering. On a 20,000-submission fixture, 100,000 unrelated records and a 50-result limit, the current query and forced-index candidate returned byte-for-byte identical rows.

## Approximate local VM-work comparison

The fixtures varied the fraction of submission rows in the three selected states; the remainder were `readback-saved` and excluded by the query. All query outputs were capped at 50.

| Selected-state fraction | Existing index plan | Partial index plan (with ANALYZE) | Approx. VM proxy reduction |
|---:|---:|---:|---:|
| 1% | 209,000 | 10,000 | 95.2% |
| 10% | 285,000 | 90,000 | 68.4% |
| 50% | 621,000 | 450,000 | 27.5% |

The VM counter is a local SQLite progress-handler proxy rounded to 1,000 instructions. It is not D1 rows_read, billing, production latency or CPU. The fixture does not establish the real active-to-readback-saved distribution in Rusty's live database.

## Index cost and adoption decision

A separate 20,000-row local storage probe added approximately 3 pages at 1% selected-state density and 25 pages at 10% density; at 50% density it added approximately 122 pages. These are SQLite page-count observations from synthetic fixtures, not D1 storage forecasts. The partial index also adds write work as markers transition into and out of the indexed states.

The default SQLite plan did not consistently choose the candidate index without statistics; the candidate needed `ANALYZE` or an explicit index hint in the tested environment. Relying on an unmeasured planner choice is not safe, while forcing the index would make the code depend on a new migration being present.

**Decision: no source or migration change.** The potential benefit is strongest only when most historical submission markers have reached `readback-saved`. The live state distribution and actual query-level D1 read contribution are unknown, and the index adds writes/storage plus a migration dependency. Retain the existing query and record this as a measured candidate, not a proven production saving. Revisit only if already-authorised evidence shows a sufficiently large readback-saved backlog and the index's write cost is justified.

No production usage was fetched. This probe does not explain or attribute the 29 December daily-read exhaustion concern.
