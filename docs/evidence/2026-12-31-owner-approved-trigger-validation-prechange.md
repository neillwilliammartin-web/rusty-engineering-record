# Owner-approved trigger validation — pre-change audit

**Recorded:** 2026-12-31T04:40Z UTC  
**Prior PR:** #1647 (same approved patch; no new CI run attached to the reused commit SHA).

GitHub Actions did not create a fresh PR workflow run for PR #1647 because its head reused the exact commit SHA already associated with the earlier PR attempt. Do not merge based on stale checks: those checks were against the prior title and correctly failed the protected workflow owner-approval assertion.

Decision: create a new, uniquely identified commit with no runtime behavior change and open a single replacement PR carrying the explicit owner-approved title marker. This is to obtain fresh Source CI evidence against the approved PR event. The previously opened PR will be closed to retain one open candidate. No release gate is relaxed.
