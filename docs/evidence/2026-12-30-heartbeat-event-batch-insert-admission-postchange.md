# Heartbeat-event batch insert admission — post-change record

**Recorded:** 2026-12-30T19:23:20.464Z UTC  
**PR:** #1611  
**Code-bearing commit:** `67befb2772643ba5c033cf8a62a8c51933b01e09`

## Change

- Registered exact SQL and binding validators for every multi-row heartbeat-event INSERT shape from 1 through 18 events.
- Each event group is validated against the existing single-event validator: safe event ID, safe heartbeat ID, valid matching timestamps, JSON-object payload and payload identity.
- The existing batch writer still uses 18-event chunks, a maximum 100-event method input, and `ON CONFLICT(record_type,record_id) DO NOTHING`.
- The batch readback continues to use the fixed `json_each(?)` admitted read.
- Added provider-boundary tests for a NUL-containing ID, unsupported 19-tuple SQL, and valid 1-row/18-row SQL shapes.

The existing writer call remains unchanged; the production metered wrapper now defers provider prepare until exact SQL and the complete binding array are admitted.

## Validation state

The change is committed. Exact-head Source CI and the other required workflows must be fetched after they complete. No passing result is claimed here.

## Remaining direct generic calls

The remaining direct helper calls in the heartbeat repository are the three dynamic due-job fresh/recovery selector variants and the configuration-dependent usage-reservation INSERT. These are still expected to fail closed at the production exact-SQL admission boundary until their exact SQL shapes and bindings are registered.

## Production CPU and release

This change is not a production CPU test. Actual CPU effectiveness must be determined after an authorised Worker deployment, using natural production Cron and direct Workflow-step CPU observations. No live Cloudflare call, production D1 access, Worker deployment, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
