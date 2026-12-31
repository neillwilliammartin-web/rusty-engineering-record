# D1 estimated snapshot mode — owner-approved missing-data policy

**Recorded:** 2026-12-30T22:18:32.067Z UTC  
**PR:** #1611  
**Base head:** `cf83a24092b72093bb5e5bdccff89018235cb6c4`

## Why this change was needed

Cloudflare's documented D1 Insights response does not provide a completeness watermark or a maximum reporting delay. The poller therefore correctly persisted `unverified` snapshots. However, the production Worker requires the D1 governor, and the governor rejected every unverified snapshot, which held natural heartbeats before normal work.

The owner approved using historical measured Rusty data to estimate missing reporting tail/intervals so that missing watermark metadata would not automatically block an otherwise safe release. Actual and estimated values must remain distinct; estimates must never be labelled provider-verified.

## Evidence used

- Post-index observed read window: 51,347 rows read from 2026-12-30 01:15–01:20 UTC (five-minute in-progress window). This is scaled to 30 minutes: 308,082 rows.
- Post-index partial-day write evidence: 18,676 rows written from 00:00–19:51 UTC. This averages to 471 rows per 30 minutes.
- No comparable retired-version D1 daily series was found. No retired figures are fabricated.
- The 2026-12-29 full-day 6,389,923 read total and four extreme pre-index half-hour windows remain historical risk evidence. The old broad recovery query was absent from the 2026-12-30 post-index top-query sample. The old peak is not used as a current tail-rate baseline because it predates that query correction; current measured daily average can still raise the estimate.

## Estimate calculation

- Maximum unobserved tail horizon: 30 minutes = 5-minute Insights window offset + 25-minute snapshot freshness limit.
- Read baseline allowance: `ceil(51,347 × 30m / 5m) × 2 = 616,164` rows.
- Write baseline allowance: `ceil(18,676 × 30m / 19h51m) × 2 = 942` rows.
- For each resource, calculate the current day's measured average rows per 30-minute tail window. Use the larger of that average and the historical baseline, then double it.
- Estimated account-wide usage = measured account-wide usage + tail allowance.
- The 25% working reserve remains: 3.75m reads / 75k writes against the Free hard limits of 5m / 100k.

This is an explicit conservative estimate, not a Cloudflare completeness guarantee or a mathematical upper bound. It is intended to account for a plausible reporting tail while retaining substantial Free-plan headroom. If measured usage or the estimated tail consumes the working ceiling, the governor still denies new D1 work.

## Implementation

- Added one deterministic estimate helper to the D1 governor.
- Fresh legacy `unverified` snapshots with the exact expected reason and null watermark are normalised in memory to `estimated`; no additional production D1 read or migration is needed.
- New poller writes persist `status=estimated`, `completenessStatus=estimated`, null watermark, the formula metadata, measured totals and estimated totals in the existing single snapshot record.
- Governor reservation calculations include the tail allowance; the Workflow per-step guard receives the latest estimated account-wide totals, while local D1 metadata remains strictly measured and unknown metadata still fails closed.
- Missing, stale, regressed, malformed, truncated or unreconciled snapshots remain blocked. No synthetic heartbeat or manual poller dispatch.

## Validation status

Offline regression tests added/updated for legacy unverified normalisation, formula integrity, estimate persistence, and budget use. Exact-head CI is pending.

No live Cloudflare API call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Barry Onions was not touched.


## First validation result and correction — 2026-12-30T22:20:35.842Z UTC

- Full source CI reached the new governor and poller tests. The only reported failure was one older poller assertion still expecting `status=unverified` for an echoed query window without a watermark; the new intended status is `estimated` with null watermark.
- Updated that test and added explicit reservation/budget tests for the estimated tail. The estimate calculation and legacy-unverified normalisation tests passed in the first run.
- Exact-head CI must pass again before this change is accepted.


## Final exact-head validation — 2026-12-30T22:42:38.752Z UTC

- At candidate head `fd2ff69c43da4639f93a4501fdc7cceae842fac5`, full offline CI passed: 2,788 tests, zero failures; all six workflows green.
- Tests cover fresh legacy-unverified normalisation, exact formula integrity, separate measured/estimated totals, reservation tail accounting and blocking when the estimate crosses the 3.75m/75k working ceilings.
- The standalone D1 Free-reserve verifier remains a separate strict/manual check and is not invoked by the controlled Worker deployment workflow. The runtime D1 governor now uses the estimate mode described above.
- No production D1 query/migration/write or Worker deployment was performed for this implementation.
