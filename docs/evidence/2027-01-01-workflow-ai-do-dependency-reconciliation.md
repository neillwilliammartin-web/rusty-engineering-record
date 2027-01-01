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

**Evidence time:** 2027-01-01T15:59:29.067Z UTC
**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`  
**Code head at review:** `d53230e750c3cf74c3919dbabe8a4fefccd62bf4`

## Workflow inventory — read-only Cloudflare API

The research Workflow resource is `rusty-research-workflow`, bound to `rusty-moltbook-live` and class `RustyResearchWorkflow`.

- Resource-level aggregate reports 35 errored and 52 complete, with zero queued, running, paused, waiting, terminated, unknown, waitingForPause or rollingBack instances.
- At 15:40Z, the retained instance list contained 80 instances (28 errored / 52 complete). At 15:52:31Z, it contained 79 (27 errored / 52 complete); the errored-only endpoint independently returned 27 IDs, with no cursor.
- The 29 Dec 15:45:48Z error `rusty-online-20261229154500000` disappeared from the retained list between those snapshots as it crossed the three-day Free retention boundary. The aggregate remains 35 errored / 52 complete, so the aggregate-only historical count grew from seven to eight without a new failure. This directly demonstrates the aggregate/detail retention difference.
- All 27 currently retained errored IDs match exact immutable allowlist entries; no unmatched ID. The eight aggregate-only historical errors have no retained details; only the one observed expiry is individually identified. No Workflow was restarted, resumed, terminated, deleted or otherwise changed.
- The diagnostics Workflow `rusty-diagnostics-workflow-20261125` has zero instances.
- The oldest currently retained instance is `rusty-online-20261229161500000`, created 2026-12-29 16:15:49Z.

### Classification of the 27 retained errored instances at 15:40Z (historical snapshot)

| Root cause | Count | IDs |
|---|---:|---|
| D1 Free daily row-read limit before account-wide governor | 16 | `rusty-online-20261229161500000` through `rusty-online-20261229234500000`, every :15/:45 slot |
| Old RPC receiver did not implement `bind` | 1 | `rusty-online-20261230001500000` |
| Readback-recovery request-budget lane exhausted | 5 | `rusty-online-20261230164500000`, `rusty-online-20261230184500000`, `rusty-online-20261230214500000`, `rusty-online-20261231014500000`, `rusty-online-20261231041500000` |
| D1 governor initialization deferral classification | 4 | `rusty-online-20261231054500000`, `rusty-online-20261231064500000`, `rusty-online-20261231081500000`, `rusty-online-20261231091500000` |
| Research record upsert cost bound under-reserved | 1 | `rusty-online-20261231101500000` |

All 27 currently retained exact instance details were read and all 27 IDs match the narrow historical allowlist. The 10:15 incident has an identity-specific record with exact version, timestamps, profile, top-level error and all three failed step names/error identities. The candidate verifier test rejects changed or additional failed steps. It remains fully charged at 49 steps.

The 10:15 incident was caused by `research-record-upsert` reporting 2 reads / 4 writes against a 1 read / 7 write bound. Candidate policy is 2 reads / 7 writes and has a targeted regression assertion. This is a source correction only; it has not been live-proven.

### Aggregate/detail discrepancy — historical 15:40Z snapshot

At 15:40Z, the resource-level count said 35 errored while the retained list returned 28, a difference of seven. The later 15:52Z observation below shows one retained instance expiring at the three-day Free retention boundary; it does not identify the remaining aggregate-only errors.

Cloudflare documentation: https://developers.cloudflare.com/workflows/build/workers-api/ (default retention); https://developers.cloudflare.com/workflows/reference/limits/ (Free retention limit).

## AI reservation boundary — source reconciliation

- `AI_DAILY_INVOCATION_LIMIT` is **189**.
- The configured `AI_DAILY_WORKLOAD` sums to **189**; source comment and tests require equality.
- The per-UTC-day AI invocation counter is monotonic and increments in the same D1 admission batch as the shared reservation counter, before provider invocation.
- Settlement, zero-Neuron settlement, release, timeout and provider failure do not refund the invocation.
- The broader shared usage-reservation attempt ceiling remains 1,000/day across all buckets; it is separate from the 189 AI-only cap.
- AI provider calls currently route through the accounted writing service or accounted challenge runner, backed by the live D1 repository. The 189-call source cap and workload arithmetic are static controls, not provider usage evidence.
- The new Activity Control Durable Object AI adapter/state machine exists in the candidate but is not wired into the live Worker. The live Worker settings contain AI, DB and Workflow bindings, but no Activity Control DO binding. Its production seedAiAllowance RPC deliberately rejects with account-wide-durable-object-budget-unverified; no account-wide DO budget is being granted.
- Exact-head Source CI must still pass the full workload/replay and all-callsite regressions. No production AI invocation was made; actual live Workers AI Neuron consumption remains unproven.

## Durable Objects — namespace inventory and headroom gap

- Nine Durable Object namespaces/classes were inventoried; all are Rusty-related. No unrelated namespace was identified and none was deleted.
- Class slots: 9 of 100 Free-plan classes, leaving 91 class slots.
- Object counts in namespaces do not establish request, storage or row-usage headroom.
- Current Cloudflare docs publish Free-plan limits of 100,000 DO requests/day, 5 million SQLite rows read/day, 100,000 rows written/day and 5 GB total SQLite storage.
- Read-only Durable Objects Analytics GraphQL now succeeds. On 1 January, the nine Rusty namespaces total 47,702,016 bytes (45.49 MiB, about 0.89% of the documented 5 GiB Free SQLite storage ceiling).
- Invocation and periodic datasets have historical records only from 2–8 December; there are no records from 9 December through 1 January. Missing records are not proof of zero use or a completeness watermark.
- Current SQL storage is measured, but current request count, duration/GB-seconds, SQLite rows read and rows written remain unproven. Do not claim overall account-wide Durable Object headroom or enable the production binding. The 25% reserve remains mandatory.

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

The existing Rusty Source CI runs `npm audit --audit-level=high` after `npm ci`; it returned **zero vulnerabilities** on the same `package.json` and `package-lock.json` blobs as the current candidate. The audit stage completed before its broader Source CI run was cancelled by a newer commit. Dependency advisory triage is 100% complete; rerun on the final exact lockfile. Do not use `npm audit fix --force`, add unverified overrides, or change Wrangler without a concrete current finding.

## Before → after

| Work item | Before | After |
|---|---:|---:|
| Retained Workflow instance inventory | 0% | 100% (79 listed, 27 errored / 52 complete) |
| Exact retained Workflow error classification | 27/28 | 27/27 current retained IDs match exact allowlist |
| Aggregate 35 vs retained 27 discrepancy | 0% | 100% retention-aware reconciliation; eight aggregate-only historical errors, one expiry observed directly |
| 189-call AI source/workload alignment | 0% | 100% static source reconciliation |
| Full AI workload/replay CI proof | 0% | Pending exact-head CI |
| DO namespace/class inventory | 0% | 100% (9/100 classes) |
| DO SQL storage visibility | 0% | 100% (47,702,016 bytes measured) |
| Full DO account-wide headroom | 0% | 0% (request/duration/row metrics missing) |
| Locked package advisory triage | 0% | 100% (npm audit high: zero vulnerabilities) |
| Production release | 39% | 39% |

## Safety

Only read-only Cloudflare resource/list/detail/Analytics queries were used. The D1 trigger probes ran only on the retired candidate-test database and were cleaned up. No live Rusty D1 query/write/migration, AI inference, Workflow mutation, Durable Object mutation, Worker deployment, public Moltbook action, billing change, paid upgrade or Barry Onions operation occurred.

---

## 2027-01-01T15:52:29Z UTC — current live read-only follow-up

### Current Workflow inventory and retention

- The latest instance-list endpoint returns **79 retained instances: 27 errored and 52 complete**. The errored-only endpoint independently returns 27.
- Queued, running, paused and terminated queries each return zero. The diagnostics Workflow has zero instances.
- The resource-level Workflow summary still reports 35 errored and 52 complete. The retained list fell from 80/28 at 15:40Z to 79/27 at 15:52Z; the aggregate/detail difference is now **eight**.
- The rusty-online-20261229154500000 error disappeared between those snapshots as it crossed the three-day Free retention boundary. This directly accounts for one expired detail; the other seven aggregate-only error identities remain unavailable. Retention explains the count difference but does not complete identity-level reconciliation. Keep this gate open.
- The 27 currently retained errored IDs match exact allowlist entries. No active Workflow backlog exists to drain. No Workflow was resumed, retried, terminated, deleted or otherwise changed.

### Live D1 activity — read-only Insights

The live Worker rusty-moltbook-live settings bind DB to rusty-balls-v1-live (database ID 7d3e71bd-77c5-4840-9e72-f38686a900b6). For 2027-01-01 00:00:00–15:52:29 UTC, D1 Insights reports **939 rows read, 16 rows written and 101 queries**. Other Rusty-named recovery/test databases also show activity and are not included in these live database totals. The per-statement Insights endpoint is sampled/estimated and must not be summed as a replacement for database totals. This is current usage evidence, not a complete stale-snapshot activity-lane proof or account-wide D1 completeness watermark.

### Current Durable Objects Analytics

The 1 January SQL-storage query returned one record for each of the nine inventoried Rusty namespaces. Summing their daily max.storedBytes gives **47,702,016 bytes (45.49 MiB)**, about **0.89%** of the documented 5 GiB Free-plan SQL storage ceiling. The same query returned no invocation or periodic usage records from 9 December through 1 January. This confirms stored-data headroom only; request, duration, CPU and SQLite row headroom remain unproven.

### Current AI integration boundary

The live Worker has AI, D1 and Workflow bindings but no Activity Control Durable Object binding. Production AI calls currently use the D1-backed accounted repository. The candidate DO adapter is present but not live-wired, and the DO host's seedAiAllowance deliberately rejects until account-wide resource headroom is verified. Therefore the 189-invocation source cap is not evidence of live provider consumption or an active DO-backed account-wide reservation ledger.

### Updated before → after

| Work item | Before | After |
|---|---:|---:|
| Retained Workflow inventory | 80 instances | 79 instances; 27 errored / 52 complete |
| Current retained error identity coverage | 28/28 at 15:40Z | 27/27 current retained IDs match exact allowlist |
| Aggregate/detail discrepancy | 7 aggregate-only errors | 8 aggregate-only; one expiry observed, seven identities still unknown |
| Live D1 usage visibility | Not freshly checked | 939 read / 16 written / 101 queries |
| DO SQL storage visibility | Not measured | 47,702,016 bytes / 45.49 MiB / 0.89% of 5 GiB |
| Full DO account-wide headroom | 0% | 0%; current request/duration/row metrics absent |
| AI reservation integration | D1-backed source path | D1-backed source path confirmed; DO integration not live-wired |
| Exact dependency audit | Pending | Pending exact-head Source CI |
| Production release | 39% | 39% |

Safety: this follow-up used read-only Cloudflare Worker settings, Workflow list and D1 Insights endpoints, plus read-only Analytics GraphQL. No D1 SQL/batch, AI inference, Workflow mutation, Durable Object mutation, Worker deploy, public Moltbook action, billing change, paid upgrade or Barry Onions operation occurred.

## Live Rusty D1 migration ledger and complete action_submission inventory — 2027-01-01T15:56:07.819Z

**Database identity:** only `rusty-balls-v1-live`, UUID `7d3e71bd-77c5-4840-9e72-f38686a900b6`. Candidate-test DB `a36759d9-e4ec-4fd2-b564-a40ee51e6dcb` is a separate resource; the initial candidate-test index finding was corrected in PR audit #8284826594. No Barry Onions or AI commercial-factory database was queried.

### Migration ledger

Fresh read-only `d1_migrations` query confirms:
- ID 12 `0012_research_scan_cursors_and_generations.sql` applied **2026-12-31 02:58:44**.
- ID 13 `0013_rusty_terminal_job_updated_index.sql` applied **2026-12-31 03:43:57**.
- Ledger contains IDs 1–13.
- `PRAGMA index_list('rusty_runtime_records')` confirms `idx_rusty_runtime_type_created_id`, `idx_rusty_runtime_pending_action_submissions`, `idx_rusty_runtime_terminal_jobs_updated` and the related runtime indexes exist.
- EXPLAIN confirms the all-state submission listing uses `idx_rusty_runtime_type_created_id` and the intent/job/outcome joins use primary-key lookups.

This closes the live 0012/0013 ledger-readback gate. No migration was run.

### Full all-state action_submission inventory

The all-state indexed keyset scan completed in two pages:

| State | Rows |
|---|---:|
| receipt-saved | 70 |
| prepared | 10 |
| readback-saved | 1 |
| **Total** | **81** |

All 81 submission rows have a linked action_intent, owning job and action_outcome. No missing links were found. The inventory included every state, not only the pending-state partial-index subset.

Action kinds and readback:
- **Posts:** 27 total; 21 visible, 6 not visible.
- **Notification replies:** 54 total; 39 receipt-saved and visible, 4 receipt-saved and not visible, 10 prepared with no receipt but an uncertain stale-outcome record, 1 readback-saved with platform-rejected/not-visible outcome.
- Across the 70 receipt-saved rows, **60 have positive public visibility and 10 do not**. The 60 visible items are publication PASS under the user's policy; their green Verified badge is separate and none has a confirmed green badge in this inventory. Do not resubmit.
- The 10 prepared replies have no receipt and remain uncertain; do not infer that no external submission occurred and do not retry.
- The single readback-saved row is a terminal not-visible/platform-rejected outcome; do not retry.

### Three legacy thread actions from errored Workflows

Three thread-participation action IDs are absent from `action_submission`, but each has a linked `action_intent`, `action_outcome` and job. Each outcome is `visible`, reason `stale-action-recovered-by-positive-public-readback`, and each job is completed. These are legacy positive readbacks, not missing orphans. Visibility is PASS; badge state remains pending/unknown. Do not replay.

Across the six retained errored Workflows with public-write steps, eight of ten unique actions are positively visible; the two remaining scheduled posts are not visible and remain uncertain/held. This supersedes the earlier description of the three thread actions as unresolved/not visible; later durable positive readback completed them.

### Query cost and safety

Live D1 provider metadata for the complete inventory and targeted joins: **1,174 rows read / 0 rows written**. EXPLAIN and PRAGMA metadata statements reported 0/0. This is an explicitly recorded one-off read cost, not a continuing workload. No D1 mutation, migration, fence activation, Workflow/DO mutation, AI inference, Worker deployment or public POST was performed.



## 2027-01-01T16:24Z UTC — refreshed retained Workflow inventory and DO storage denominator

This addendum supersedes the 16:00 retained Workflow count and corrects the earlier storage percentage denominator.

### Workflow retention and drain

Fresh read-only API evidence for `rusty-research-workflow` / `rusty-moltbook-live`:
- Resource aggregate: **35 errored / 52 complete**; zero queued, running, paused, terminated, unknown, waiting, waitingForPause or rollingBack.
- Complete cursor-paginated retained list: **78 total = 52 complete + 26 errored**. The errored-only endpoint independently returns the same 26 IDs, with no cursor.
- The 26 current retained IDs are a subset of the previously verified exact allowlist. No active Workflow backlog remains to drain; no Workflow was resumed, retried, terminated, deleted or otherwise changed.
- Two old error details have now crossed the three-day Free retention boundary: `rusty-online-20261229154500000` (first observed expiring between the 15:40Z and 15:52Z snapshots) and `rusty-online-20261229161500000` (now absent from the 16:24Z retained list). The latter was the oldest previously retained ID and had no public-write step.
- Aggregate-only historical difference is now **9** (35 resource aggregate minus 26 retained details). Only the two expiry identities above are known; the other seven aggregate-only identities remain unavailable. Do not invent their details.
- Current retained error classification: 15 D1 daily row-read-limit-before-governor slots, 1 old RPC receiver `bind` mismatch, 5 readback-recovery request-budget failures, 4 D1 governor initialization deferrals, and 1 research-record-upsert cost-bound incident. Sum: 26.
- The previously enumerated 13 public-write Workflow step attempts still represent 10 unique action IDs (duplicate durable step identities are not additional public actions). Eight unique actions have positive public visibility; two scheduled posts remain not-visible/uncertain/held. Three legacy thread actions without an `action_submission` marker have positive visible `action_outcome` records and completed jobs; they are not orphans.

**Workflow retained inventory/drain: 0% → 100%.** This does not close the separate public-action reconciliation gate, which remains 85%.

### Durable Object storage denominator correction

Cloudflare pricing documentation defines 1 GB as 1,000,000,000 bytes. The nine Rusty SQLite namespaces total **47,702,016 bytes**, therefore:
- **0.95%** of the 5 GB Free SQLite storage allowance (decimal GB).
- Approximately 47.7 MB of stored data.
- The previous 0.89% figure used a 5 GiB denominator and is superseded.

The current SQL-storage sample is measured. Account-wide invocation/request, duration/GB-seconds and SQLite rows-read/rows-written analytics still have no records from 9 December through 1 January. Missing analytics is not zero usage or a billing completeness watermark. DO headroom remains **35%**, not a pass; retain the 25% provider reserve and keep the production DO binding closed.

### Exact candidate and dependency audit

Code-bearing candidate head at this checkpoint: `02abffea62fe7518602ad749631824ca51b98dea`. Package-lock blob remains `d748133cd59b5cb31c1965927ab66930b7e46c19`, with `undici@7.30.5` and `ws@8.23.4`; Wrangler remains `4.172.1`. The prior exact-lockfile `npm audit --audit-level=high` returned zero vulnerabilities. Re-run exact-head Source CI before claiming current validation.

No live D1/DO/Workflow/AI/KV mutation, namespace deletion, Worker deployment, public POST, billing change or Barry Onions operation occurred.



## 2027-01-01T16:30:00Z UTC — account-level Workers AI provider usage observed

Read-only Cloudflare Analytics GraphQL for 2026-12-31 through 2027-01-01 returned 100 Workers AI invocations on **31 December**:

| Model | Calls | Input tokens | Output tokens | Neurons |
|---|---:|---:|---:|---:|
| `@cf/google/gemma-4-26b-a4b-it` | 60 | 33,554 | 5,664 | 459.5090837479 |
| `@cf/zai-org/glm-4.7-flash` | 40 | 22,207 | 702 | 147.6913011074 |
| **Total** | **100** | **55,761** | **6,366** | **607.2003855700** |

Total inference time: **271,743 ms**. All returned groups have `requestSource: unknown` and empty `tag`. No 1 January group was returned in this query.

This supersedes the earlier statement that no live provider Neuron consumption had been observed. It proves account-level provider usage on 31 December, but does **not** attribute calls to a particular Worker, heartbeat, profile, reservation ID or callsite. The absence of a 1 January group is not treated as proof of zero current-day usage. No AI inference was issued.

The source-side daily workload/call cap remains 189 and the live production AI path remains D1-backed; the candidate DO reservation adapter is not wired into the live Worker. The 100 aggregate provider calls are not evidence that every call reserved through the intended shared ledger. **Account-level AI usage observation: 0% → 100%; production AI reservation integration/provider attribution: remains 0%.** Do not claim full AI workload proof or close the release gate.
