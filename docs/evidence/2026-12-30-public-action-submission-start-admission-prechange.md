# Public-action submission start claim — pre-change admission audit

**Recorded:** 2026-12-30T19:14:48.620Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

The `beginPublicActionSubmission()` transition from a prepared action submission to started still uses the generic D1 `run(sql,...values)` helper. The SQL is a fixed compare-and-set update, but it bypasses the shared admission catalogue before provider prepare.

This is a high-consequence boundary because the update is the single-writer claim immediately before an external public POST. Its predicates recheck the owning job is running, no terminal action outcome exists, and any usage reservation remains pending.

## Planned correction

- Move the exact SQL into a fixed constant and catalogue entry.
- Validate all 12 bindings: literal state/type predicates, action ID, job ID, timestamp, JSON-object payload identity and started state, nullable reservation ID, and the permitted reservation bucket.
- Convert the write to `runAdmitted()` without changing the compare-and-set predicates, binding order, change-count handling or subsequent conflict reconciliation.
- Add provider-boundary tests for invalid action/job IDs, timestamp, payload identity, reservation/bucket mismatch and valid exact bindings. Keep existing repository tests for the single-writer claim and stale outcome checks.

No public POST, Moltbook action, challenge replay, production D1 query, Cloudflare API call or Worker deployment is part of this source-level change.
