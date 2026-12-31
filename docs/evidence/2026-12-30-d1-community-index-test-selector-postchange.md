# Community idempotency index test selector — post-change record

**Recorded:** 2026-12-30T14:26:25.351Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Correction

The large-history query-plan test now selects only the exact `SELECT * FROM rusty_community_action_reservations WHERE idempotency_key = ? LIMIT 1` statement, after normalising whitespace. It no longer accidentally matches the conditional INSERT's nested `NOT EXISTS` predicate, which contains the same substring but has 19 unrelated bind values.

The test still asserts that the SELECT binds only the exact idempotency key and that SQLite uses the unique primary-key index. No production SQL or runtime behaviour was changed.

## Validation

The earlier full suite result was 2,709 passed and 1 failed due to the ambiguous test selector. Fresh checks for the corrected head must complete before this is considered resolved. No new pass is claimed in this record.

## Safety

No live Cloudflare, production D1, Worker, migration, synthetic heartbeat, challenge replay or public Moltbook action. PR #1611 remains draft and unmerged.
