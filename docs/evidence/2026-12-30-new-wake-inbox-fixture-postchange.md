# New-wake inbox test fixture correction — post-change audit

**Recorded:** 2026-12-30T18:09:07Z UTC
**PR:** #1611
**Change commit:** `074e406ad624717cf27b410c7a250852f9854742`
**Verified test blob:** `4db27ec91bd917a5562fbbde2e29b39edae30733`
**File:** `tests/unit/heartbeat-engine.test.js`

## Change

Changed the saved notification summary's wake slot to the previous :15 wake while the current continuation wake remains :45. The fixture now represents a genuinely new natural wake and should exercise the fresh inbox read.

## Verification

Read the committed test file back from the PR branch and confirmed the previous :15 timestamp. The no-repeat same-wake test remains at :45 and is unchanged. Exact-head CI must still pass.

## Safety

Offline test fixture only. No runtime logic or live production resource changed.
