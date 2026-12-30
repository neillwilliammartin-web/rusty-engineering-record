# Public-action recovery list reads — pre-change audit

**Recorded:** 2026-12-30T18:47:49.712Z UTC  
**PR:** #1611  
**Reviewed head:** `f6161918bf91ccc067471bedfc314cf4099cd6db`

## Finding

Two public-action reconciliation reads remain on generic SQL helpers:

- `listPendingPublicActionSubmissions(limit, at)`: fixed SQL with one valid timestamp and one output limit (1–50), over an existing 2,000-row indexed candidate window.
- `listPublicActionStatesForJobs(jobIds)`: chunks up to 500 unique safe job IDs into batches of at most 90 and reads the latest action intent plus optional outcome for each job.

Both reads affect safe reconciliation of public submissions. Their current candidate window, ordering, and caller caps must remain unchanged.

## Planned correction

- Register the pending-submission SQL as a fixed catalogue entry, validating timestamp and output limit.
- Replace dynamic ID placeholders in the action-state lookup with a fixed JSON-array `json_each(?)` query and validate 1–90 safe IDs.
- Route both reads through `allAdmitted()`.
- Add provider-boundary tests for malformed timestamp, invalid limits, malformed JSON, over-limit ID arrays and embedded control characters.

No public action, submission retry, state transition, candidate-window change, or recovery-policy change. No production D1, Cloudflare, Worker, Workflow or Moltbook action.
