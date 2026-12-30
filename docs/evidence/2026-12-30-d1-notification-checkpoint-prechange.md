# Notification checkpoint batch — pre-change review

**Recorded:** 2026-12-30T13:45:16.676Z UTC  
**PR:** #1611  
**Reviewed blob:** `2220cf58f5fc8804b2b22d96e4621f28c4a93512`

## Existing behavior

`setNotificationContinuationCheckpoint` atomically upserts two singleton runtime records in a single D1 batch: `notification_page_cursor` and `notification_scan_cursor`. Both statements share one timestamp, bind record type, timestamp twice and serialized payload. The method then checks exactly two results and reads both records back to verify cursor values.

## Planned catalogue conversion

- Add two fixed query IDs with the same exact INSERT/UPSERT SQL.
- Validate the record-type allowlist, timestamp, JSON payload and exact binding count before provider access.
- Submit both statements through `batchAdmitted()` in the existing order.
- Preserve result count/change checks and GET/readback verification.

No other batch or query path is in scope. Notification-expiry batch and remaining repository SQL stay unchanged. No production D1 calls, Cloudflare API calls, migration, deployment, synthetic heartbeat or public Moltbook action.
