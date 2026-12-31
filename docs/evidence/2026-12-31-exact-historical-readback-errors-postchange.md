# Exact historical readback-recovery failures — post-change audit

**Recorded:** 2026-12-31T04:50:24.266Z UTC  
**Pre-change release head:** `b84acca5e54403cfa4328eaba6f87824f24fee52`

## Change

- Added five identity-specific entries for the 30–31 December failed Workflow instances, each tied to pre-fix Workflow version `48986623-1e17-47c2-87a5-c4cc902e58e3` and the exact ID, schedule, profile, start/end timestamps, RangeError message and step count read from Cloudflare by controlled release runs.
- Each entry references merged fix PR #1649 / commit `b84acca5e54403cfa4328eaba6f87824f24fee52`.
- Added a dedicated regression fixture/test for these five exact instances. It rejects any changed error detail or missing ID.
- The test confirms all five failed runs remain charged at the full 49-step conservative allowance.

## Safety

This is a narrow historical reconciliation, not an exception for an error class. New IDs, changed timestamps, version, profile, trigger, error or step count remain unverified and block release. The failures remain failed; no records are deleted or relabelled successful. The eight-request readback-recovery lane and 49-request total are unchanged.

No production action was performed by this repository change. The controlled release must rerun all normal gates against the exact merged head.
