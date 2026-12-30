# Deferred research retry claim — pre-change audit

**Recorded:** 2026-12-30T17:21:46.832Z UTC  
**Reviewed head:** `9821eb5e309552a4f1286c8739c742f69dfd95d9`

## Existing behaviour

`claimDeferredResearchRecordRetry(record)` validates a durable record identity and request heartbeat ID, then performs a generic D1 UPDATE. Its predicates require the matching record ID, current status `deferred`, and a stored requestHeartbeatId different from the new requestHeartbeatId. It updates the timestamp and payload, then either returns the saved record or reads/decodes the current row when no update occurred. Cache updates and the frozen return shape must remain unchanged.

## Planned change

Move the exact UPDATE to a dedicated catalogue entry using `prepareAdmitted`. Validate four bindings before provider preparation: timestamp, JSON payload identity and deferred status, safe bounded record ID, and non-empty bounded request heartbeat ID. Preserve the existing SQL and cache/readback behaviour. Add a fake-provider boundary regression test.

## Safety

Source-only change. No live D1, Worker, Cloudflare, Moltbook or synthetic heartbeat activity.
