# Offline heartbeat report store prototype — 2027-01-01

Timestamp: 2027-01-01T22:15:00Z UTC  
PR: #1675, open/draft/unmerged/undeployed  
Baseline parity review: `1c7a192086ff24d81b8cca40b02a60d013160ece`

## Scope and safety

This is a fixture-only storage prototype. It is not wired into the production Activity-Control Durable Object, Worker, heartbeat reporting application or D1 projection importer. No Cloudflare, D1, KV, Durable Object, AI, Workflow, deployment or Moltbook action was used.

## Prototype

Added:
- `src/activity-control/heartbeat-report-store.js`
- `tests/unit/heartbeat-report-store.test.js`

The dedicated table `rusty_activity_heartbeat_reports` has a heartbeat ID primary key, original start timestamp, latest update timestamp and exact JSON report payload. The store exposes only:
- `save(report)` — transactional upsert with readback confirmation;
- `get(heartbeatId)` — point lookup with payload integrity checks;
- `list(limit)` — bounded latest-first list, ordered by original start timestamp descending and heartbeat ID descending.

The upsert deliberately preserves the original start timestamp on conflict, matching D1's `created_at` behaviour. It updates only the payload and update timestamp. The report payload is stored as JSON and includes any report event array supplied by the caller.

The store has no API for heartbeat leases, heartbeat state, jobs, action intents, submission receipts, public actions, AI reservations, quota grants or Workflow authority. It is not registered in the state machine and cannot affect production authority.

## Fixture tests

The new test suite covers:
- complete report payload save, point read and latest-list order;
- exact replay and same-ID update behaviour;
- preserved original creation ordering on update;
- invalid IDs/timestamps and list bounds;
- injected pre-commit crash rollback;
- injected post-commit crash and reconstruction of a fresh store instance over the same SQLite database;
- persisted JSON corruption and row/payload identity mismatch.

These are in-memory SQLite fixture tests. Reconstructing a store over the same in-memory database is not process restart, disk durability, production DO storage or D1 migration proof.

## Remaining parity gaps

This prototype proves only an isolated report payload store. It does not yet prove or implement:
1. Application-level read parity that combines report and independently stored heartbeat events.
2. The report writer's event-read boundary (up to 500 events) and exact event completeness/order.
3. Status-only stale-snapshot reporting and its restricted report schema.
4. Integration into Activity-Control request routing, lifecycle, transaction boundaries or DO migration.
5. D1-to-target projection of existing report rows with exact timestamps and readback.
6. Latest-report ordering parity under equal timestamps and all source query semantics beyond the inspected ordering clause.

Do not map `heartbeat_report` to the production projection allowlist yet. The existing classification remains unsupported-conflicting. A separate design and further fixture proof are required before integration.

## CI

The prototype commit is `dc6ddb3bc98d11fa518727775016c1cf20249415`. Its five workflows were triggered; results must be checked against this exact head before reporting pass/fail. Previous green CI does not transfer to this new code head.

## Decision

Continue only with offline tests and source parity analysis. Keep PR #1675 draft and undeployed. Do not change the D1 projection planner or any production authority flags. All production resource, AI proof, D1-independent stale runtime and account-wide DO headroom blockers remain in force.
