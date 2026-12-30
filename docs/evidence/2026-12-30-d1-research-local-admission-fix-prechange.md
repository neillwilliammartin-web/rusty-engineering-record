# Research local catalogue adapter correction — pre-change record

**Recorded:** 2026-12-30T14:11:57.936Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Failure evidence

The offline CPU profile's full-heartbeat/fake-D1 stage failed two existing checkpoint finalisation/deletion tests. The stack trace points to `src/research/d1-research-repository.js` local `prepareAdmitted`: it treats `createD1QueryCatalogue().admit()` as an object with `sql` and `values`, but the catalogue contract returns the admitted SQL string. The production metered wrapper uses that string contract correctly.

## Intended correction

Use the returned SQL string directly and preserve the already validated binding array for `db.prepare(...).bind(...values)`. Re-run exact-head checks; do not claim the previous failed workflow as a pass.

## Safety

Source-only candidate correction. No production D1, Cloudflare, Worker, migration, synthetic heartbeat, challenge replay or public Moltbook action.
