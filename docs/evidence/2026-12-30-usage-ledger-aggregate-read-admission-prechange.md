# Usage-ledger aggregate read admission — pre-change audit

**Recorded:** 2026-12-30T19:17:20.683Z UTC  
**PR:** #1611  
**Reviewed code-bearing head:** `364c47485a2b3c5173aa1453692f445c7759e006`

## Finding

Three fixed read shapes in `src/persistence/d1-heartbeat-repository.js` still call the generic `all(sql, ...values)` helper:

1. `getBudgetSnapshots(at)` — groups the current UTC day's reservation ledger by bucket and status, including measured/publicly-visible and unverified totals.
2. `getBudgetSnapshot(bucketName, at)` — returns one bucket's daily committed usage.
3. `getAiUsageReport(at)` — groups AI-neuron reservations by purpose, status and usage source.

The query text is authored from fixed SQL fragments. The only structural variation is whether legacy community-writing reservations are included, controlled by the repository's configured `limits.aiCommunityWriting` flag. Each query is day-scoped and returns grouped aggregates, not unbounded raw reservation rows.

## Planned correction

- Register exact SQL templates for the two configuration variants of each query.
- Validate real UTC day values and the bucket allow-list before provider prepare.
- Route the three reads through `allAdmitted()`, preserving SQL aggregation, legacy accounting, order and output semantics.
- Add provider-boundary tests proving invalid days/buckets are rejected before provider prepare and valid variants prepare once.

The separate dynamic job-candidate reads, dynamic usage-reservation insert, batched heartbeat-event confirmation reads, and comment-usage union query remain under audit. This is not a claim of universal D1 admission.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
