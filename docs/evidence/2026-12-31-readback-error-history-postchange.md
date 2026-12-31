# Five verified readback-recovery failures — post-change audit

**Recorded:** 2026-12-31T04:49:30Z UTC  
**Branch:** `fix/rusty-exact-readback-error-history-20261231`  
**Pre-change head:** `5da98a7b6c0b4f8972335bbf28bf004cbc41a496`

## Change

- Added exactly five identity-specific historical records for the five Cloudflare details re-read by controlled release runs 52902416794 and 52903604236.
- Each record matches the exact ID, old Workflow version `48986623-1e17-47c2-87a5-c4cc902e58e3`, scheduled time, profile, start/end, `RangeError`, exact message and step count.
- Each record links to the merged root-cause repair commit `b84acca5e54403cfa4328eaba6f87824f24fee52` (PR #1649), which preserves the `notSent` budget signal through both readback catches.
- Added exact fixture tests for all five incidents. Tests reject a changed error message, changed version, or missing verification of any one ID.
- The existing historical verifier is unchanged. Failed instances still consume the full 49-step conservative allowance each. The 8-request readback-recovery lane and 49-request per-Workflow ceiling are unchanged.

## Safety

No generic error-message exception, status-based blanket skip or historical wildcard was added. Any extra errored ID or any mismatch in identity, version, profile, timestamps, status, error, step count, trigger source or failed-step set remains fail-closed. No production API, D1 operation/migration, Workflow dispatch, heartbeat, public Moltbook action, Worker upload or traffic change occurred.
