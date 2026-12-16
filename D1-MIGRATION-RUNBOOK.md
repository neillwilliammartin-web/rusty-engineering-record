# Rusty D1 index migration runbook — 2026-12-15

## Purpose and boundaries

This is the controlled, separate database-migration procedure for eleven new indexes and one deliberate redundant-index removal in migrations 0007 and 0008. It is deliberately separate from Worker deployment.

- PR #478 targets the dedicated branch `rusty-d1-migration-20261215`, not `rusty-production-release-20261211`. Merging the migration PR must not trigger a Worker deployment.
- PR #479 is the Worker source candidate. It contains no D1 migration files. Do not merge/promote it until the production indexes are applied and verified.
- The production release workflow must never apply D1 migrations.
- Do not run `wrangler d1 migrations apply` against the default `migrations/` directory. Migration 0006 was applied separately on 16 December 2026 using its own reviewed, migration-only Wrangler configuration. This runbook remains limited to the 0007/0008 index set; do not reapply 0006 as part of this procedure.
- No D1 SQL is permitted before `2026-12-16T00:00:00Z`. The 15 December account-wide Free read allowance was exhausted.
- D1 Free limits are 5,000,000 rows read and 100,000 rows written per UTC day. Preserve at least 25% headroom: keep the day's total below 3,750,000 rows read and 75,000 rows written, including all other D1 databases in the account.
- The account currently has 10/10 D1 database slots in use. Do not create another database and do not delete or modify any Barry Onions database.

## Approved databases

| Purpose | Database | ID |
|---|---|---|
| Isolated proof first | `rusty-isolated-clean-test-20261210` | `beef045c-1d5a-416d-b76b-0468a1065167` |
| Production, only after isolated proof | `rusty-balls-v1-live` | `7d3e71bd-77c5-4840-9e72-f38686a900b6` |

The isolated database is already bound as `DB` in `wrangler.isolated-runtime.jsonc`. Reuse it; do not create a replacement database. The restore-scratch database is not the target.

## Exact migration set

There are eleven `CREATE INDEX IF NOT EXISTS` statements and one explicitly approved `DROP INDEX IF EXISTS` statement. The single removal is part of the reviewed replacement: the new `(kind, created_at DESC, id DESC)` index preserves the old `(kind, created_at DESC)` lookup prefix while adding the stable ID tie-breaker, so the older index is redundant. No other index may be dropped.

**0007 — daily read efficiency**
1. `idx_rusty_research_created_id` — `rusty_research_records`
2. `idx_rusty_research_kind_created_id` — `rusty_research_records`
3. `idx_rusty_runtime_type_created_id` — `rusty_runtime_records`
4. `idx_rusty_runtime_jobs_priority_due` — `rusty_runtime_records`

**One deliberate replacement in 0007**
- `DROP INDEX IF EXISTS idx_rusty_research_kind_created` — remove only after `idx_rusty_research_kind_created_id` has been created; this is the sole approved index removal in this migration set.
- Expected pre-migration definition, from migration 0001: `CREATE INDEX idx_rusty_research_kind_created ON rusty_research_records(kind, created_at DESC)`. If the named index exists with any different SQL, stop before applying 0007. If it is already absent, record that fact; the reviewed `IF EXISTS` drop is then a no-op.

**0008 — remaining heartbeat read paths**
5. `idx_rusty_runtime_heartbeat_parent_created` — `rusty_runtime_records`
6. `idx_rusty_runtime_action_parent_created` — `rusty_runtime_records`
7. `idx_rusty_runtime_jobs_state_created` — `rusty_runtime_records`
8. `idx_rusty_runtime_pending_notifications` — `rusty_runtime_records`
9. `idx_rusty_runtime_notification_retry_cursor` — `rusty_runtime_records`
10. `idx_rusty_usage_pending_created` — `rusty_usage_reservations`
11. `idx_rusty_community_pending_created` — `rusty_community_action_reservations`

The SQL in `migrations/0007_daily_read_efficiency.sql` and `migrations/0008_remaining_heartbeat_read_paths.sql` is the source of truth. Do not rewrite or broaden the predicates during application.

## Offline validation evidence — 2026-12-15T20:49Z

Exact migration-branch commit `df8b09b87d99efb3cec5bd926150cdb6def018de` passed the dedicated offline validation workflow [49643924914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49643924914):

- Full offline test suite passed.
- `git diff --check HEAD^ HEAD` passed.
- The workflow checked out the exact migration commit with its parent available.
- It used no Cloudflare credentials, remote D1 queries, Worker deployment, AI inference, or public Moltbook actions.

Reviewed SQL SHA-256 values from that exact run:

| Migration | SHA-256 |
|---|---|
| `0007_daily_read_efficiency.sql` | `5aa5ace1abdc35222b90858999d062d2d3acf02ff7f7ba5d21597f91ddda4dcf` |
| `0008_remaining_heartbeat_read_paths.sql` | `cb6de3e451f5f2c8d1ab89ebdc9d343c3a81f61c8b9fd2cc421141d79c7f835c` |

These hashes identify the reviewed offline files; verify them again immediately before isolated and production application. Offline CI is not evidence that any remote D1 database has been migrated.

## Required order

1. **Wait for reset.** Before any SQL, confirm the UTC day has reset and query account-wide D1 analytics. If analytics are missing, stale, or inaccessible, stop; do not infer that usage is zero.
2. **Preflight isolated D1.** Confirm the database ID and schema. Read the existing index definitions from `sqlite_master`; if any of the eleven target names exists with a different SQL definition, stop. Also inspect `idx_rusty_research_kind_created`: it must match the exact migration-0001 definition documented above, or be absent; any other definition is a stop condition. Count the isolated target tables and estimate index build work. Record the starting account-wide `rowsRead` and `rowsWritten`. This validates the SQL path only: isolated row counts and DDL metadata are **not** a production cost estimate unless the isolated database has a verified production-equivalent data volume.
3. **Apply to isolated D1 first.** Execute each approved DDL statement (eleven creates and the one specified drop) as its own D1 API request, preserving the exact order in the source migration files. Capture the response `meta.rows_read`, `meta.rows_written`, and duration for every statement. Check account-wide headroom after each statement. Stop before crossing either 75% threshold; `IF NOT EXISTS` makes a later continuation safe.
4. **Verify isolated D1.** Confirm all eleven new index names and exact SQL definitions, and confirm only the redundant `idx_rusty_research_kind_created` index was removed. Run the query-plan assertions represented in `tests/persistence/d1-migration-compatibility.test.js`; the hot paths must use the intended indexes and must not regress to full history scans. Save the per-index usage report.
5. **Production data-volume preflight — required before any production DDL.** Recheck account-wide usage and the remaining 25% reserve. Count each production target table with a capped query such as `SELECT COUNT(*) AS rows FROM (SELECT 1 FROM rusty_runtime_records LIMIT 100001)`; use the equivalent query for the other three target tables. Record each query's `meta.rows_read`. The cap bounds the preflight cost; a result of 100001 means the table is larger than the measured range and must not be treated as an exact count. **Stop if any table reaches the 100001 cap** unless a separate trustworthy upper bound is available without an unbounded scan. Do not plug the capped lower bound into the index-entry estimate as though it were the table's full size. Also stop if any count query is unexpectedly expensive, usage metadata is missing, or the account-wide total would cross 75% of either daily limit.
   
   Calculate a conservative index-entry estimate from the production counts:
   `2 × research_records + 7 × runtime_records + usage_reservations + community_action_reservations`.
   This deliberately counts every row for partial indexes too. Cloudflare documents that DDL can consume rows read and/or rows written, so this is a planning upper bound, not a promised billing formula. Require the estimate plus preflight usage and a separate allowance for Rusty's remaining natural work to fit beneath both 75% thresholds. If it does not, do not start production DDL; split the index set across UTC days or revise the reviewed plan.
6. **Only after that preflight, consider production.** Apply the same exact statements to `rusty-balls-v1-live`, one at a time, recording per-statement metadata and checking account-wide totals after every statement. Stop before the next statement whenever the remaining estimate plus the protected reserve would cross either 75% threshold. If the work cannot fit safely in one UTC day, pause and resume after the next reset.
7. **Record migration history.** After all statements in each migration file exist with the exact expected definitions, use a temporary Wrangler config whose `migrations_dir` contains only copies of migration 0007 and 0008 (same filenames). Run `wrangler d1 migrations apply <database-name> --remote --config <temporary-config>` to record only those two migrations. Never point this command at the full default directory. Verify that 0007 and 0008 are recorded. Migration 0006 is separately recorded and applied; it is not part of this 0007/0008 procedure.
8. **Final verification.** Recheck all eleven indexes, query plans, migration records, and account-wide D1 usage. Save before/after usage, per-index `rows_read`/`rows_written`, and the exact migration-source SHA in the completion register. Do not deploy the Worker as part of this procedure.

## Stop conditions

Stop without applying further statements if any of these occurs:

- UTC daily reset is not confirmed.
- Account-wide D1 analytics cannot be read or do not provide a trustworthy current-day total.
- Projected or actual daily usage would exceed 75% of either Free allowance.
- An index name exists with a different SQL definition.
- A D1 API response omits usage metadata or reports an error.
- An unexpected migration appears; 0006 is expected to be present and recorded.
- The isolated query plan does not use the expected index.

Do not drop any index other than the explicitly approved `idx_rusty_research_kind_created` replacement above. Do not reset either database, import a production dump, or change database bindings as a workaround.

## Verification references

- Cloudflare D1 migrations: https://developers.cloudflare.com/d1/reference/migrations/
- Cloudflare D1 metrics and analytics: https://developers.cloudflare.com/d1/observability/metrics-analytics/
- Cloudflare D1 pricing and row accounting: https://developers.cloudflare.com/d1/platform/pricing/

The current CI proves the SQL and query plans against the offline SQLite test database. It does **not** prove remote isolated or production D1 application. Those are separate post-reset gates.


## 16 December 2026 — production 0007 checkpoint

Production preflight and isolated proof are complete. The exact source CI and isolated runtime workflow passed on release SHA 3aa7bae1040f2b48a36f981548cdce48e1c19e6f. The isolated runtime proved D1 persistence across a new Worker isolate and blocked outbound network; public actions remained disabled and the temporary test hostname/token were cleaned up.

The production controlled-release workflow correctly failed closed because only the old research index matched the required eleven-index set. The production Worker was not promoted.

The four CREATE statements and one approved DROP from 0007 were then applied individually to production database rusty-balls-v1-live. Exact per-statement D1 metadata:

| Statement | Rows read | Rows written |
|---|---:|---:|
| idx_rusty_research_created_id | 4,847 | 2,367 |
| idx_rusty_research_kind_created_id | 4,868 | 2,367 |
| DROP idx_rusty_research_kind_created | 81 | 1 |
| idx_rusty_runtime_type_created_id | 16,707 | 8,098 |
| idx_rusty_runtime_jobs_priority_due | 8,364 | 258 |
| **0007 total** | **34,867** | **13,091** |

All five DDL requests succeeded and returned usage metadata. The old index definition exactly matched migration 0001 before its approved removal. Read-only production EXPLAIN QUERY PLAN checks confirmed:
- recent research → idx_rusty_research_created_id
- kind-filtered research → idx_rusty_research_kind_created_id
- action history → idx_rusty_runtime_type_created_id
- open jobs → idx_rusty_runtime_jobs_priority_due

The production table counts at preflight were research 2,366, runtime 8,097, usage reservations 1,055, and community reservations 95. The 0008 conservative index-entry estimate is now 41,635. Do not apply 0008 until a fresh account-wide D1 usage check and remaining-natural-work projection prove both 75% Free-tier thresholds will be respected. The production migration history was subsequently verified to contain 0001–0008, including 0006, 0007 and 0008. Wrangler recorded 0006 separately from the 0007/0008 index procedure.

**Important usage accounting:** Cloudflare account-wide Insights has lagged behind the DDL response metadata. Always add the individual DDL metadata above to the latest trustworthy account-wide usage baseline until Insights catches up. Do not treat a lagging dashboard total as zero DDL usage. No Worker deployment is part of this runbook.


## 16 December 2026 — migration 0006 separately applied; production release completed

Migration 0006 was subsequently requested as a required production migration and applied separately from the 0007/0008 index procedure.

- Exact reviewed 0006 source SHA-256: `da59e88f4eff2bace0e88a5fba6b6aa6dad5624ee9b38fd88a5ed2a3b44fe063`.
- It created `rusty_error_classifications`, its heartbeat lookup index, and backfilled 263 eligible historical heartbeat events.
- Production `PRAGMA foreign_key_check` returned no violations.
- Wrangler migration-history verification confirms 0006, 0007 and 0008 are all recorded, in order.
- The 0006 migration-only workflow completed successfully: [run 49685452347](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49685452347).
- The controlled Worker release then passed exact-source CI, isolated restart/persistence proof, production D1 migration/index gate, account-wide D1 reserve check, exact artifact verification, production binding verification and 100% traffic/Cron verification.
- Production Worker v207 is live. Deployment run: [49686092468](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49686092468).

The earlier instruction to keep 0006 unapplied is superseded by this recorded 16 December decision and completed migration. The 0007/0008 migration procedure remains separate and must not be broadened to include 0006 again.
