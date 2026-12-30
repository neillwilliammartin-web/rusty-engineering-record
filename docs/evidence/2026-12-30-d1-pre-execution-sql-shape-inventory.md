# D1 pre-execution SQL shape inventory — follow-up

**Recorded:** 2026-12-30T13:32:14.026Z UTC  
**PR:** #1611  
**Reviewed source head:** `836529980818f7f88d03fec775c262c937cce3ae`  
**Scope:** offline source inspection only

## Repository-wide binding scan

Enumerated all 91 JavaScript modules under `src/` at the reviewed head. Searched for D1 execution entry points (`prepare`, `batch`, `exec`, `withSession`) through the database variables used by the application.

The standard production D1 call paths are concentrated in:
- `src/worker/index.js` — operation-mode preflight.
- `src/persistence/d1-heartbeat-repository.js` — primary heartbeat, job, reservation, notification, and record persistence.
- `src/persistence/d1-daily-governor.js` — account snapshot and governor state reads/CAS writes.
- `src/research/d1-community-action-budget.js` — community reservation and budget reads/writes.
- `src/research/d1-research-repository.js` — research records, schedules, and cleanup.
- `src/persistence/d1-usage-meter.js` — the wrapper's underlying provider calls.

No direct `env.DB` call was found in the ordinary production Worker modules outside the preflight/runtime construction path. The isolated-test and local-workflow-test entrypoints contain direct D1 calls, but are separate test/diagnostic entrypoints and need their own config/export boundary proof before claiming universal coverage across every deployed Rusty Worker.

## Query-shape findings

1. **Dynamic helper SQL:** heartbeat and research repositories use helper functions that accept SQL strings. A guard cannot safely infer boundedness from a method name or from `LIMIT` alone. It must receive an exact approved query identity and validated bound parameters, or parse and prove the full query shape.
2. **Bounded candidate windows:** job history, usage reservations, community reservations and research discussion candidates contain explicit finite windows or overflow sentinels. These require policy entries that preserve their current maximums and overflow behaviour.
3. **Aggregates and joins:** daily governor record reads, budget snapshots and recovery aggregates have small outputs, but output cardinality is not a scan-cost proof. The policy must establish each indexed input range and join cardinality.
4. **Batch writes:** heartbeat reservation counters, notification checkpoint updates, notification expiry transitions and research checkpoint cleanup use `db.batch()`. Admission must validate every statement before invoking the provider batch. One unknown statement must deny the entire batch before any statement executes.
5. **Writes and RETURNING:** `run()` operations and batch statements can scan/update multiple rows even when their returned metadata is small. The policy must classify their WHERE keys, update candidate ceilings and write ceilings separately.
6. **Other provider methods:** generic `first()` and `raw()` do not expose the same row metadata as `all()`; native `.first()` is now preserved and marked unknown. `exec()` and `withSession()` remain pass-through execution surfaces inside the meter and must be explicitly covered or denied by a pre-execution policy.

## Why a generic SQL guard is not yet safe to add

The repositories currently call `db.prepare(sql)` through helpers that dynamically assemble a finite but nontrivial set of statements. A blanket allowlist of table names, a regex for `LIMIT`, or a result-row ceiling would create false safety: a small result may still require an unbounded scan, and a batch may contain one unsafe statement among safe ones.

The correct next design is a **closed query catalogue**: stable query IDs at repository call sites, with explicit operation class, exact SQL template, bind validation, schema/index evidence, candidate ceiling and expected batch membership. The wrapper must reject an unknown ID before `db.prepare`, and reject a batch unless every statement is catalogued and individually admitted. This requires refactoring repository helpers to pass query IDs, followed by tests that assert the underlying fake provider receives zero calls for unknown or over-bound requests.

## Release status

- No source changes were made during this inventory.
- No live Cloudflare call, production D1 read/write/migration, deployment, synthetic heartbeat or public Moltbook action was performed.
- PR #1611 remains draft/open/unmerged/undeployed.
- Universal deny-before-execution SQL admission remains a release blocker.
