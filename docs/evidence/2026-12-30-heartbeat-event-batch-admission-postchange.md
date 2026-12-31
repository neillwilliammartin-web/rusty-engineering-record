# Batched heartbeat event insert admission — post-change evidence

**Recorded:** 2026-12-30T19:25:37.411Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `efab9f3b73c4fdb03ba0fb48ba92c4a9eea5b230`

## Change verified

`recordHeartbeatEvents(events)` now writes each chunk through the fixed catalogue query `heartbeat-events-bulk-insert` and `runAdmitted()`. The SQL uses one JSON-array binding and `json_each(?)` to insert the event rows. The existing 18-event chunk size, idempotent `ON CONFLICT DO NOTHING`, 90-ID readback chunks, exact saved-event comparison and cache update are preserved.

The validator checks:
- one JSON-array binding and a total serialized payload ceiling;
- 1–18 event descriptors;
- safe event and heartbeat IDs;
- valid event timestamps;
- object-shaped serialized event payloads;
- exact ID, heartbeat ID and timestamp identity between descriptor and stored payload;
- non-empty event type.

## Regression coverage

Provider-boundary tests reject malformed JSON, a real NUL-containing event ID, invalid timestamps, payload identity mismatch and 19-event batches before provider prepare. A valid batch prepares exactly once.

## Remaining D1 audit

The dynamic due-job selector variants and usage-reservation insert have now been moved behind catalogue IDs, alongside the previously admitted reads/writes. The remaining review must verify the shared metered ordinary-`prepare(sql)` gate against every production query shape and ensure no repository path still bypasses the catalogue. The only known direct generic path after this change is the batched event insert that has now been converted; re-run the repository-wide scan against the latest head before claiming universal admission.

## Validation boundary

No CI result is claimed for this exact head until its workflow runs finish. No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

Offline CPU profiling is not Cloudflare production CPU evidence. Production CPU acceptance still requires an authorised deployment and natural production heartbeats. PR #1611 remains draft and undeployed.
