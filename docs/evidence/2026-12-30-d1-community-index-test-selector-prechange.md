# Community idempotency index test selector — pre-change record

**Recorded:** 2026-12-30T14:26:09.804Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Failure evidence

The full offline suite and fast PR feedback both fail the same assertion in `tests/research/d1-community-action-budget.test.js` (large-history composite-index test). The test selects a recorded query using the substring `FROM rusty_community_action_reservations WHERE idempotency_key = ?`. After the conditional INSERT's `NOT EXISTS` subquery, that substring also occurs inside the INSERT SQL, which binds 19 values. The test therefore selects the INSERT instead of the earlier exact SELECT lookup, then incorrectly expects one bind value.

The production lookup remains a separate exact SELECT with one idempotency-key bind. The evidence points to an ambiguous test query selector, not a production SQL or binding defect.

## Intended correction

Narrow the test selector to the exact SELECT statement shape (leading SELECT and the idempotency-key equality), then retain the one-key binding assertion and SQLite primary-key query-plan assertion. No production SQL change is intended.

## Safety

Source/test-only correction. No live Cloudflare, production D1, Worker, migration, synthetic heartbeat, challenge replay or public Moltbook action.
