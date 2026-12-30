# Submitted-post daily count read admission — pre-change audit

**Recorded:** 2026-12-30T18:48:57.564Z UTC  
**PR:** #1611  
**Reviewed head:** `d63ebe760fbf59e021083229a98fa8a331f50131`

## Finding

`getSubmittedPostAttemptCountForUtcDate()` still executes its daily submitted-post count query through generic `firstBounded()`. This query is safety-critical: it counts started/receipt-saved/readback-saved post submissions, validates their saved start timestamps, and detects invalid or next-day records before the daily post cap is trusted.

The query has one fixed SQL shape and six date bindings derived from a strictly validated UTC day. The current aggregation, union source windows, invalid-timestamp detection and count interpretation must remain unchanged.

## Planned correction

- Register the exact count SQL as a named catalogue entry.
- Validate all six bindings against one real UTC date and its exact next-day / after-next-day boundaries.
- Replace generic `firstBounded()` with `firstAdmitted()`.
- Add provider-boundary tests rejecting mismatched day boundaries and malformed dates before provider `prepare()`.

No count logic, daily cap, public action, submission state or recovery policy change. No production D1, Cloudflare, Worker, Workflow or Moltbook action.
