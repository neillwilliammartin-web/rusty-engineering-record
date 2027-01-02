# Rusty live D1 migration ledger and schema verification

**Checked:** 2027-01-02 UTC  
**Database:** `rusty-balls-v1-live`  
**Method:** bounded read-only D1 REST SELECTs and Git blob comparisons. No migration was applied and no D1 row was written.

## Live migration ledger

The live `d1_migrations` ledger contains 13 entries:

| Ledger ID | Migration | Applied at (UTC) |
|---:|---|---|
| 1 | `0001_research_history.sql` | 2026-12-27 04:19:10 |
| 2 | `0002_community_action_budgets.sql` | 2026-12-27 04:19:11 |
| 3 | `0003_persistent_heartbeat_runtime.sql` | 2026-12-27 04:19:11 |
| 4 | `0004_ai_usage_source.sql` | 2026-12-27 04:19:11 |
| 5 | `0005_post_slot_day_index.sql` | 2026-12-27 04:19:11 |
| 6 | `0007_daily_read_efficiency.sql` | 2026-12-28 00:35:04 |
| 7 | `0008_remaining_heartbeat_read_paths.sql` | 2026-12-28 00:35:04 |
| 8 | `0006_error_event_classifications.sql` | 2026-12-28 00:39:47 |
| 9 | `0009_error_classification_public_readback_fix.sql` | 2026-12-28 18:16:01 |
| 10 | `0010_d1_recovery_path_indexes.sql` | 2026-12-30 04:02:05 |
| 11 | `0011_pending_action_submission_order_index.sql` | 2026-12-30 04:19:53 |
| 12 | `0012_research_scan_cursors_and_generations.sql` | 2026-12-31 02:58:44 |
| 13 | `0013_rusty_terminal_job_updated_index.sql` | 2026-12-31 03:43:57 |

Application order is not numerically sorted: 0007 and 0008 precede 0006; 0009 follows 0006. This records the live ledger order and is not a request to replay or reorder migrations.

The live ledger table definition is:

```sql
CREATE TABLE "d1_migrations"(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
)
```

There is **no checksum column**. The live ledger therefore proves migration names and application timestamps, not the exact bytes that were applied.

## Applied schema readback

The live `sqlite_master` readback confirms these migration effects are present:

- 0010: `idx_rusty_runtime_held_jobs_due`.
- 0011: `idx_rusty_runtime_pending_action_submissions`; the live definition is the later 0011 definition, replacing the earlier 0010 version.
- 0012: `idx_rusty_research_lane_created_id`, `idx_rusty_learning_observed_id`, tables `rusty_research_scan_cursors` and `rusty_research_history_generations`, and the four generation-maintenance triggers:
  - `rusty_research_history_generation_insert`
  - `rusty_research_history_generation_update_same_kind`
  - `rusty_research_history_generation_update_kind_change`
  - `rusty_research_history_generation_delete`
- 0013: `idx_rusty_runtime_terminal_jobs_updated`, with live DDL:

```sql
CREATE INDEX idx_rusty_runtime_terminal_jobs_updated
ON rusty_runtime_records(updated_at DESC, record_id DESC)
WHERE record_type = 'job'
  AND state IN ('held', 'completed', 'failed')
```

These are schema-presence/definition checks. They do not manufacture a migration checksum.

## Source provenance and restoration

- Migrations 0006–0009 were compared between deployed commit `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f` and the pinned settlement candidate; their Git blob hashes match.
- Migration source files 0010–0013 were absent from the deployed/candidate source tree, despite being present in the live ledger. They were found on the historical migration branches and restored to this working branch only:
  - 0010 blob: `dccb85ea0dc0a33b87e2302dfb4c29a990b40a3f`
  - 0011 blob: `ab8188ff7a1c94e1c1c042e5da0444473d2d923a`
  - 0012 blob: `70b27786d4cef55c77d436bf4f7a4347fba162c9`
  - 0013 canonical DDL-equivalent source blob: `a4dcb11a032bc72476b77c9567a663265819510d`
- A second 0013 source variant exists on the verification branch with blob `510d0639d306983a2a4daec706bfd81016bb4161`. The two 0013 files have different comments/bytes but the same index DDL; the live schema matches that DDL. The ledger cannot distinguish which byte variant was manually applied.

The restored 0010–0013 files are source-traceability restoration only. Do **not** apply them to production again. The exact applied 0013 byte checksum remains **UNKNOWN / NOT PROVEN**; the resulting schema definition is confirmed.

## Release classification

- Ledger count and recorded names: **PASS**.
- Observed application order: **CONFIRMED** (0007, 0008, 0006, 0009).
- 0010–0013 schema effects: **PASS** for the named indexes/tables/triggers listed above.
- Exact applied migration checksums, especially manually applied 0013: **UNKNOWN / NOT PROVEN**.
- Production migration execution from this branch: **NOT DONE**.
- Production release: **NO-GO** until all independent pre-deploy gates pass.
