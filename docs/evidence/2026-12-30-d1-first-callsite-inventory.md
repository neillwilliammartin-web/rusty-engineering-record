# D1 `.first()` call-site inventory and safe conversion plan

**Recorded:** 2026-12-30T13:14:23.423Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed head:** `80f4c1261e02957984575994d89461bdd5f78011`

## Scope

Re-read the current branch's D1 usage-meter implementation and test, plus the D1 heartbeat repository, research repository, community-action budget repository, and Worker operation-mode preflight. This is a source inventory, not a claim that every `.first()` call in the entire repository has been found.

## Confirmed wrapper defect

The generic metered statement wrapper implements `.first()` by calling provider `.all()`, then discarding all but the first returned row. This preserves a familiar return shape but can materialise all matching rows and therefore changes the caller's requested execution behaviour. The existing unit test explicitly expects that substitution.

## Reviewed call-site classes

- **Heartbeat repository:** primary-key lookups by `(record_type, record_id)` and by reservation `id`; explicit `LIMIT 1` lookups for idea-use/post-draft secondary keys; aggregate COUNT/SUM statements that return one row; single-row `INSERT ... RETURNING` statements. Two idempotency-key lookups have no SQL limit and need an explicit `LIMIT 1` before conversion to an `.all()` path.
- **Research repository:** the discovery-context statement is a scalar aggregate projection; joined-conversation selection has an explicit `LIMIT 1`; record-ID lookups have `LIMIT 1`; schedule lookup has `LIMIT 1`. The discussion-candidate selector still needs its final SQL tail checked before classification.
- **Community-action budget repository:** idempotency-key lookup needs explicit `LIMIT 1` unless the deployed schema proves a unique constraint; the single-row `INSERT ... SELECT ... RETURNING` path can return at most one inserted row; shared-usage SUM is an aggregate single-row result.
- **Worker operation-mode preflight:** the `(record_type, record_id)` key is the runtime-record composite primary key, but the SQL should state `LIMIT 1` explicitly before using `.all()`.

## Safe correction shape

1. Change the generic adapter's `.first()` to call the provider's native `.first()`, preserve the provider's row/column/null shape, and record metadata as unknown because `.first()` does not return D1 row counters. Preserve and rethrow provider errors while recording unknown.
2. Convert only reviewed internal repository call sites to an explicitly named bounded-row helper that uses `.all()` and takes its first result. Every SELECT must have a reviewed single-row guarantee (primary/unique key, explicit `LIMIT 1`, or aggregate shape); every RETURNING query must be a single-row write. Add explicit `LIMIT 1` to the two unbounded idempotency lookups and any other query whose uniqueness is not guaranteed by schema.
3. Keep any remaining generic `.first()` call on native provider semantics; its missing metadata must remain unknown and fail closed. Do not fabricate zero/one-row usage.
4. Update fake D1 adapters and regression tests to distinguish provider `.first()` from `.all()`, cover row/column/null shapes, unknown metadata, errors, and multi-row results.

## Current disposition

No code change has been made for this finding yet. The existing test codifies the substitution, and a blanket switch to native `.first()` would mark ordinary heartbeat metering unknown until internal callers are converted. Do not apply a partial wrapper-only change that would silently disable the governor. Continue with complete caller/schema classification and exact-head tests. PR #1611 remains draft, unmerged and undeployed. No production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay, or public Moltbook action was performed.

## Schema and selector follow-up

**Recorded:** 2026-12-30T13:15:11.555Z UTC

- Migration 0003 defines `rusty_runtime_records` with primary key `(record_type, record_id)` and a partial unique index on `(record_type, idempotency_key)` when the key is non-null. Therefore the heartbeat repository's record-ID and idempotency-key lookups are provably single-row from the deployed schema.
- Migration 0002 defines `rusty_community_action_reservations.idempotency_key` as the primary key. The community budget's `getByKey` lookup is therefore single-row.
- Migration 0001 defines `rusty_research_records.id` and `rusty_research_schedules.name` as primary keys.
- The discussion-candidate selector does not use `.first()`; it already uses `.all()` over an explicit candidate window. The joined-conversation selector uses an explicit final `LIMIT 1`.
- The remaining first-row classes in the reviewed repositories are therefore bounded by a declared primary/unique key, an explicit `LIMIT 1`, an aggregate returning one row, or a single-row write with `RETURNING`. This supports conversion to a specifically named bounded-row helper, provided each SQL call is kept in the reviewed inventory and the helper's tests assert the bound.
