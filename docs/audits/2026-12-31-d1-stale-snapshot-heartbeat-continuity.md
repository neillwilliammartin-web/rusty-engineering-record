# D1 stale-snapshot heartbeat continuity investigation

**Audit time:** 2026-12-31T11:00:00Z (UTC; investigation checkpoint; exact wall-clock time to be confirmed before any later release action)
**Candidate branch:** `fix/d1-stale-snapshot-heartbeat-continuity`
**Base:** `rusty-production-release-20261211` at `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`
**Production changes:** None. No heartbeat, Workflow, D1 data, KV, or public Moltbook actions were invoked.

## Evidence reviewed

- `src/persistence/d1-daily-governor.js`: snapshot validation rejects snapshots when retrieval age or reporting-window age exceeds 35 minutes. The existing estimate uses a fixed 40-minute tail (five-minute Insights offset plus 35-minute maximum age), so it cannot safely cover an older snapshot gap.
- `src/worker/index.js`: `readOperationModePreflight` calls `reserveHeartbeat`; any `D1DailyGovernorError` becomes a `d1-budget-deferred` preflight skip.
- `src/worker/scheduled-handler.js`: a preflight skip returns immediately with zero steps and zero public writes. The required Workflow is not started.
- `src/worker/research-workflow-instance.js`: the Workflow requires a confirmed D1 reservation before runtime construction and rechecks account-wide usage before metered steps.
- `tests/persistence/d1-daily-governor.test.js` and `tests/worker/index.test.js`: existing coverage enforces freshness, account-wide accounting, reservations, and fail-closed behaviour.
- Existing production evidence established that the 09:40 UTC reconciliation workflow was delayed until 09:51:48 UTC, leaving the 08:53:40 UTC snapshot stale at the 09:45 UTC heartbeat.

## Accounting decision

Rusty is the only person with access, but the Cloudflare D1 allowance is account-wide, not per-person. The estimate must not add a fictitious allowance for other users. It must continue to include all measured D1 databases in this account, because all of them consume the same account-wide quota. No other-database counter may be silently set to zero.

## Required design

1. Read the newest persisted snapshot without discarding it solely because it is older than the normal freshness window.
2. Reject missing, malformed, regressed, future-dated, or incomplete snapshots.
3. For a stale-but-valid snapshot, extend the conservative tail estimate across the entire interval from the reporting-window end to the current decision time, using the established observed/baseline rate method and its conservative multiplier. Bound maximum fallback age explicitly.
4. Admit D1 work only when the adjusted account-wide estimate, all pending/unknown reservations, and the complete new heartbeat reservation remain below the existing 75% working ceilings. Preserve the 25% reserve and every existing per-step/preflight/settlement limit.
5. If D1 admission is not safe, do not launch the D1-dependent research Workflow without a reservation. Investigate a truly D1-independent heartbeat-status path; it must not claim research or public activity succeeded.
6. Expose snapshot mode, age, estimated tail, and remaining safety margin in content-free status evidence.
7. Add deterministic tests for fresh, stale-within-bound, over-age, malformed, regressed, insufficient-headroom, and no-reservation status-only cases.

## Guardrails

- Do not weaken the stale/regression/integrity checks, CAS reservation model, in-flight protection, quota ceilings, or public-action limits.
- No synthetic/manual heartbeat, manual Workflow dispatch, production restart/pause, D1/KV writes, migrations, or public action replay.
- £0 budget; Cloudflare Free only; Gemma 4 26B remains unchanged.
- This audit entry records investigation and design intent only. No implementation or tests are claimed.
