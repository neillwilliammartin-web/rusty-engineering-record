# Research record ID read admission — post-change record

**Recorded:** 2026-12-30T14:28:21.365Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Changes

- Added the exact catalogue entry `research-record-by-id-read` for `SELECT payload_json FROM rusty_research_records WHERE id = ? LIMIT 1`.
- Admission requires exactly one non-empty string, no more than 160 characters, and no ASCII control characters.
- Routed `getResearchRecord` and the create-if-absent/deferred-claim conflict fallback reads through `prepareAdmitted(...).all()`.
- The entry is part of the combined production catalogue already passed to the shared metered D1 wrapper.
- Added a provider-call-counter regression for empty, NUL-containing and overlength IDs, plus a valid exact lookup.

## Behaviour preserved

The SQL, primary-key equality predicate, explicit one-row limit, result decoding and fallback call order are unchanged. This slice does not migrate the other generic research reads/writes or the four-statement finalisation batch.

## Validation

The new regression is committed. The prior exact-head offline CPU profile, watchdog and writing checks passed before this latest slice. Fresh checks for this new head have not yet completed; no pass is claimed for the new test.

## Safety

No live Cloudflare, production D1, Worker, migration, synthetic heartbeat, challenge replay or public Moltbook action. PR #1611 remains draft and unmerged.
