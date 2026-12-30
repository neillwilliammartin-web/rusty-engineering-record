# Heartbeat-event fixed bulk SQL admission — pre-change test audit

**Recorded:** 2026-12-30T19:28:54.600Z UTC  
**PR:** #1611  
**Reviewed source:** `7aa37c91e3c7d570836f788368c66e68ac141e2c`

## Finding

The live heartbeat-event write uses the fixed JSON bulk-insert query and the `heartbeat-events-bulk-insert` catalogue ID. Existing provider-boundary coverage tests the admitted-ID entry point, including malformed JSON, unsafe IDs, invalid timestamps, payload identity mismatch and more than 18 events.

The metered wrapper also supports ordinary `prepare(sql).bind(...)` by matching exact SQL against the catalogue before provider prepare. Existing generic tests cover this behaviour, but the live heartbeat-event SQL does not yet have a direct regression proving its exact SQL text is accepted by ordinary prepare and an altered SQL shape is rejected.

## Planned test-only change

Extend the existing heartbeat-event bulk-insert test to cover:
- the exact fixed SQL through ordinary `prepare(sql).bind(payload)`;
- rejection of a modified SQL shape before provider prepare;
- unchanged admitted-ID behaviour.

No production SQL or repository behaviour is intended to change. No live Cloudflare call, production D1 query/migration, Worker deployment, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
