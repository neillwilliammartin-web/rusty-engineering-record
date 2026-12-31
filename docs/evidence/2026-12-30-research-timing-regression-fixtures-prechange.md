# Research timing regression fixture corrections — pre-change audit

**Recorded:** 2026-12-30T18:07:44Z UTC
**PR:** #1611
**Branch:** `fix/rusty-d1-governor-20261230`
**Reviewed test blob:** `9c8789169babce925eeffc14832988f7558266b9`
**File:** `tests/unit/heartbeat-engine.test.js`

## Finding

The exact-head offline CPU-profile run now reaches the full heartbeat-engine regression set, but reports six failures. The production research fallback has since been aligned to the canonical :15 => Profile A / :45 => Profile B mapping, and the first scheduled-action fixture has already been corrected to :15. Two remaining fixtures are inconsistent with the intended behavior:

- The continuation test labels its wake Profile B and marks Profile A completed, but supplies a :15 wake slot. It must use :45 for the Profile B wake and update its matching notification wake-slot fixture.
- The live-finish-time test starts at :15:47 but moves its fake clock backwards to :11:27, while production clock refresh intentionally does not move backwards. The simulated finish should be later than the start so the test actually verifies use of the finish time.

## Planned correction

Change only those test timestamps to a forward-moving :15:47 -> :16:27 scenario and a Profile B continuation at :45. Preserve production timing and all runtime policies.

## Safety

Offline test-fixture correction only. No live Cloudflare calls, production database access, deployment, heartbeat, or public Moltbook action.
