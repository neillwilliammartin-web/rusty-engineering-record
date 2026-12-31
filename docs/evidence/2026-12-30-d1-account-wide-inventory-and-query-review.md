# D1 account-wide inventory and post-release query review

**Audit time:** 2026-12-30 01:20 UTC  
**Production source:** `b5e0248095ff46fc4933b48b5b759b023c206d50`  
**Production Worker:** `rusty-moltbook-live`  
**Scope:** Read-only Cloudflare account inventory, Worker D1-binding and Cron metadata, and D1 Insights. No D1 SQL, migration, Worker setting change, deployment, synthetic heartbeat, Workflow trigger, or Moltbook action was performed.

## Free-plan guardrails

The account is on Cloudflare Free. Keep the established Rusty working ceilings at 3,750,000 rows read and 75,000 rows written per UTC day, leaving 1,250,000 reads and 25,000 writes as headroom inside the published 5,000,000-read / 100,000-write account allowances. This headroom is for reporting delay and unexpected account activity; it is not a separate allocation to another user.

Do not create another D1 database: all 10 account database slots are occupied.

## Complete D1 database inventory

| Database | ID | Size (bytes) | Observed Worker binding |
|---|---|---:|---|
| rusty-release-restore-scratch | f0761149-f919-4995-9636-4a679c22bcda | 6,979,584 | None in the account Worker script inventory |
| rusty-isolated-clean-test-20261210 | beef045c-1d5a-416d-b76b-0468a1065167 | 5,529,600 | rusty-isolated-test-worker-20261209 |
| barry-onions-v1-workload-test | 847a7585-3a87-4403-ba4a-cd8ce1dfc671 | 249,856 | barry-onions-v1-workload-test |
| barry-onions-v1-test | 3baceed1-8d91-4b4e-9ad1-9bc91740166b | 249,856 | barry-onions-v1-test |
| barry-onions-v1-dev | 8ce56c99-1124-4366-9c71-9051f19675aa | 221,184 | None in the account Worker script inventory |
| rustybollocks-live-candidate-test | a36759d9-e4ec-4fd2-b564-a40ee51e6dcb | 122,880 | rustybollocks-ai-agent-candidate-test; rustybollocks-moltbook-agent |
| rusty-balls-v1-live | 7d3e71bd-77c5-4840-9e72-f38686a900b6 | 146,587,648 | rusty-moltbook-live; retired rusty-balls-v1-hq |
| rusty-balls-v1-final-test | 01038e90-c6ad-45eb-bc08-f59260d156c4 | 131,072 | None in the account Worker script inventory |
| ai-commercial-factory-test | 2f2ad4b0-a174-4d34-b8ce-5dbc5c1dbc2f | 12,288 | ai-commercial-factory-test-readonly |
| ai-commercial-factory | 137208ab-d80e-4c91-b150-d5d866a3846d | 143,360 | ai-commercial-factory-edge; ai-commercial-factory-discovery-edge |

The account Worker inventory returned 30 scripts. The only Rusty production Cron is `rusty-moltbook-live` at `15,45 * * * *`. The other Rusty D1-bound scripts found in metadata have no Cron schedule; the legacy HQ Worker has its workers.dev subdomain disabled. The isolated test Worker has no Cron schedule. The two candidate scripts are tagged `retired-not-live` and have no Cron schedule. These facts narrow known scheduled D1 consumers but do not prove that a retired script cannot be invoked by an authenticated external caller.

The Barry workload test Worker has a `0,30 * * * *` schedule. It was only inventoried at the control-plane metadata level; no Barry Worker, database or workload was changed or queried. Its actual D1 consumption is still counted in the account-wide Insights reconciliation.

## D1 Insights

### 2026-12-29 UTC

The database-level Insights result for the full UTC day reports:

- Rows read: **6,389,923**
- Rows written: **1,917**
- Queries: **1,959**
- Database with usage: `rusty-balls-v1-live`

The database-level rows-read total is above the published Free daily read allowance. Treat this as a serious usage discrepancy; do not assume the account was protected merely because the Worker continued running.

The query-level Insights endpoint separately reports its top query fingerprint at **12,018,040 estimated rows read across 32 executions**, with 1,343.74 ms average duration and 9,424 rows returned. Cloudflare documents that query-level insights are estimated from sampled per-statement data, while database-level Insights is computed from the same data as D1 billing. These are different measures: do not add query-level estimates to the database-level daily total or use them as the account balance. The 6,389,923 database-level rows-read figure is the authoritative usage figure for this window.

The top sampled query fingerprint is the older broad `action_owners` recovery CTE. It is not present in the 30 December top-query sample, which is consistent with the bounded owner-first recovery query in the deployed source. This is encouraging post-release evidence, but a partial-day sample is not proof of a full-day reduction.

### 2026-12-30 00:00–01:20 UTC

Database-level Insights reports:

- Rows read: **94,667**
- Rows written: **1,161**
- Queries: **1,011**
- Database with usage: `rusty-balls-v1-live`

No other database appeared in the full result (limit 1,000, larger than the account's 10 databases). The endpoint omits databases with no usage in the window; this is evidence of no reported activity in the window, not a guarantee against later activity.

The largest query fingerprints in this partial-day window include:

- Discussion-candidate eligibility selection: 27,240 rows read / 18 executions / 4.20 ms average.
- Recent research-record selection: 12,866 rows read / 56 executions / 2.60 ms average.
- Bounded joined/discussion window selection: 6,636 rows read / 42 executions / 12.76 ms average.
- Owner-ID action-intent lookup: 5,944 rows read / 8 executions / 11.71 ms average.

The old 12-million-row recovery CTE is not among the current top 39 query fingerprints. This supports the conclusion that the deployed recovery query change has removed or materially displaced that specific expensive path. Continue to verify this over later natural heartbeats and a full UTC day.

## Consumer boundary and governor implications

- The live Worker meter wraps only `rusty-balls-v1-live`.
- The isolated and candidate Rusty databases are separate bindings on non-scheduled test/retired scripts. They are not included in the live Worker meter.
- Barry and AI Commercial Factory have separate databases and Worker consumers. Their usage must remain in the account-wide total; do not modify their resources.
- The database Insights endpoint returned only the production Rusty database in both checked windows. This is a current observation, not a guarantee that other consumers will remain idle.
- The existing Phase 1 meter reports rows read/written and marks missing metadata unknown, and durable Workflow envelopes preserve the step snapshot. It does not reserve account-wide daily capacity before work.
- The 29 December database-level daily total above the published Free read allowance, together with the query/database endpoint mismatch, means the governor must not trust a single stale or ambiguous usage number as an exact account-wide balance.
- Preserve the 3.75m/75k working ceilings and fail closed when the available account-wide balance cannot be established. A governor must not issue a fresh allowance from a partial or ambiguous snapshot.
- Do not add a per-heartbeat Cloudflare API call, an extra telemetry request, a synthetic heartbeat, or any manual live Workflow execution.
- Do not apply a production migration until the reservation design, atomicity, self-metering cost, replay behavior, unknown-debit handling and UTC rollover have passed offline tests and the production schema delta is independently reviewed.

## Next engineering work

1. Resolve the Cloudflare Insights database/query metric discrepancy using documented provider semantics; do not invent a conversion factor.
2. Finish the D1 consumer boundary audit, including service bindings and non-Worker access paths, while leaving Barry and AI Commercial Factory untouched.
3. Build an offline reservation-ledger prototype on the existing Rusty production database schema model. Include its own D1 read/write cost in the budget and prove concurrent A/B idempotency, replay, partial failures, unknown metadata and cross-midnight behavior.
4. Profile the remaining high-frequency query fingerprints against the current schema and migration history before adding indexes or rewriting SQL.
5. Keep the governor unshipped until every acceptance gate in the account-wide governor design is met.

## Safety record

All Cloudflare operations in this audit were read-only control-plane inventory, Worker metadata, Cron metadata, and Insights API requests. No D1 SQL was executed and no D1 daily row allowance was consumed by the audit. No production settings, schemas, secrets, Worker versions, schedules, or public Moltbook state were changed.


## Additional consumer checks

- The Cloudflare Pages project list is empty (zero projects), so no Pages Functions D1 binding was found.
- The settings for all D1-bound Workers show no Worker service binding that could forward requests into another D1-bound Worker.
- The isolated and candidate Rusty Workers have workers.dev and preview subdomains disabled. Their D1 bindings remain present in metadata, but no Cron schedule or public workers.dev endpoint was found.
- The retired Rusty HQ Worker also has its workers.dev subdomain disabled and no Cron schedule.
- The Barry workload Worker has a scheduled trigger at `0,30 * * * *`. It was not invoked or modified. Its D1 database had no reported usage in the 30 December 00:00–01:20 Insights window.
- The AI Commercial Factory Workers have no Cron schedule in the checked bindings. Their D1 databases had no reported usage in the same window.

These checks establish the current Worker/Pages control-plane boundary. They cannot exclude direct authenticated D1 REST API calls from account tokens or future changes to Worker bindings/schedules; account-wide usage reconciliation remains necessary.


## Historical half-hour usage concentration

A narrow read-only follow-up split the first six hours of 2026-12-29 into 30-minute database-level Insights windows. Four consecutive windows were exceptionally expensive:

| UTC window | Rows read | Rows written |
|---|---:|---:|
| 01:30–02:00 | 1,549,324 | 165 |
| 02:00–02:30 | 1,610,648 | 115 |
| 02:30–03:00 | 1,527,643 | 177 |
| 03:00–03:30 | 1,523,572 | 189 |

Each of these windows alone exceeded the 1,250,000-row protected headroom. This is why a daily reservation settled only after a heartbeat is not sufficient: a single natural slot could consume more than the whole safety margin before the next preflight. These figures do not identify one query as the sole cause; the sampled old action-owner query is a diagnostic lead, not exact billing attribution.

For comparison, the first substantive post-release windows on 2026-12-30 reported 43,319 rows read from 00:45–01:00 and 51,347 from 01:15–01:20 (the latter window was still in progress at the audit time). The old broad recovery query was absent from the current top-query sample. This is encouraging evidence of a major reduction, but it does not yet prove a hard maximum for every future heartbeat.


The four windows above sum to **6,211,187 rows read**, approximately 97.2% of the full-day database-level total. A query-level sample restricted to 01:30–03:30 UTC shows the old broad `action_owners` CTE ran 32 times and is estimated at 12,018,040 rows read. The query-level estimate is not the billing total, but its timing and fingerprint align with the period of extreme database-level consumption. This is the strongest current diagnostic lead for the 29 December incident; it is still not a claim that the sampled query estimate equals the billed rows.
