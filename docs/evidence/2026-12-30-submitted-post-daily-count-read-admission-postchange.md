# Submitted-post daily count read admission — post-change checkpoint

**Recorded:** 2026-12-30T18:49:19.174Z UTC  
**PR:** #1611  
**Reviewed source/test head:** `a0f290da62e6d5864a4398edf8c69ee47d26c60e`

## Change made

The safety-critical daily submitted-post count query now uses the named catalogue entry `heartbeat-submitted-post-attempt-count-read` through `firstAdmitted()`.

The exact SQL aggregation is unchanged. The catalogue validator requires six bindings derived from one real UTC day:
- the day and its next day;
- the same day and next day for the indexed reservation window;
- exact midnight start for the day;
- exact midnight start two days later.

Added provider-boundary tests for a mismatched next-day boundary, a non-canonical timestamp and an impossible calendar date. A positive test confirms the exact valid UTC boundaries are admitted.

## Source readback

The method now calls `firstAdmitted()` with the named query ID and the six values it derives from the validated input date. Existing invalid-start-time and count-integrity handling remains unchanged.

## Validation status

Source and test readback succeeded. This change is **not yet CI-verified** until the latest exact PR head's source CI completes.

## Production boundary

No production D1 access, migration, Cloudflare API call, Worker deployment, Workflow dispatch, schedule change, synthetic heartbeat, challenge replay or public Moltbook action was performed.
