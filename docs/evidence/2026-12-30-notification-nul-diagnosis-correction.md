# Correction — notification NUL fixture diagnosis

**Recorded:** 2026-12-30T19:13:03.090Z UTC  
**PR:** #1611  
**Original failing head:** `685757f62e3744506564e00bd020aa138d95df1c`  
**Fixture correction commit:** `7cf17961eca209bfaca720942b40ea2de1f0836d`  
**Reviewed follow-up head:** `a1d9b4b5abba4a5b47142c1675139fda6f6ab28c`

## Corrected finding

The audit note `2026-12-30-runtime-record-id-control-regex-audit` incorrectly attributes the two Source CI failures to an over-escaped production validator.

Direct source-character inspection establishes:
- At the failing head, `validRuntimeRecordId` already contained the correct single-backslash JavaScript range `/[\u0000-\u001f]/u`.
- At the failing head, the affected test fixtures contained two literal backslash characters before `u0000`. They therefore passed printable text rather than a runtime NUL.
- The fixture correction changed those literals to a single JavaScript Unicode escape, which constructs an actual NUL at runtime. The production validator was not changed for this correction.

The failing tests were therefore test-fixture defects, not evidence of a production validator defect. The additional retirement fixture using the same pattern was corrected consistently.

## Validation status

The fixture correction is present on the branch. Exact-head Source CI and the other required workflows must complete successfully before this batch is accepted. No earlier green run is carried forward as proof for a later head.

## Safety boundary

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Production CPU remains unproven until an authorised deployment is observed through natural production heartbeats.
