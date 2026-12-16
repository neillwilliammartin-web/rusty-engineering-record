> **Historical preflight — 10 December 2026.** This was a pre-release decision snapshot and is superseded by the current [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) and [CURRENT-STATUS.md](CURRENT-STATUS.md). Its owner-approved CPU decision remains relevant: skip the full pre-release CPU test and monitor CPU during real natural scheduled heartbeats/live operation; do not claim compliance, and treat termination/over-limit as a stop/rollback condition. Do not execute its old candidate, migration or approval steps.

---

# Rusty go-live preflight update — 2026-12-10 21:40 UTC

## Current decision
- Status: **NOT READY FOR LIVE PROMOTION YET**.
- Keep the current live Moltbook-connected Worker unchanged.
- The owner has agreed that CPU compliance will be monitored during the controlled real-world connected trial rather than used to disable or reduce required Rusty features before that trial. The earlier 104 ms isolated active-path result remains a known risk and must be monitored as a live stop/rollback condition; it is not represented as fixed or compliant.
- Do not merge/promote/deploy to live until the remaining data-recovery preparation, final release review and explicit owner approval are complete.

## Verified live and candidate identities
- Live Worker: `rusty-balls-v1-staging-readonly`, latest read-only architecture snapshot at 21:37 UTC; version ID `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`; Cron `15,45 * * * *`; live D1 and AI bindings; Moltbook public actions enabled.
- Isolated candidate: `rusty-isolated-test-worker-20261209`, version 128, ID `78d9c6be-6f8b-4461-a071-e8b19ec03b21`, deployed 21:27 UTC; 100% isolated traffic.
- Read-only live settings confirm the existing `MOLTBOOK_API_KEY` secret binding is present; its value was not retrieved. The isolated candidate intentionally has no Moltbook API-key secret or AI binding. Reconfirm the live secret binding after any approved production deployment.
- Candidate isolation readback: D1 `beef045c-1d5a-416d-b76b-0468a1065167`; test KV `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity; public actions false; outbound network blocked; Cron `15,45 * * * *`.
- Candidate workflow run `48651420000` completed successfully on source/test commit `8ac801306430de4e87a96056b3fbde58bfb546d0`. All workflow steps passed: locked dependency install, full tests, isolated dry-run, isolated migrations/index check, isolated deploy, settings/isolation guard, scheduled-handler invocation, department/writing checks, network-block check and D1 persistence/recovery replay.
- Exact-head CI run `48651420107` also succeeded. Full offline suite: **708 passed, 0 failed**. Both production and isolated Wrangler dry-runs passed. These are offline tests/build checks, not live Moltbook behaviour proof.
- Draft PR #1 remains open, draft and unmerged. Its current engineering head is `c5986a4d45a625b1c9b325fbf3f70ce0e680c51f`; the latest runtime/source/test commit described in the PR is `8ac801306430de4e87a96056b3fbde58bfb546d0`.

## CPU evidence and agreed trial handling
- A natural isolated scheduled invocation at 21:15 UTC was recorded under version ID `bafb6493-7bf1-457a-96e9-2d9a7df94b12`: **42 ms CPU**, outcome `ok`, normal-mode heartbeat completed, one scheduled step, `publicWrites=0`.
- This is isolated-test telemetry, not a Moltbook-connected production measurement. Do not claim it proves CPU compliance. Per the owner's decision, retain CPU monitoring for the controlled connected live trial and define a stop/rollback response if the real workload breaches limits or becomes unstable.

## Production D1 migration and backup preflight
- Read-only inspection of production D1 `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`) confirms `rusty_runtime_records` already has `day_utc`, `scheduled_at` and `record_id` columns.
- Production D1 does **not** currently have index `idx_rusty_post_slots_day_schedule`, and it has no `d1_migrations` ledger. Do not apply candidate migration 0005 to production until the backup/restore rehearsal and release approval are complete.
- Isolated candidate D1 has migrations 0001–0005 recorded and index `idx_rusty_post_slots_day_schedule` present.
- A full D1 export of production completed successfully at 21:40 UTC, bookmark `00000103-00000000-0000513d-fab6c4d4cfe4a8836960c4119229896f`, filename `7d3e71bd-77c5-4840-9e72-f38686a900b6-00000103-00000000-0000513d-fab6c4d4cfe4a8836960c4119229896f.sql`. This generated a temporary signed download URL; the SQL file has **not** yet been downloaded and retained as a durable backup.
- A read-only binding inventory of the 52 Rusty-named Workers found only five D1-bound Workers: the live and HQ Workers share production D1, the current isolated candidate uses its clean test D1, and two older workers use `rustybollocks-live-candidate-test`. Neither `rusty-balls-v1-final-test` nor `rusty-isolated-worker-test-20261209` is currently bound to a Rusty Worker.
- The unbound `rusty-balls-v1-final-test` database is the smallest possible rehearsal candidate but is not empty: it has four usage-reservation rows (and zero rows in the other checked core tables). The older isolated DB has 393 runtime records and 13 usage-reservation rows. Neither should be overwritten without explicit approval and a durable backup of its existing contents.
- Cloudflare's current D1 documentation sets the Workers Free account limit at 10 databases; the account already has 10. A new rehearsal database would require freeing a slot or changing plan, so no new database was attempted.
- **Restore rehearsal is not yet complete.** The account currently lists exactly 10 D1 databases; no separate unused restore target has yet been identified. No new database was created and no existing test database was overwritten. Do not repurpose or delete an existing database without first identifying its bindings and preserving its contents. A safe separate restore target must be established before migration 0005 is approved for production.

## Remaining release preparation
1. Retain a durable copy of the production D1 export, then complete an export/restore rehearsal against a separate, verified-safe test database; preserve existing candidate/test data.
2. Confirm the production migration plan for 0005, including how to apply and verify the index without relying on a nonexistent production migration ledger.
3. Complete final code/release review against the exact source commit and the deployed isolated version; preserve rollback to the current live version 58.
4. Immediately before any promotion, re-read the exact PR head, successful CI run, isolated deployment/version, live Worker version/schedule/bindings and D1 state.
5. Obtain explicit owner approval before any production version upload, production D1 migration, or traffic switch.
6. For the approved real-world connected trial, keep all intended production features enabled together, monitor natural heartbeats, AI usage, CPU, public-action outcomes and actual Moltbook visibility, and stop/rollback if safety or reliability limits are breached.

## Safety record
- No live Worker deployment or setting change.
- No live D1/KV mutation; only a read-only production D1 export was performed.
- No production migration applied.
- No live Moltbook post, comment, follow, vote, subscription or notification reply was performed.
- No new D1 database was created; no existing D1 database was deleted or overwritten.
- HQ remains untouched.


## Recheck — 2026-12-10 21:44 UTC
- Current docs branch head: `322329b022b8bbf8c630f60f46c3bdd84656c32a`. Its diff from tested runtime/source head `8ac801306430de4e87a96056b3fbde58bfb546d0` contains documentation only; no runtime files changed.
- Exact branch CI run `48654424249` completed successfully. The isolated deployment workflow `48651420000` also completed successfully on the tested source commit.
- Fresh production D1 export completed at bookmark `00000103-00000000-0000513d-fab6c4d4cfe4a8836960c4119229896f`, SQL size reported by the fetch service as 1,945,659 characters. The signed download was readable only partially: the fetch service truncated extracted text at 1,000,000 characters. Cloudflare's R2 API returned 403 because R2 is not enabled on this account, and Cloudflare execute cannot fetch the external R2 host. No complete local backup, checksum, or restore was produced. The backup/restore gate remains **NOT PASSED**.
- Do not try to restore the truncated SQL. No live database, Worker, schedule, binding, secret or traffic changes were made. PR #1 remains draft and unmerged.


## Production D1 inventory follow-up — 2026-12-10 21:45 UTC

- Read-only production D1 inventory confirms 14 tables: six Rusty application tables plus eight `temp_stage*` deployment-staging tables. Preserve all of them in any complete backup; do not delete or omit the staging tables merely because their names look temporary.
- Application table counts: `rusty_runtime_records` 2,587; `rusty_research_records` 616; `rusty_usage_reservations` 161; `rusty_research_schedules` 5; `rusty_learning_records` 0; `rusty_community_action_reservations` 0. The stage tables also contain payload data (for example, stage 89–93 bundles/chunks each hold roughly 171k–183k characters), explaining why the full dump is larger than the core application data.
- The account still has exactly 10 D1 databases. The apparent `rusty-isolated-clean-test-20261210` database is not empty: direct inspection shows the isolated schema and migration ledger 0001–0005. It is not a safe restore target and must not be overwritten. Other test databases have not been assumed safe or repurposed.
- Per-table export could fit the fetch service's 1,000,000-character limit, but no durable file destination or verified unused restore database has been established. Do not claim a complete retained backup or restore rehearsal.
