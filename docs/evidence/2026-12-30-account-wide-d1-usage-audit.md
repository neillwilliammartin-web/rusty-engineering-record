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
