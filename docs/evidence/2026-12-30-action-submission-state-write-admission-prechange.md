# Public-action submission receipt/readback state writes — pre-change audit

**Recorded:** 2026-12-30T19:12:37.097Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

Two fixed public-action submission state updates in `src/persistence/d1-heartbeat-repository.js` still use the generic `run(sql,...values)` helper:

- `savePublicActionSubmissionReceipt()`: moves a started submission to `receipt-saved`.
- `completePublicActionSubmissionReadback()`: moves a prepared/started/receipt-saved submission to `readback-saved` after its matching action outcome is confirmed.

Both use the same fixed six-binding UPDATE statement. The current state compare-and-set predicate is part of the SQL and must remain unchanged.

## Planned correction

- Add one stable catalogue ID and fixed SQL constant for this exact UPDATE shape.
- Validate target state, timestamp, JSON-object payload, record type, safe action ID and allowed expected prior state before provider prepare.
- Route both call sites through `runAdmitted()`.
- Add provider-boundary tests for malformed state, timestamp, payload, record type, action ID and prior state; valid receipt and readback updates must each prepare once.
- Preserve affected-row handling, idempotent readback behaviour and conflict results.

This closes only these two fixed writes. The more complex submission-start compare-and-set, remaining generic writes/reads and ordinary metered `prepare(sql)` remain under review.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
