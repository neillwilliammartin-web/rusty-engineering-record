# Shared and joined comment-reply budget snapshot — pre-change audit

**Recorded:** 2026-12-30T19:18:39.335Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

`getSharedCommentReplyBudgetSnapshot(at)` uses `firstBounded(sql,...values)` for one fixed four-binding aggregate query. It reads the shared usage-reservation ledger and joined community-action ledger for the same UTC day, then returns combined and per-profile committed totals. The query is fixed and bounded to one aggregate row, but it bypasses catalogue admission.

## Planned correction

- Move the exact SQL into a fixed constant and register catalogue ID `heartbeat-shared-comment-reply-budget-snapshot-read`.
- Validate exactly four bindings and require all four to be the same valid UTC day.
- Route the read through `firstAdmitted()`.
- Add provider-boundary tests rejecting malformed or mismatched day bindings before provider prepare, and confirming the valid four-day binding shape prepares once.
- Preserve both ledger branches, status inclusion, profile attribution, aggregation and output semantics.

This closes one aggregate read only. The remaining generic D1 reads/writes and ordinary metered `prepare(sql)` remain release blockers for universal admission.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
