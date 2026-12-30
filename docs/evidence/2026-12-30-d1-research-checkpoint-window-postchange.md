# Research checkpoint window admission — post-change record

**Recorded:** 2026-12-30T14:10:59.213Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Changes made

- Added the exact `research-discussion-checkpoint-window` catalogue entry for the primary-key range query, retaining the fixed 2,001-row sentinel.
- Binding validation requires exactly two strings, a bounded `discussion-source:<heartbeatId>:` prefix, a non-empty heartbeat ID no longer than 128 characters without control characters, and the exact U+FFFF upper-bound suffix.
- Routed the shared checkpoint-window helper through `prepareAdmitted(...).all()`. Both discovery finalisation and checkpoint deletion therefore use the same admitted query before their subsequent operations.
- Added a regression using a provider prepare-call counter: mismatched and malformed upper bounds are rejected with zero provider prepares; the exact range is admitted.

## Runtime wiring

The research catalogue entry is included in the combined heartbeat/community catalogue passed to the production metered D1 wrapper. The research repository delegates to the wrapper's `prepareAdmitted` method in the standard runtime. Direct test adapters use the same local catalogue admission before preparing exact SQL.

## Behaviour preserved

The SQL primary-key range, 2,001-row sentinel, 2,000-row overflow threshold, error name and call ordering are unchanged. This is a bounded-read admission slice only; other research repository reads, writes and the four-statement finalisation batch remain unconverted.

## Validation and safety

The regression has been added but has not yet been executed in an exact-head CI run. No test or CI pass is claimed. No production D1, Cloudflare, Worker, migration, synthetic heartbeat, challenge replay or public Moltbook action occurred. PR #1611 remains draft and unmerged.
