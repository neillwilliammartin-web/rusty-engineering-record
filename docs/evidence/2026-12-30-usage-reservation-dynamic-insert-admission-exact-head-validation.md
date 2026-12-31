# Usage-reservation admission — exact-head validation addendum

**Recorded:** 2026-12-30T19:27:01.538Z UTC  
**PR:** #1611  
**Exact head:** `efab9f3b73c4fdb03ba0fb48ba92c4a9eea5b230`

This addendum updates the validation state of the earlier dynamic usage-reservation insert post-change record.

## Exact-head workflows

- Candidate offline CPU profile: success (run `52823088363`; artifact `18269489674`).
- Independent Cron wake watchdog: success (run `52823088304`).
- First-pass writing regression: success (run `52823088378`).
- Rusty source CI: cancelled (run `52823088335`).
- Rusty fast PR feedback: cancelled (run `52823088357`).

The cancelled source CI run had no job records. A retry request was rejected by GitHub with HTTP 403 because the run cannot be retried. Source CI and fast PR feedback therefore remain unverified for this exact head and are not counted as passing.

## D1 repository call-site recheck

A fresh scan of `src/persistence/d1-heartbeat-repository.js` at this exact head found no remaining direct calls matching the generic `all()`, `run()` or `firstBounded()` helper patterns. This is a source scan, not proof that every provider surface or every other repository is fully admitted. Continue the wider D1 audit before claiming universal admission.

## CPU boundary

The offline artifact contains 46 isolated Node test profiles. It is not a Cloudflare CPU measurement and does not prove the live Worker meets the under-10-ms acceptance threshold. That question remains open until an authorised production deployment and natural Cron plus direct Workflow-step measurements.

No live Cloudflare request, production D1 query/migration, Worker deployment, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed. PR #1611 remains draft, open, unmerged and undeployed.
