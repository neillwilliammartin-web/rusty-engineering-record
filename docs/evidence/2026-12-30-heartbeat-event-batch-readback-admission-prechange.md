# Heartbeat-event batch readback admission — pre-change audit

**Recorded:** 2026-12-30T19:18:55.517Z UTC  
**PR:** #1611  
**Reviewed head:** `651faa3f7b99c53a33ef59233358ac18c95120f7`

## Finding

`recordHeartbeatEvents()` writes events in bounded 18-row batches, then confirms the saved records with a generic `all(sql, ...values)` query. The readback query is built by interpolating a placeholder count into an otherwise fixed SELECT. Each readback batch is at most 90 event IDs.

This is a provider-admission bypass even though the IDs originate from validated event objects and the readback is bounded.

## Planned correction

- Replace the variable-placeholder query with one fixed SQL template using `json_each(?)`.
- Validate the JSON-encoded ID array as at most 90 safe runtime-record IDs and cap its serialized size.
- Route readback through `allAdmitted()`, retaining 90-ID chunks, exact saved-row comparison, duplicate rejection and idempotent batch insert behaviour.
- Add a provider-boundary regression for malformed JSON/IDs and valid bounded lookup.

The batched INSERT still uses generated multi-row SQL and remains a separate write-admission item. This patch does not close the remaining generic job-candidate, usage-reservation insert or comment-usage query paths.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
