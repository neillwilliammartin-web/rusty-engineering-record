# Live read-only Cloudflare inventory and production job count

**Recorded:** 2026-12-30T19:48:00Z UTC  
**Repository / PR:** `neillwilliammartin-web/rusty-engineering-record`, PR #1611  
**Candidate code head reviewed:** `8e16902baf5e775a4846fde029c59f456431313c`

## Authorisation

The owner explicitly authorised read-only Cloudflare account inventory, Worker script inventory, and a read-only count of Rusty's production job-history rows. No write-capable Cloudflare operation was used.

## Account inventory

- One Cloudflare account was returned by the authenticated account listing.
- Account inventory contains **10 D1 databases** and **30 Worker scripts**.
- Sum of the listed D1 database file sizes: **169,140,224 bytes (about 161.3 MiB)** across the account.
- The inventory includes separately named Barry Onions resources. They were counted in the account inventory only and were not inspected or modified. No Barry Onions project/resource was changed.
- The inventory also includes other named workloads. This is a resource inventory, not a claim that every script is currently active or consuming CPU.

## Rusty production binding and database

The deployed Worker `rusty-moltbook-live` has a D1 binding named `DB` to database `rusty-balls-v1-live` (ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`). Its live database metadata reports:

- 16 tables
- 155,582,464 bytes current database file size
- EU jurisdiction; primary region EEUR
- Read replication disabled

The Worker settings also confirm its deployed identity and scheduled handler. Secret values were not requested or returned.

## Production job-history count

A read-only query against the verified production D1 binding counted rows in `rusty_runtime_records` where `record_type = 'job'`:

```sql
SELECT COUNT(*) AS job_history_rows
FROM rusty_runtime_records
WHERE record_type = 'job';
```

**Result: 1,316 job-history rows.**

The candidate's fail-closed maximum is 5,000 rows. The observed count is therefore 3,684 below that ceiling and satisfies this specific row-count gate at the time of the read.

Cloudflare query metadata reported 1,316 rows read, zero rows written, `changed_db: false`, and SQL duration approximately 0.385 ms. A separate grouped inventory query also found 20,826 total runtime-record rows across all record types; that query was read-only and wrote zero rows.

## Candidate workflow evidence

The five required GitHub workflows were re-read for code-bearing candidate SHA `8e16902baf5e775a4846fde029c59f456431313c`; all five are now completed successfully:

- Rusty source CI — PASS
- Fast PR feedback — PASS
- First-pass writing regression — PASS
- Independent Cron wake watchdog — PASS
- Offline candidate CPU profile — PASS

The branch is one evidence-only commit ahead of that code-bearing SHA. The evidence-only addition does not change application code, but final exact-head workflow status should still be confirmed before any release decision.

## What this does and does not clear

- **Cleared:** the read-only production job-history count is below the candidate's 5,000-row ceiling.
- **Not cleared:** account-wide D1 Insights completeness. The required completeness watermark is still not evidenced; a five-minute poller offset or echoed query-window end is not a substitute.
- **Not cleared:** production research/learning index review and any separate migration approval. No migration was applied.
- **Not proven:** production CPU effectiveness. Offline CPU profile is only a source/build regression check. Real CPU acceptance requires an authorised repair-forward deployment followed by natural :15/:45 Cron and direct Workflow-step observations, with p95 and maximum strictly below 10 ms.
- **Not performed:** D1 writes, schema changes, migrations, Worker setting/schedule changes, deployments, Workflow dispatches, synthetic heartbeats, manual wakes, challenge replays, public Moltbook writes, or automatic rollback.

## Decision

The production job-history count is no longer a blocker. Keep PR #1611 draft and undeployed while the account-wide usage-completeness gate and remaining release checks are resolved. Do not weaken the completeness-watermark requirement to force deployment. Preserve repair-forward release behaviour and no automatic rollback.
