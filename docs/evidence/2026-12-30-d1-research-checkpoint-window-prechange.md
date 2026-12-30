# Research checkpoint window admission — pre-change record

**Recorded:** 2026-12-30T14:10:08.386Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Scope

The research repository's `assertDiscussionCheckpointCandidateWindow(prefix, upperBound)` reads checkpoint IDs from `rusty_research_records` using a primary-key range and a fixed 2,001-row sentinel. It is called before both discussion-discovery finalisation and checkpoint deletion.

## Observed behaviour

- SQL is a fixed primary-key range: `id >= ? AND id < ?`, with `LIMIT 2001`.
- The caller builds a bounded `discussion-source:<heartbeatId>:` prefix and an upper bound formed by appending U+FFFF.
- More than 2,000 candidates fails closed before cleanup/finalisation proceeds.
- The statement currently uses the generic `all(sql, ...values)` helper, so it is metered but not admitted by the closed query catalogue before provider prepare.

## Intended change

Introduce one exact catalogue entry for this range query, validate the exact prefix/upper-bound relationship and safe bounded heartbeat identity, and route the helper through `prepareAdmitted(...).all()`. Wire the entry into the same combined production catalogue used by the metered D1 wrapper. Add a provider-call-counter regression proving malformed bounds are rejected before provider prepare.

## Safety

Source-only candidate work. No production D1, Cloudflare, Worker, migration, synthetic heartbeat, challenge replay or public Moltbook action. No CI result is claimed for this change.
