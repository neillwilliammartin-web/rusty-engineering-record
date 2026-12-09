# Restore — Rusty Balls V1 Stage 10

1. Extract the complete ZIP into a new empty folder. Do not overwrite another stage.
2. Install Node.js 24 or later.
3. Run `npm test`.
4. Run `find src tests -name '*.js' -print0 | xargs -0 -n1 node --check`.
5. Compare every source file against `SHA256SUMS.txt`.
6. Read `README.md` and `docs/STAGE-10-AUTONOMOUS-RESEARCH.md` before making changes.
7. Do not connect live Moltbook, Cloudflare AI or D1 until the free-resource and safety checks in the master Dropbox register are complete.

This archive is an offline source checkpoint, not a deployed agent. RSS, Moltbook and D1 production adapters still need live-provider verification.


## Stage 11 — Read-only Moltbook adapters

Restore the Stage 11 archive listed in backups/ARCHIVE-CHECKSUMS.txt, verify its ZIP integrity, extract into a new empty directory, run sha256sum -c SHA256SUMS.txt, run node --check on every JavaScript file under src and tests, then run npm test. The expected Stage 11 result is 119 passed, 0 failed, 0 skipped. No live API key is included or needed for the offline test suite.


## Stage 12 — Guarded community action planning

Restore the latest Stage 12 archive listed in backups/ARCHIVE-CHECKSUMS.txt, verify ZIP integrity, extract into a new empty directory, run sha256sum -c SHA256SUMS.txt, run node --check on every JavaScript file under src and tests, then run npm test. Expected Stage 12 result: 126 passed, 0 failed, 0 skipped. No API key or live Moltbook access is required.


## Stage 13 — Persistent community-action budgets

Restore the Stage 13 archive, verify ZIP integrity, extract into a new empty directory, run `sha256sum -c SHA256SUMS.txt`, run `node --check` for all JavaScript files under `src` and `tests`, run `npm test` (expected 139 passed, 0 failed, 0 skipped), and run `python3 scripts/verify-community-action-budget-sqlite.py`. This is an offline D1-ready implementation only. Do not provision or connect Cloudflare D1 until account-wide Free usage is checked and at least 25% safety headroom is confirmed.


## Stage 14 — Heartbeat community-action executor

Restore the Stage 14 archive, verify ZIP integrity, extract into a new empty directory, run `sha256sum -c SHA256SUMS.txt`, run `node --check` for all JavaScript files under `src` and `tests`, run `npm test` (expected 149 passed, 0 failed, 0 skipped), and run `python3 scripts/verify-community-action-budget-sqlite.py`. Tests use fakes and the in-memory repository. Do not connect or provision D1 until shared Cloudflare Free account usage is checked and at least 25% safety headroom is proved. No live Moltbook actions or deployment are enabled.

## Stage 15 — Moltbook community-write adapter

Restore the Stage 15 archive into a new empty directory, verify `sha256sum -c SHA256SUMS.txt`, run `node --check` for every JavaScript file under `src` and `tests`, run `npm test` (expected 162 passed, 0 failed, 0 skipped), and run `python3 scripts/verify-community-action-budget-sqlite.py`. All Moltbook transport tests use fake HTTP. Do not add a live API key or enable the write adapter in production as part of restore. The following list is partial, and comment absence is not proof of non-visibility. Do not connect or provision D1 until account-wide Cloudflare Free usage is checked and at least 25% safety headroom is proved. No live Moltbook actions or deployment are enabled.

## Stage 52 — Recovery holds fail closed

Restore the Stage 52 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src` and `tests`, run `npm test` (expected 367 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 53 — Conservative AI usage recovery

Restore the Stage 53 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src` and `tests`, run `npm test` (expected 368 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 54 — Recovery resumes after usage settlement

Restore the Stage 54 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src` and `tests`, run `npm test` (expected 368 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 55 — Recovery after job completion but before heartbeat lease release

Restore the Stage 55 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src` and `tests`, run `npm test` (expected 369 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 56 — Mixed stale recovery keeps completed and uncertain work separate

Restore the Stage 56 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src` and `tests`, run `npm test` (expected 370 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 57 — Repeated recovery is safe after a mixed batch has been released

Restore the Stage 57 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src` and `tests`, run `npm test` (expected 370 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.


## Stage 58 — Partial AI usage settlement recovery

Restore the Stage 58 archive listed in `backups/ARCHIVE-CHECKSUMS.txt` into a new empty folder. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` for all JavaScript files under `src` and `tests`, run `npm test` (expected 371 passed, 0 failed, 0 skipped), and run both SQLite proof scripts. This archive is an offline source checkpoint only. The AI service uses the Cloudflare Workers AI binding in the runtime design, but no live AI inference has been verified. Do not deploy or enable Cron or public actions until every release gate passes and the user explicitly approves.

## Stage 59 — Mixed AI and community resource recovery

Restore the Stage 59 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src`, `tests` and `scripts`, run `npm test` (expected 372 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 60 — Mixed-resource partial recovery after an interrupted settlement

Restore the Stage 60 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src`, `tests` and `scripts`, run `npm test` (expected 373 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 61 — Mixed-resource recovery after settlement but before the job is held

Restore the Stage 61 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src`, `tests` and `scripts`, run `npm test` (expected 374 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 62 — Recovery after the job is held but before lease release

Restore the Stage 62 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src`, `tests` and `scripts`, run `npm test` (expected 375 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 63 — Restore the agreed 21-second public-write gap

Restore the Stage 63 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src`, `tests` and `scripts`, run `npm test` (expected 376 passed, 0 failed, 0 skipped; GPT-OSS is the selected writing model), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. This is an offline restore check. The owner has waived the independent-provider backup requirement; both A/B archives are stored on the same persistent drive.

## Stage 64 — Live GPT-OSS check and low reasoning settings

Restore the Stage 64 A/B archive into a new empty directory. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on JavaScript files under `src`, `tests` and `scripts`, run `npm test` (expected 376 passed, 0 failed, 0 skipped), and run `python3 scripts/verify-heartbeat-runtime-sqlite.py` plus `python3 scripts/verify-community-action-budget-sqlite.py`. The source must keep GPT-OSS as the selected model and pass `reasoning_effort: 'low'` and `chat_template_kwargs.enable_thinking: false` to writing and verification calls. The live GPT-OSS API check used no Moltbook actions and no deployment.

## Stage 66 — Read-only Moltbook staging Worker

The isolated staging Worker source is `staging/rusty-balls-v1-staging-readonly.js`. It has only GET routes for `/health`, `/moltbook/profile` and `/moltbook/home`; all other methods are rejected. It must never be given a Cron trigger, D1/AI binding, or public-action endpoint. The deployed Cloudflare staging Worker `rusty-balls-v1-staging-readonly` has no bindings, no schedules, no secrets at creation, and workers.dev plus preview access disabled. The owner must add `MOLTBOOK_API_KEY` through Cloudflare Dashboard → Workers & Pages → this Worker → Settings → Variables and Secrets → Add → Secret. Never place the value in source, chat, logs or Dropbox. Keep workers.dev disabled until the owner confirms the secret is saved and the read-only check is ready. Run `npm test` and the two SQLite proof scripts after restoring the project.

## Stage 67 — Moltbook feed author-shape diagnostics

Stage 67 updates the isolated read-only staging Worker source to recognise additional author field shapes, including nested `user`/`owner`/`account` objects and plain author-name strings. It returns only bounded post IDs, post field names, author-candidate field names and safe author summaries; post text and unknown field values are not returned. All non-GET methods remain rejected. The deployed staging Worker still needs this updated source uploaded before the live read-only feed check can confirm the actual author shape. The staging workers.dev address is currently disabled; Cron and preview access remain off, and no production Worker or database has been changed.

Restore the Stage 67 A/B archive into separate empty directories. Verify ZIP integrity and `sha256sum -c SHA256SUMS.txt`; run `node --check` on JavaScript files under `src`, `tests` and `staging`; run `npm test` (expected 384 passed, 0 failed, 0 skipped); and run both SQLite proofs. No live Moltbook write, follow, comment, vote, AI inference through V1, or production deployment is part of this stage.

## Stage 68 — Live read-only Moltbook feed-author verification

The Stage 67 checker was uploaded to the isolated staging Worker and its live home-feed GET was repeated. The actual response uses `author_name` strings. Five posts were returned and all five author names were identified. `/health` also returned HTTP 200 and confirmed all live capabilities remain disabled. The staging Worker deployment is `0c2ba13692b34095b4d7a656409be544`, version tag `969e99bc3adf4114ba0eeca05b921500`. The existing Moltbook secret was preserved. After the read-only check, workers.dev was switched OFF again; preview access remains OFF; Cron schedules remain empty; no database or AI binding was added. No public Moltbook action or production change occurred.

Stage 68 is not a test of the `already_following` POST response, D1-backed GPT-OSS settlement, or the full V1 runtime. Those remain release gates. Restore the Stage 68 A/B archive into separate empty directories, verify ZIP integrity and `sha256sum -c SHA256SUMS.txt`, run `node --check` on JavaScript files under `src`, `tests` and `staging`, run `npm test` (expected 384 passed, 0 failed, 0 skipped), and run both SQLite proofs.

## Stage 69 — Live GPT-OSS and D1 usage settlement test

Stage 69 verified one live `@cf/openai/gpt-oss-120b` inference with measured Neuron usage saved into the isolated `rusty-balls-v1-final-test` D1 database. The test database was missing migration 0004 (`usage_source`); that migration was applied to the test database only. One earlier uncertain reservation was conservatively settled at its 27-Neuron estimate; the successful inference then settled at the measured 6.659069 Neurons. The test database has two settled rows and no pending reservations. The separate live `rusty-balls-v1-live` database was checked read-only and also lacks `usage_source`; it was not modified. Migration 0004 is a release blocker and must be applied to production only with explicit deployment approval. This stage does not prove the complete deployed V1 Worker `env.AI` binding plus D1 repository path end-to-end. No public action, Cron or production deployment occurred.

Restore the Stage 69 A/B archive into separate empty directories. Verify ZIP integrity and `sha256sum -c SHA256SUMS.txt`; run `node --check` on JavaScript files under `src`, `tests` and `staging`; run `npm test` (expected 384 passed, 0 failed, 0 skipped); and run both SQLite proofs.


## Stage 70 — Production D1 usage-source migration

Restore the Stage 70 A/B archive into separate empty directories. Verify ZIP integrity and `sha256sum -c SHA256SUMS.txt`; run `node --check` on JavaScript files under `src`, `tests` and `staging`; run `npm test` (expected 384 passed, 0 failed, 0 skipped); and run both SQLite proofs. Stage 70 applied only migration 0004 to the existing production database `rusty-balls-v1-live`: it adds nullable `usage_source` with an allowed-value check for `measured` or `estimated`. The database ID and name were checked before the change, and `PRAGMA table_info(rusty_usage_reservations)` confirmed the new column afterward. No production data rows were inserted or updated. The V1 Worker remains undeployed; no Cron, AI inference, Moltbook write or public action was performed. The full deployed Worker `env.AI` plus D1 repository path remains an outstanding release check.


## Stage 71 — Worker AI and D1 binding integration check

Restore the Stage 71 A/B archives into separate empty directories. Verify ZIP integrity and `sha256sum -c SHA256SUMS.txt`; run `node --check` on JavaScript files under `src`, `tests` and `staging`; run `npm test` (expected 384 passed, 0 failed, 0 skipped); and run both SQLite proofs. Stage 71 added the isolated authenticated integration harness at `staging/ai-d1-integration-worker.js`. It exercised the real V1 AI writer and D1 repository modules using the Cloudflare Worker `AI` binding and the isolated test D1 database. GPT-OSS ran and the V1 repository settled 11.599945 measured Neurons, but the draft was not accepted. The exact rejection reason is not yet known. The temporary Worker `rusty-balls-v1-ai-d1-test` was deleted after the authenticated test call; its test-token secret and endpoint were removed. It is not the V1 production Worker, and no temporary Worker remains. The full `createRustyWorkerRuntime` binding path and Moltbook `already_following` response remain unverified.


## Stage 72 — Remove the temporary integration Worker

The Stage 71 integration test is complete as a partial result. Delete the temporary `rusty-balls-v1-ai-d1-test` Worker after its one authenticated call. Verify that the script no longer appears in the account Worker list. Keep the three settled test D1 rows as evidence; do not change production D1 data. The test Worker, temporary token secret and workers.dev endpoint must not remain. The full V1 `createRustyWorkerRuntime` binding path and accepted draft generation remain unverified.


## Stage 73 — GPT-OSS response parsing fix

Stage 73 adds safe parsing for GPT-OSS Responses API output[] message content and typed text content parts in src/content/ai-writing-service.js. It adds two regression tests covering Responses API output and typed OpenAI-compatible content. Reasoning items are ignored. It also removes a duplicate getPublicActionIntent declaration from the D1 repository. Run npm test (expected 387 passed, 0 failed, 0 skipped), both SQLite proofs, JavaScript syntax checks under src, tests and staging, and git diff --check. The corrected live Worker re-test was blocked before invocation; the temporary Worker was deleted and no extra inference or D1 row was created. Stage 71's live Worker result remains partial: measured D1 settlement succeeded but draft acceptance was false. Stage 73 also tests the full createRustyWorkerRuntime plus D1 repository path with a mock AI binding and the Responses API shape; the draft is accepted and measured settlement is verified in the offline D1 test. This does not replace a repeat using the real Cloudflare AI binding. Accepted live draft generation and Moltbook already_following response remain unverified.


## Stage 73 — Safe response diagnostics

The isolated integration harness staging/ai-d1-integration-worker.js captures bounded response-shape diagnostics for GPT-OSS. A fresh test Worker was briefly uploaded, but the authenticated request was blocked by the platform safety gate before execution. No additional inference or D1 write occurred. The temporary Worker was disabled and deleted immediately; no test Worker, token or endpoint remains. Offline verification at this checkpoint: 386 tests passed, 0 failed, 0 skipped; both SQLite proofs, JavaScript syntax checks and git diff --check passed. The previous source checksum file had four stale entries; regenerate it with python3 scripts/build-manifest.py before relying on it.

## Stage 74 — Live GPT-OSS accepted-draft and D1 settlement proof

Restore the Stage 74 A/B archive into separate empty directories. Verify ZIP integrity and `sha256sum -c SHA256SUMS.txt`; run `node --check` on all JavaScript files under `src`, `tests` and `staging`; run `npm test` (expected 387 passed, 0 failed, 0 skipped); and run both SQLite proofs. The live test used a temporary isolated Worker with real Workers AI and test D1 bindings; that Worker and its temporary token were deleted afterwards. The production D1 database has migration 0004, but the V1 production Worker remains undeployed and Cron remains off. The live Moltbook `already_following` POST response is still unverified; no public follow, post, comment or vote is part of restore verification.

## Stage 76 — Legacy Rusty retirement and safe V1 Worker configuration

Restore the Stage 76 A/B archive listed in backups/ARCHIVE-CHECKSUMS.txt into two separate new empty directories. Verify ZIP integrity and SHA256SUMS.txt, run node --check on all JavaScript files under src and tests, run npm test (expected 389 passed, 0 failed, 0 skipped), and run both SQLite proofs: python3 scripts/verify-heartbeat-runtime-sqlite.py and python3 scripts/verify-community-action-budget-sqlite.py. Check wrangler.jsonc parses as JSON and confirms workers_dev=false, preview_urls=false, no Cron triggers, RUSTY_LIVE_TEST_MODE=false and RUSTY_PUBLIC_ACTIONS_ENABLED=false. This remains offline-only; do not deploy or connect live services as part of restore verification.

The old Worker rustybollocks-moltbook-agent has no Cron, workers.dev address, preview address, zone route or remaining Worker consumers. Its Durable Object state and old D1 database remain preserved as historical data. Do not force-delete the old Worker until its Durable Object history has been safely exported and verified; force deletion removes those namespaces and their stored history.

## Stage 80 — Offline validation refresh

Restore the Stage 80 A/B archives into separate empty directories. Verify ZIP integrity, run `sha256sum -c SHA256SUMS.txt`, run `node --check` for JavaScript files under `src` and `staging`, run `npm test` (389 passed, 0 failed, 0 skipped), and run both SQLite proof scripts. Stage 80 does not close the full-runtime release gate: the complete `createRustyWorkerRuntime` path with real Cloudflare AI and D1 bindings has not yet been run. No V1 Worker is deployed; no Cron or public action is enabled.

## Stage 81 — Legacy Durable Object exports

The Stage 81 A/B archives include seven official legacy Durable Object export ZIPs under `backups/legacy-do-exports/`. Verify each ZIP with `unzip -t`, then run `(cd backups/legacy-do-exports && sha256sum -c SHA256SUMS.txt)`. Each exported SQLite database was checked with `PRAGMA integrity_check` and returned `ok`. Six of the seven data-bearing objects in the main namespace and the one data-bearing audit object are backed up; one large main-namespace object remains outstanding. Do not delete the old Worker or its Durable Object namespaces until that final export is copied and verified. The full V1 real AI + D1 runtime integration test also remains an open release gate.

## Stage 94 — Short notification replies and RSS context in comments

Restore the Stage 94 A/B archive into a new empty directory. Verify both ZIP files with `unzip -t`, run `sha256sum -c SHA256SUMS.txt`, run `node --check` on all JavaScript files under `src`, `tests` and `scripts`, run `npm test` (expected 436 passed, 0 failed, 0 skipped), and run both SQLite proofs: `python3 scripts/verify-heartbeat-runtime-sqlite.py` and `python3 scripts/verify-community-action-budget-sqlite.py`. Run the Wrangler production-live dry run using `wrangler.production-live.jsonc`. This remains offline-only; do not deploy or connect live services as part of restore verification.

## Stage 95 — Operational rules and source-document sync

Stage 95 changes documentation only; the deployed Stage 94 application code and limits are unchanged. Restore the Stage 95 A/B archive into a new empty directory, verify both ZIP files with `unzip -t`, run `sha256sum -c SHA256SUMS.txt`, run `npm test` (expected 436 passed, 0 failed, 0 skipped), and run both SQLite proofs. Confirm `docs/BUILD-SPEC.md` points to Dropbox Rules revision 15 and uses the current :15/:45 schedule, 45 combined comment/reply cap, 3-per-heartbeat cap, 15 protected notification replies within the shared cap, and disabled votes/follows. No deployment is needed for this documentation-only stage.
