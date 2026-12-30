# Research profile natural-slot alignment — pre-change audit

**Recorded:** 2026-12-30T18:06:45Z UTC
**PR:** #1611
**Reviewed branch source blob:** `95bb9fd58b5a4973fc7de868fc317435ad6fe3ef`
**Files:** `src/application/heartbeat-engine.js`, `tests/unit/heartbeat-engine.test.js`

## Finding

The canonical Worker schedule is Profile A at :15 UTC and Profile B at :45 UTC. The main heartbeat entrypoint validates that mapping, but the research-cycle fallback still maps :10 to A and :40 to B. Explicit research-phase tests that omit `workProfile` therefore resolve to `all` instead of their scheduled A/B profile.

The heartbeat-engine tests also contain stale schedule fixtures: one expects Profile A at :45, and a continuation test supplies Profile B at :15 while recording Profile A as already completed. Those fixtures contradict the canonical mapping. One clock test moves its simulated finish time backwards from :15:47 to :11:27 while asserting that the earlier time should be used; the production clock refresh deliberately keeps the later observed time, so the fixture is not a valid forward-progress scenario.

## Planned correction

1. Align only the research fallback mapping to :15 => A and :45 => B.
2. Correct research test fixtures to use the natural slot matching the intended profile and ensure simulated finish time advances rather than moves backwards.
3. Preserve the production Worker schedule :15/:45 and the separate account-wide usage poller schedule :10/:40.
4. Do not change profile quotas, research allowances, public action limits, or production resources.

## Safety

Offline source and test correction only. No live Cloudflare calls, production database access, deployment, heartbeat, or public Moltbook action.
