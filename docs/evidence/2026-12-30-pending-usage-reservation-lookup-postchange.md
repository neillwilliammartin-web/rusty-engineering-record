# Pending usage reservation lookup — post-change evidence

**Recorded:** 2026-12-30T19:11:46.300Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact code-and-test head:** `a4fbdbe5f9d67381ad0e6efafe86686cae2ca13c`

## Change made

The pending-usage-reservation lookup now uses the fixed catalogue query `heartbeat-pending-usage-reservation-for-job-read`. The validator checks exactly two bindings: a valid runtime-record job ID and a restricted bucket identifier. The repository now calls `allAdmitted()`, preserving the 2,000-row open-reservation window, newest-first ordering and two-row ambiguity detection.

## Regression added

The repository-level provider-boundary test checks that a real NUL-containing job ID and an invalid bucket name are rejected before provider `prepare()`. A valid bounded lookup is then confirmed to prepare exactly once and return the existing not-found result.

The test fixture was corrected from a printable backslash-u sequence to a real JavaScript NUL escape. No production validation rule was weakened.

## Validation status

No CI result is claimed for this exact head yet. Run and inspect the required checks against this exact SHA before treating the change as test-passed.

Other generic D1 reads and writes remain, and the ordinary metered `prepare(sql)` surface is still exposed. Universal D1 pre-execution admission remains a release blocker.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Offline CPU profiling is not Cloudflare production CPU evidence. Production CPU acceptance still requires an authorised deployment and natural production heartbeats.
