# Research checkpoint cleanup query bound

**Pre-change audit:** 2026-12-30T05:50:35Z UTC  
**Candidate:** PR #1611. Offline CPU profile on commit `ac279382e62ad875ce182f78b7cbb2e625b89c2b` passed; source CI still requires a fresh exact-head run.

## Evidence read

- `src/research/d1-research-repository.js`, `finalizeDiscussionDiscovery()` and `deleteDiscussionDiscoveryCheckpoints()`.
- `tests/research/d1-research-repository.test.js` and its in-memory SQLite fixture.
- `migrations/0001` onward: `rusty_research_records.id` is the primary key.

## Pre-change finding

Both checkpoint cleanup paths filtered source rows with `substr(id, 1, ?) = ?`. Applying a function to the primary-key column prevents a direct primary-key range lookup and can scan the entire research-record table. The query also had no candidate sentinel.

## Planned correction

Use the deterministic source ID prefix as a primary-key range: `id >= prefix AND id < prefix || U+FFFF`. Read at most 2,001 matching IDs first; if the sentinel exists, fail closed without deleting anything. Otherwise delete the source range and the exact plan ID separately. Apply the same preflight to finalization before its atomic record/schedule/cleanup batch. Add an EXPLAIN regression proving primary-key range access, a normal deletion test preserving adjacent prefixes, and an overflow test proving no partial cleanup.

No schema migration is needed. The 2,000-row maximum is a conservative cap above the configured discussion candidate window; the 2,001st row is only an overflow sentinel.


## Post-change evidence — 2026-12-30T05:51:59Z UTC

- Replaced both `substr(id,...)` cleanup predicates with primary-key prefix ranges (`id >= prefix AND id < prefix + U+FFFF`) and separate exact plan-ID deletes.
- Added a 2,001-row preflight sentinel before both `deleteDiscussionDiscoveryCheckpoints()` and `completeDiscussionDiscovery()`. Overflow throws before any deletion, finalization record or schedule update.
- Finalization retains its atomic D1 batch across record write, schedule update, source cleanup and plan cleanup.
- Added offline tests for adjacent-prefix preservation, primary-key EXPLAIN, 2,001-row fail-closed behavior, and atomic finalization.
- Source commit: `1b030878216cfbe353851acf060505a207e74472`; tests: `2a8be4e1965105889ebae9a55946c7f7c411eb84` and `63155ebb1b1a9c9aa76813de559b01365fadbad7`.
- Exact-head CI is pending. No production D1 operation or migration occurred.


## Query-plan refinement — 2026-12-30T05:52:55Z UTC

The first offline EXPLAIN showed SQLite preferring the existing `(kind, created_at, id)` index when the redundant `kind` predicate was present, so it did not prove the ID range was used. The source ID prefix is exclusive to `discussion-source:${heartbeatId}:${sourceId}` records; the plan ID uses a separate `discussion-source-plan:` prefix. Removed the redundant kind predicate from the bounded candidate read and source-range deletes. A local SQLite check then selected `sqlite_autoindex_rusty_research_records_1 (id>? AND id<?)`. Updated the regression to require a covering/primary-key index and explicit ID range. Commits: `b837ef2192e9f7d2af5366d60c1a5526cf289259`, `bfe5d87e473474d401272c4744b0a0ced5c832ea`, binding correction `ce9ecc7f888de3fc885b39aaa08ae36acb30049b`. Exact-head CI remains pending.
