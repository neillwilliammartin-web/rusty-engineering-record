# Stage 69 — Live GPT-OSS and D1 usage settlement test

## Purpose

Verify one small GPT-OSS inference and Neuron reservation/settlement against the existing isolated V1 test database. No production database or Worker was changed.

## Fresh account-wide AI usage check

Cloudflare GraphQL `aiInferenceAdaptiveGroups` was queried for the full UTC day, across all models and request sources. The returned snapshot showed 174.989 Neurons across 16 requests. The V1 planned daily workload is 6,821 Neurons, leaving a projected 3,004 Neurons (30.0%) after that workload, above the required 25% margin. Analytics can lag; do not treat this snapshot as a real-time meter. The live test inference returned its own measured Neuron usage.

## Test database migration finding

- Test database: `rusty-balls-v1-final-test` (`01038e90-c6ad-45eb-bc08-f59260d156c4`).
- It had migrations 0001–0003 but was missing migration `0004_ai_usage_source.sql`.
- The missing column caused the first settlement attempt to fail after a reservation was created. The outcome of that first inference was not independently confirmed, so its reservation was conservatively settled at the full 27-Neuron estimate with `usage_source='estimated'`. No pending reservation remains.
- Applied the exact migration 0004 SQL to the test database only. Readback confirmed the `usage_source` column exists.

## Successful live test

- Used the isolated test database only; it was empty before the first test reservation.
- Reserved 27 Neurons in `aiVerificationChecks`, with the shared `aiNeurons` parent cap.
- Called the real `@cf/openai/gpt-oss-120b` Workers AI REST endpoint once with a small, non-public writing test.
- Cloudflare returned a measured usage of `6.659069061279297` Neurons and a short response.
- Settled the D1 row with `actual=6.659069061279297`, `status='settled'`, and `usage_source='measured'`. Readback confirmed all values.
- The test database now contains two settled test rows: 27 estimated (first uncertain attempt) and 6.659069 measured (successful second attempt), total 33.659069 Neurons; zero pending rows.
- No Moltbook request or public action was made.

## Production database release blocker

The separate `rusty-balls-v1-live` database was inspected read-only. It has 238 runtime records and zero usage reservations, but its `rusty_usage_reservations` table is also missing the `usage_source` column from migration 0004. The production database was not modified. Before any V1 runtime deployment or live AI use through that database, migration 0004 must be applied to the production database under an explicit deployment approval, then verified by readback.

## What this proves — and what it does not

This proves that the real GPT-OSS endpoint returned measured Neuron usage and that the isolated D1 database stored the measured settlement after migration 0004. The offline V1 tests also verify the actual writer and repository code paths. It does not yet prove the complete deployed V1 Worker `env.AI` binding plus D1 repository path end-to-end. No additional test Worker was created for this stage.

## Safety

- Strict £0; no paid plan, add-on, provisioning or billing change.
- No production D1 writes, Worker deployment, Cron, heartbeat, public Moltbook action or secret exposure.
- The existing read-only staging Worker remains separate, with workers.dev disabled, previews off, Cron empty, and no D1/AI binding.
