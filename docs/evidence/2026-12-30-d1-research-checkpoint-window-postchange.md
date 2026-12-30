# Research checkpoint window admission — post-change record

**Recorded:** 2026-12-30T14:11:27.495Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Changes made

- Added exact query ID `research-discussion-checkpoint-window` for the existing primary-key range query with its fixed 2,001-row sentinel.
- Binding validation requires exactly two strings, a `discussion-source:<heartbeatId>:` prefix, a non-empty heartbeat ID no longer than 128 characters without control characters, and the exact U+FFFF upper-bound suffix. Colon characters inside a heartbeat ID remain permitted, matching the repository's original accepted input rules.
- Replaced the generic `all(sql, ...values)` call in the shared checkpoint-window helper with `prepareAdmitted(...).all()`. Both finalisation and checkpoint deletion use this same admitted query.
- Wired the research catalogue entry into the combined production metered D1 catalogue.
- Added a provider-call-counter regression: malformed or mismatched bounds must be rejected before any provider prepare; the exact range is admitted.

## Behaviour preserved

The SQL primary-key range, 2,001-row sentinel, 2,000-row overflow threshold, overflow error, and ordering of the existing cleanup/finalisation operations are unchanged.

## Remaining work

Other research reads and writes still use generic helpers. The four-statement discovery-finalisation batch is not yet catalogue-admitted atomically. This slice is not a universal D1 guard.

## Validation and safety

The regression is committed but exact-head CI has not returned; no test/CI pass is claimed. No live Cloudflare, production D1, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook operation was performed. PR #1611 remains draft and unmerged.
