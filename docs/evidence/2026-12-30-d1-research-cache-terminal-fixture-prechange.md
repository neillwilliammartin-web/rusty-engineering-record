# Research cache test fixture mismatch — pre-fix audit

**Recorded:** 2026-12-30T17:42:17.127Z UTC  
**Affected head:** `1414a93449d02fcf47205804d902c5d8d9a277ab`

The CPU profile exposed a second test path for `updateClaimedResearchRecord`. Its fixture spread the claimed record into a terminal `completed` payload without clearing `claimToken`, `claimedBy`, and `claimExpiresAt`. The production transition helper explicitly clears those fields for terminal states. The strict validator correctly rejects the fixture because it is not a valid terminal payload.

Correction: update the test fixture to represent the actual terminal transition by setting all three claim fields to null. Do not relax the validator or change the SQL compare-and-swap predicate. Source/test-only; no live services touched.
