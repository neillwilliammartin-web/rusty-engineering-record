## Durable Object analytics correction — 2027-01-01T15:46:00Z UTC

The earlier statement below that the account Analytics GraphQL endpoint returned an authorization error is superseded. Read-only GraphQL introspection and account analytics queries succeeded through the connected Cloudflare API session.

Cloudflare's Durable Objects metrics schema includes distinct datasets for invocations, periodic usage, SQL storage and storage. The 2027-01-01 account query returned:

- **SQL storage:** nine `durableObjectsSqlStorageGroups` records, one for each of the nine inventoried Rusty namespaces. Daily `max.storedBytes` totals **47,702,016 bytes (45.49 MiB)**, about 0.89% of the documented 5 GiB Free SQLite storage limit.
- **Invocations:** 94 `durableObjectsInvocationsAdaptiveGroups` records, dated 2–8 December only.
- **Periodic usage:** 94 `durableObjectsPeriodicGroups` records, dated 2–8 December only. These include duration, CPU, rows read/written and subrequests.
- **SQL storage history:** 274 records, with daily data through 1 January.

There are no invocation or periodic usage records from 9 December through 1 January. This absence is not proof of zero use or a billing completeness watermark. The storage observation is current analytics evidence, not a billing ledger.

**Corrected gate:** SQL storage is now measured at the analytics level; request count, GB-seconds/duration, SQLite rows read and rows written still lack current-period records. Do not claim overall account-wide Durable Object headroom or enable the production binding. The 25% reserve remains mandatory.

Cloudflare documentation:
- https://developers.cloudflare.com/durable-objects/observability/metrics-and-analytics/
- https://developers.cloudflare.com/durable-objects/platform/pricing/

---

# 1 January 2027 — Workflow, AI, Durable Objects and dependency reconciliation

**Evidence time:** 2027-01-01T15:52:31.838Z UTC  
**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`  
**Code head at review:** `33c735fc4ff463af46fc3f77574107e705a460a7`

## Workflow inventory — read-only Cloudflare API

The research Workflow resource is `rusty-research-workflow`, bound to `rusty-moltbook-live` and class `RustyResearchWorkflow`.

- Resource-level aggregate reports 35 errored and 52 complete, with zero queued, running, paused, waiting, terminated, unknown, waitingForPause or rollingBack instances.
- At 15:40Z, the retained instance list contained 80 instances (28 errored / 52 complete). At 15:52:31Z, it contained 79 (27 errored / 52 complete); the errored-only endpoint independently returned 27 IDs, with no cursor.
- The 29 Dec 15:45:48Z error `rusty-online-20261229154500000` disappeared from the retained list between those snapshots as it crossed the three-day Free retention boundary. The aggregate remains 35 errored / 52 complete, so the aggregate-only historical count grew from seven to eight without a new failure. This directly demonstrates the aggregate/detail retention difference.
- All 27 currently retained errored IDs match exact immutable allowlist entries; no unmatched ID. The eight aggregate-only historical errors have no retained details; only the one observed expiry is individually identified. No Workflow was restarted, resumed, terminated, deleted or otherwise changed.
- The diagnostics Workflow `rusty-diagnostics-workflow-20261125` has zero instances.
- The oldest currently retained instance is `rusty-online-20261229161500000`, created 2026-12-29 16:15:49Z.

### Classification of the 28 retained errored instances

| Root cause | Count | IDs |
|---|---:|---|
| D1 Free daily row-read limit before account-wide governor | 17 | `rusty-online-20261229154500000` through `rusty-online-20261229234500000`, every :15/:45 slot |
| Old RPC receiver did not implement `bind` | 1 | `rusty-online-20261230001500000` |
| Readback-recovery request-budget lane exhausted | 5 | `rusty-online-20261230164500000`, `rusty-online-20261230184500000`, `rusty-online-20261230214500000`, `rusty-online-20261231014500000`, `rusty-online-20261231041500000` |
| D1 governor initialization deferral classification | 4 | `rusty-online-20261231054500000`, `rusty-online-20261231064500000`, `rusty-online-20261231081500000`, `rusty-online-20261231091500000` |
| Research record upsert cost bound under-reserved | 1 | `rusty-online-20261231101500000` |

All 28 exact instance details were read. The first 27 IDs were already in the narrow historical allowlist. The 10:15 incident has now been added as an identity-specific record with exact version, timestamps, profile, top-level error and all three failed step names/error identities. The candidate verifier test rejects changed or additional failed steps. It remains fully charged at 49 steps.

The 10:15 incident was caused by `research-record-upsert` reporting 2 reads / 4 writes against a 1 read / 7 write bound. Candidate policy is 2 reads / 7 writes and has a targeted regression assertion. This is a source correction only; it has not been live-proven.

### Seven-count aggregate discrepancy — still open

The resource-level count says 35 errored, while the full retained instance list and errored-only list each return 28. The difference is seven.

Cloudflare documents a three-day finished-instance retention default/limit on Workers Free. The oldest currently listed instance is almost exactly three days old. Expiry is a plausible explanation for the missing seven details, but the exact seven identities cannot be recovered from the current API list. The checker must not silently treat the difference as reconciled or widen the allowlist. This remains a release blocker until an exact evidence-based reconciliation is implemented.

Cloudflare documentation: https://developers.cloudflare.com/workflows/build/workers-api/ (default retention); https://developers.cloudflare.com/workflows/reference/limits/ (Free retention limit).

## AI reservation boundary — source reconciliation

- `AI_DAILY_INVOCATION_LIMIT` is **189**.
- The configured `AI_DAILY_WORKLOAD` sums to **189**; source comment and tests require equality.
- The per-UTC-day AI invocation counter is monotonic and increments in the same D1 admission batch as the shared reservation counter, before provider invocation.
- Settlement, zero-Neuron settlement, release, timeout and provider failure do not refund the invocation.
- The broader shared usage-reservation attempt ceiling remains 1,000/day across all buckets; it is separate from the 189 AI-only cap.
- AI provider calls route through the accounted writing service or accounted challenge runner; the AI-writing service owns the provider call. Exact-head Source CI must still pass the full workload/replay and all-callsite regressions.
- No production AI invocation was made. Actual live Workers AI Neuron consumption remains unproven; source arithmetic is not provider usage evidence.

## Durable Objects — namespace inventory and headroom gap

- Nine Durable Object namespaces/classes were inventoried; all are Rusty-related. No unrelated namespace was identified and none was deleted.
- Class slots: 9 of 100 Free-plan classes, leaving 91 class slots.
- Object counts in namespaces do not establish request, storage or row-usage headroom.
- Current Cloudflare docs publish Free-plan limits of 100,000 DO requests/day, 5 million SQLite rows read/day, 100,000 rows written/day and 5 GB total SQLite storage.
- The account Analytics GraphQL endpoint returned an authorization error for the account. Without the Durable Objects Analytics datasets, current request/storage totals cannot be established. No zero-use assumption is made.

Cloudflare documentation: https://developers.cloudflare.com/durable-objects/observability/metrics-and-analytics/ and https://developers.cloudflare.com/durable-objects/platform/pricing/.

## Dependency advisory triage

Exact locked versions in `package-lock.json` (lockfile v3):

| Package | Locked version | Advisory comparison |
|---|---:|---|
| wrangler | 4.172.1 | Snyk current version page reports no direct vulnerabilities for current Wrangler; transitive tree still needs exact npm audit |
| miniflare | 5.20261207.1 | No direct advisory identified in reviewed Snyk result |
| undici | 7.30.5 | Above patched 7.30.2 threshold for reviewed 2026 advisories |
| sharp | 0.35.5 | At patched 0.35.5 threshold for reviewed librsvg advisory |
| ws | 8.23.4 | Above patched 8.23.0 threshold for reviewed WebSocket advisory |
| workerd | 1.20261207.1 | No direct advisory identified in reviewed package scan |

The existing Rusty Source CI already runs `npm audit --audit-level=high` after `npm ci`. Do not use `npm audit fix --force`, add unverified overrides, or change Wrangler without a concrete current audit finding. Exact-head Source CI is the required final verification; until that succeeds, dependency triage is not marked complete.

## Before → after

| Work item | Before | After |
|---|---:|---:|
| Retained Workflow instance inventory | 0% | 100% (79 listed, 27 errored / 52 complete) |
| Exact retained Workflow error classification | 27/28 | 27/27 current retained IDs match exact allowlist |
| Aggregate 35 vs retained 27 discrepancy | 0% | 100% retention-aware reconciliation; eight aggregate-only historical errors, one expiry observed directly |
| 189-call AI source/workload alignment | 0% | 100% static source reconciliation |
| Full AI workload/replay CI proof | 0% | Pending exact-head CI |
| DO namespace/class inventory | 0% | 100% (9/100 classes) |
| DO requests/storage headroom proof | 0% | 0% (Analytics authorization unavailable) |
| Locked package advisory triage | 0% | 80% (known versions compared; exact npm audit pending) |
| Production release | 39% | 39% |

## Safety

Only read-only Cloudflare resource/list/detail endpoints were used for the inventory. The separate Analytics query was rejected as unauthorized. No D1 query/write/migration, AI inference, Workflow mutation, Durable Object mutation, Worker deployment, public Moltbook action, billing change, paid upgrade or Barry Onions operation occurred.
