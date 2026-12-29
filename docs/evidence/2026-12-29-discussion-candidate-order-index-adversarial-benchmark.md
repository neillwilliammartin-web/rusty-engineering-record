# Discussion candidate selector: ordered-index adversarial benchmark

**Recorded:** 2026-12-29T22:10:22.725Z UTC  
**Source head:** f221ed32c74469ff7a74ebe5a8b82364722d7890  
**Method:** Local in-memory SQLite 3.46.1 only; exact candidate-selection SQL copied from the source revision. This is synthetic evidence, not Cloudflare D1 or production telemetry.

## Question

Can an expression index matching candidate score / first-discovered ordering remove the temporary sort and safely cap rows examined while preserving candidate selection?

## Tested index

A local-only expression index was added to the synthetic database:

`(kind, score-expression DESC, first-discovered-expression ASC, id ASC)`

The existing `(kind, created_at DESC)` index remained present. The candidate SQL was tested both with its normal planner choice and with the proposed ordering index explicitly forced using SQLite `INDEXED BY`. No repository SQL, migration or schema was changed.

## Synthetic results

Two 60,000-row distributions were tested.

1. **Typical eligible-heavy fixture:** 60,000 candidate rows with varied source ages, statuses and scores. The normal query plan used the existing kind/created index and a temporary B-tree for ordering. Median local execution was 390.748 ms. Forcing the expression index removed the temporary sort and returned the same selected candidate; median local execution was 0.750 ms.
2. **Adversarial eligibility fixture:** 59,999 highest-score candidates were recent `ai-deferred` records still inside their 24-hour deferral window; the only eligible candidate had the lowest score. Both plans returned the same eligible record. The baseline median was 437.133 ms; the forced ordering-index median was 684.941 ms. The ordering index had to walk past the ineligible high-score rows and was slower.

These timings are local synthetic timings only; they are not transferable to D1. The fixtures do not represent measured production distributions.

## Findings

- The proposed ordering index can remove the temporary sort and be substantially faster when eligible candidates occur near the top of score order.
- It is not selected by SQLite's normal planner in this fixture because the existing created-at range index is preferred for the freshness predicate.
- Forcing the ordering index changes the scan from a bounded freshness-range walk to a score-ordered walk across all rows of the candidate kind. In the adversarial fixture this was slower.
- `LIMIT 12` still limits returned shortlist rows, not rows examined. A score-ordered index does not establish a hard scan ceiling when high-ranked rows are ineligible.
- The same ordering expression preserves the top shortlist in the tested fixture, but this is not proof across all policy and community-history combinations.

## Decision

Do not add or force the expression index as a purported scan-bound fix. It may be worth a separately scoped performance experiment only if representative distributions and D1-compatible measurements become available. Do not introduce an early row cap: it can skip a lower-ranked eligible candidate behind arbitrarily many ineligible high-ranked rows and change selection semantics.

The candidate 72-hour range therefore remains a known unbounded-in-range scan gap. A correct hard ceiling likely requires a durable, queryable eligibility projection or a different persisted scheduling structure; either would need a separately reviewed write-path/schema design and migration. No such change is proposed here.

## Safety

Local synthetic SQLite only. No Cloudflare, D1, KV, Worker, Workflow, production or Moltbook operations. No code, migration or release configuration changed.