# Account-wide D1 source/config consumer inventory

**Recorded:** 2026-12-30T00:51:17.255Z UTC  
**Branch:** `candidate/rusty-all-outstanding-20261230`  
**Scope:** repository-only static audit; no live Cloudflare calls, D1 SQL, Worker invocation, D1/KV writes or production changes.

## Result

The repository's production D1 access paths are routed through the Phase 1 usage meter and bind one database: `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`). The second database required by the account-wide reserve verifier, `rusty-isolated-clean-test` (`beef045c-1d5a-416d-b76b-0468a1065167`), appears only in the isolated-runtime configuration. Its deployment workflow is permanently disabled. The active offline validation workflow uses a resource-free test harness.

This is a complete inventory of the repository paths inspected, **not** proof that no other Worker, GitHub repository, API token, dashboard session or direct D1 API/console consumer exists in the Cloudflare account.

## Database configuration inventory

| Config | Database | ID | Use/status |
|---|---|---|---|
| `wrangler.production-live.jsonc` | `rusty-balls-v1-live` | `7d3e71bd-77c5-4840-9e72-f38686a900b6` | Live production `DB` binding |
| `wrangler.production-stage.jsonc` | `rusty-balls-v1-live` | `7d3e71bd-77c5-4840-9e72-f38686a900b6` | Staging config uses the same primary DB; release gates prevent staging-only traffic changes |
| `wrangler.isolated-runtime.jsonc` | `rusty-isolated-clean-test` | `beef045c-1d5a-416d-b76b-0468a1065167` | Isolated runtime config only; deployment workflow `.github/workflows/deploy-isolated-runtime.yml` has `if: false` and is labelled permanently disabled |
| `wrangler.local-test.phase-one.jsonc` | `rusty-local-worker-test` | `00000000-0000-4000-8000-000000000000` | Local fake binding |
| `wrangler.local-test.phase-two.jsonc` | `rusty-local-worker-test` | `00000000-0000-4000-8000-000000000000` | Local fake binding |
| `wrangler.isolated-test.jsonc` | none | none | Resource-free offline harness; CI explicitly rejects D1/KV/AI/R2/DO/Cron bindings |

The active offline workflow `.github/workflows/deploy-isolated.yml` uses `wrangler.isolated-test.jsonc`, not `wrangler.isolated-runtime.jsonc`. It runs local tests and dry-run builds only. No active workflow found in this repository deploys the second database.

## Production D1 code paths found

- `src/worker/index.js`: wraps `env.DB` with `createD1UsageMeter` / `createMeteredD1Database`; its operation-mode read is metered.
- `src/worker/scheduled-handler.js`: creates the preflight meter and carries its snapshot into the scheduled Workflow payload.
- `src/worker/research-workflow-instance.js`: creates per-step and heartbeat meters, restores saved usage envelopes, and wraps durable step callbacks.
- `src/persistence/d1-heartbeat-runtime.js`: wraps the supplied database before creating the heartbeat repository.
- `src/worker/runtime-factory.js`: supplies the Worker DB binding and shared meter to runtime repositories.
- Direct D1 repositories: `src/persistence/d1-heartbeat-repository.js`, `src/research/d1-research-repository.js`, and `src/research/d1-community-action-budget.js`.
- The remaining application/domain/content/platform modules use repository/runtime ports; the source scan found no additional direct D1 binding operations there.

## Script/workflow boundary

- `scripts/verify-rusty-d1-free-reserve.mjs` reads the account database inventory and D1 Insights usage metadata through Cloudflare API endpoints. It does not execute application SQL.
- `scripts/benchmark-scheduled-launcher.mjs` uses a fake D1 implementation and fails if an unexpected D1 operation occurs.
- SQLite proof scripts operate on local fixtures only.
- `.github/workflows/deploy-live-release.yml` performs read-only Cloudflare inventory/Insights checks as release gates; it does not run D1 migrations or application SQL.
- `.github/workflows/deploy-isolated-runtime.yml` is permanently disabled.
- `.github/workflows/deploy-isolated.yml` is offline-only and uses the resource-free harness.
- No other repository script/workflow inspected contains a D1 SQL execution or D1 REST data-query path.

## Governor design implications

1. Phase 1 provides exact metering for the one production Worker-bound database and preserves usage summaries across Workflow replay.
2. The repository does not provide an active consumer for the second account database. Do not infer that the database has zero usage: repository configuration cannot see external account consumers.
3. The existing `rusty_usage_reservations` table (migration `0003_persistent_heartbeat_runtime.sql`) already stores bounded daily reservations and has indexes on `(day_utc,bucket,status)` and `(day_utc,status)`. It may support a no-new-table D1 reservation ledger, but a deterministic idempotency key, atomic account-wide reservation, per-step upper bounds and inclusion of governor bookkeeping in the same meter still need offline design/tests.
4. The account-wide governor cannot safely use the Worker meter as the account total until an authorised Cloudflare account inventory proves there are no other active D1 consumers, or every other consumer is brought under the same meter.
5. D1 Insights reports usage after a batch, but the documented API contract supplies no maximum reporting delay or ingestion-complete watermark. A guessed lag window is not acceptable.

## Next evidence required

A separately authorised, read-only Cloudflare account audit must enumerate:
- every D1 database in the account and current-day rows-read/rows-written totals;
- every Worker/script and its D1 bindings, including inactive/deleted/legacy scripts where the API exposes them;
- every Workflow or other service that can access D1;
- any other known D1 API/console consumer and the available token/access boundary.

The audit must not run D1 SQL, read application rows, create/update/delete resources, trigger Workflows, alter Cron, or publish public activity. If a consumer cannot be inventoried or metered, the account-wide governor must fail closed rather than treating its usage as zero.
