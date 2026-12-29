# Exploratory score-order index test for discussion-candidate selection

**Recorded:** 2026-12-29T22:30:00Z UTC  
**Repository candidate:** PR #1587, head `218dd0b097f30cd3becf42cb296dd5b1f2358eb1`  
**Method:** Local SQLite 3.46.1, synthetic records only. This is an exploratory projection test, not a full execution of the production selector.

## Question

Could an expression index matching the discussion-candidate score/discovery-time ordering avoid the temporary sort and reduce work in the 72-hour candidate selector?

## Fixture and query scope

The local fixture contained 60,000 research records, including 24,126 discussion-candidate records. It was arranged so that 2,430 candidate records were within the 72-hour `created_at` range, matching the candidate count in the earlier synthetic scan-bound review.

The comparison retained:
- `kind = 'discussion-candidate'`;
- the 72-hour `created_at >= ?` range;
- the current JSON score expression and discovery-time tie-break expression;
- stable ID ordering;
- `LIMIT 12`.

It deliberately did **not** reproduce the full production eligibility predicate (terminal/retry/defer/prompt-version/completed-work-unit checks) or the later recent-community reordering. Therefore these measurements cannot establish end-to-end selector equivalence or production performance.

## Candidate index

An exploratory partial expression index was created over the exact score and discovery-time ordering expressions:

`idx_candidate_score_order`

It covered all rows with `kind = 'discussion-candidate'`. The normal query planner continued to choose the existing `idx_rusty_research_kind_created_id` range index and a temporary B-tree for ordering. The expression index was only used when explicitly forced with `INDEXED BY`.

## Results

Progress-handler VM instruction estimates were rounded to 100 instructions.

| Synthetic distribution | Existing range index + sort | Forced score-order index | Result |
|---|---:|---:|---|
| Random scores; 12 results available near top of score order | ~61,900 | ~800 | Same 12 IDs and order |
| Adversarial: old candidates carry the highest scores; recent candidates score lower | ~90,000 | ~87,000 | Same 12 IDs and order |

The first distribution suggests an expression index can help when high-ranked candidates are also fresh. The adversarial distribution shows why it is not a reliable scan bound: the score-ordered index must walk past many stale candidate records before finding enough rows inside the freshness window.

The index was not selected automatically by SQLite for the query shape. Forcing it changes the access path but does not guarantee lower work.

## Decision

**Do not add this index or change the production selector on this evidence.** The experiment is intentionally narrower than the full selector, and its favourable case disappears under a plausible stale-high-score distribution. A full eligibility-aware differential benchmark would be required before considering any source or migration change.

The 72-hour candidate range remains without a hard row-count ceiling. A naive candidate cap remains unsafe because selection depends on dynamic eligibility, prompt-version exceptions, completed-work-unit exclusions and recent-community reordering.

## Safety

This was a local synthetic SQLite experiment only. No Cloudflare, D1, KV, Worker, Workflow, Moltbook, public activity or production migration operation occurred. No runtime source or schema change is proposed by this record.
