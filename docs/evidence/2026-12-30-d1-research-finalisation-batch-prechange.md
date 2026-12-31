# Research discovery finalisation batch admission — pre-change record

**Recorded:** 2026-12-30T14:38:04.175Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Pre-change head:** `e4a7527ff5958f77224f143688d0cdf6e985be24`

## Finding

`finalizeDiscussionDiscovery` validates the source checkpoint window, then directly prepares four statements and calls generic `db.batch`: finalisation record upsert, research schedule upsert, source-checkpoint range deletion and discovery-plan deletion. The statements are fixed in source, but the batch does not use the query catalogue and has no atomic pre-provider admission of all four statement bindings.

## Planned change

Add four exact SQL catalogue entries and strict validators. Require the exact four query IDs in the existing statement order. Route the production wrapper through `batchAdmitted`, which validates every statement before the first provider prepare; keep an equivalent local adapter path that validates the full batch before preparing any statement. Add a regression test with a provider prepare counter proving a malformed member rejects the whole batch before any provider call, plus a successful exact-order batch test.

## Safety

No live Cloudflare, production D1, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action is authorised or performed. This is an offline source/test-only change.
