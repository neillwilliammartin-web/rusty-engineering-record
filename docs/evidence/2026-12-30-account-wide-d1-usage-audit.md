# Rusty account-wide D1 usage audit — 2026-12-30

## Scope and safety

Read-only Cloudflare account inventory and D1 Insights review. No D1 rows were changed during the audit. No Barry Onions database was queried directly or modified. The account-wide Insights endpoint was used only to count usage by database, and the future reconciler writes only one aggregate snapshot record into Rusty's existing `rusty-balls-v1-live` database.

## Free-plan limits and working ceiling

Cloudflare D1 Free limits used by the governor:
- 5,000,000 rows read per account per UTC day.
- 100,000 rows written per account per UTC day.

Rusty's conservative working ceiling remains 75% of those limits:
- 3,750,000 rows read.
- 75,000 rows written.

The remaining 25% is deliberately left unused as protection against delayed usage reporting, unmetered account activity, and a single in-flight heartbeat finishing after a budget boundary. The governor never allocates that reserve.

## Observed inventory

The account inventory contained 10 D1 databases. It includes Rusty production/test databases and databases associated with separate workloads, including Barry Onions and AI Commercial Factory. The reconciler does not access or change those databases; it counts their usage through the account-wide Insights result only.

At the audit time, the account-wide D1 Insights window from 2026-12-30 00:00 UTC to approximately 01:03 UTC showed:
- 43,320 rows read.
- 578 rows written.
- 490 queries.

The 30-day usage history showed only very small activity from the identified non-Rusty databases. Rusty's isolated test database had historical usage but no usage in the seven-day window.

## Daily production usage observed

| UTC day | Rows read | Rows written |
|---|---:|---:|
| 2026-12-29 | 6,389,923 | 1,917 |
| 2026-12-28 | 1,561,354 | 13,449 |
| 2026-12-27 | 4,229,244 | 13,266 |
| 2026-12-26 | 5,085,773 | 16,216 |
| 2026-12-25 | 3,286,921 | 12,395 |
| 2026-12-24 | 2,979,567 | 10,484 |
| 2026-12-23 | 3,160,589 | 12,785 |

The seven-day average was approximately 3.81 million rows read/day. Two days exceeded the 5-million provider allowance in the Insights totals. Cloudflare Insights includes failed batches, so these are attempted usage totals, not proof that all rows were successfully processed.

## Design decisions

1. Count all account databases from D1 Insights; do not assume Rusty's production database is the only consumer.
2. Separate Rusty's production database usage from all other database usage, but never exclude the latter from the account budget.
3. Reconcile every 15 minutes outside the Worker. The natural heartbeat does not make an extra Cloudflare API request.
4. Store one aggregate snapshot row in Rusty's existing runtime-record table; no production schema migration is needed.
5. Reserve conservative poller and settlement overhead. These writes are included in the same 75% working ceiling.
6. Require a fresh, structurally complete snapshot. Missing, stale, regressed or malformed data fails closed.
7. Allocate the remaining working budget across the remaining 48 natural :15/:45 slots. Concurrent Profile A/B activity shares one atomic daily ledger.
8. Reserve the final :45 slot against the next UTC day as well. If it finishes before midnight, release the next-day reservation; if it crosses midnight, charge both days.
9. Unknown D1 metadata keeps the full reservation held and stops further work for that UTC day.
10. No public Moltbook action, synthetic heartbeat, challenge replay, Worker restart or manual production experiment is used for this engineering work.

## Known limitation

D1 Insights is delayed by a few minutes and does not publish a guaranteed maximum ingestion delay. The 25% reserve is therefore mandatory; the Insights `query_window.to` is an observed request boundary, not a completeness watermark. The governor uses the larger of local metering and the latest account-wide observation and stops at the 75% working ceiling.


## 2026-12-30T01:45Z UTC — post-release per-query verification

A read-only D1 Insights per-query review was performed for the Rusty live database. Per-query figures are sampled estimates and exclude imports/exports; they are used for attribution, not as a replacement for the billing-matched account-wide database totals.

### Seven-day historical leaders

| Query family | Estimated rows read | Executions | Interpretation |
|---|---:|---:|---|
| Expired-run action-owner reconciliation (older SQL shape) | 12,018,040 | 32 | Dominant historical scan. |
| Dynamic discussion-candidate selection | 2,605,802 | 721 | Indexed 72-hour candidate range; dynamic eligibility still prevents a safe early LIMIT. |
| Usage-reservation accounting / idempotency inserts | 768,569 | 806 | Older-window average about 953 rows per execution. |
| Open/recoverable job selection (older SQL shape) | 764,505 | 405 | Historical broad recovery selector. |
| Pending public-action marker selection (older SQL shape) | 571,934 | 300 | Historical selector; output limit did not bound all inspected markers. |

### After the 01:00 UTC release

The 01:00–01:45 UTC per-query window returned 23 statement shapes. The historical action-owner recovery, broad held-job recovery and pending public-action submission shapes above did not appear in that window.

The observed current-window leaders were:
- Discussion candidate and joined-discussion selection: 33,876 estimated rows read across 60 executions.
- Usage-reservation statements: 5,808 estimated rows read across 57 executions.

This is early evidence only, not a full-day performance guarantee. The daily governor remains necessary. The query-level endpoint is sampled and excludes imports/exports; the account-wide D1 Insights database totals remain the resource-accounting source.

### Decision on the five residual scan risks

- The older action-owner, broad held-job and pending-submission query shapes are retained as historical watch items; they were not observed in the first post-release window.
- The 72-hour discussion-candidate scan remains active and is indexed by the existing kind/created-time path. It is not safe to add an early candidate cap because eligibility and community ordering are dynamic. The governor will pace its actual measured cost.
- Usage-reservation statements are active but materially lower in the first post-release window than in the seven-day historical aggregate. The job-leading index remains unadopted until a full-day measurement and write/storage-cost case justify a migration.
- No known public-comment history query shape was observed among the 23 statement shapes in the post-release window. Its result-preserving requirement remains unchanged: the newest 10 *qualifying* verified comments must be found, so LIMIT-before-outcome filtering is not safe.

No new index or D1 migration is justified by this early sample. Revisit only if the governor or subsequent full-day Insights evidence identifies a sustained material cost.


## 2026-12-30T02:00Z UTC — final governor guardrails

The candidate now enforces both the daily account-wide working ceiling and a per-heartbeat reservation:

- Daily working ceilings remain 3,750,000 rows read and 75,000 rows written, leaving 25% of the Cloudflare Free daily D1 allowance unused.
- Each natural :15/:45 heartbeat receives at most 200,000 rows read and 4,000 rows written. A minimum reservation of 200/10 is required: 100/5 is set aside for settlement, with at least 100/5 available for work.
- The Worker-local meter is seeded with the measured Cron preflight usage and checks the shared heartbeat reservation before each subsequent D1 query. Once the work portion is consumed, further D1 queries in that heartbeat are stopped. A query already in progress can still exceed its reservation; the account-wide 25% reserve and next-heartbeat fail-closed check remain the protection against that single-query overshoot.
- The durable settlement step bypasses the work meter only for its fixed, separately reserved accounting overhead. It still records its own D1 usage in the heartbeat report.
- Every natural heartbeat creates a next-day carryover reservation. It is released if the workflow settles before midnight, or charged to the next UTC day if it settles after midnight. This protects against a :15 or :45 workflow still running across midnight, not just the final slot.
- The daily preflight read reserve is 200 rows, enough for bounded operation-mode and governor reads on held heartbeats. Poller and settlement overhead remain separately budgeted.

These controls do not increase Cloudflare usage for engineering, CI, or release preparation. The only external reconciliation is the scheduled :00/:30 account-wide usage poller; it makes no extra request from a natural Worker heartbeat.
