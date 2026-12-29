# D1 `.first()` metadata-adapter call-site audit

**Recorded:** 2026-12-29T23:34:00Z UTC  
**Source head reviewed:** `97c73db9b2236b524f339ea09624b45cf3cc3265`  
**Scope:** source-only audit of every `.first()` call routed through the Phase 1 metered D1 repositories. No Cloudflare/D1/KV call or production activity.

## Why this audit was needed

Cloudflare's current prepared-statement documentation says:
- `.first()` returns only the first row as an object and does not return metadata;
- `.all()` returns all rows plus metadata;
- `.first()` does not alter the SQL query, and Cloudflare recommends adding `LIMIT 1` to improve performance where appropriate.

The Phase 1 meter uses `.all()` internally for `.first()` calls so it can record `meta.rows_read` / `meta.rows_written`, then returns only the first row or requested column to the existing caller. This preserves the caller-visible result shape, but can fetch more result rows into the Worker than the original `.first()` caller receives if its SQL can return multiple rows.

References:
- https://developers.cloudflare.com/d1/worker-api/prepared-statements/
- https://developers.cloudflare.com/d1/worker-api/return-object/

## Current production repository call-site categories

The metered runtime passes the same wrapper to three repositories: heartbeat persistence, research persistence, and community-action budget persistence. The source audit classified every concrete `.first()` query in those repositories:

| Query category | Why it returns at most one row |
|---|---|
| Runtime record lookup by `(record_type, record_id)` | Composite primary key |
| Runtime duplicate lookup by idempotency key | Existing unique partial index for that record type/key |
| Research record lookup by `id` | Primary key |
| Research secondary/tertiary key lookup | Unique index and explicit `LIMIT 1` |
| Usage reservation lookup by `id` | Primary key |
| Community reservation lookup by `idempotency_key` | Primary key |
| `INSERT ... RETURNING` for a single reservation/event/report identity | One insert/update result at most; uniqueness/conflict key is singular |
| Count/sum or JSON aggregation query | Aggregate without `GROUP BY` returns one aggregate row |
| Next joined-conversation work unit | Explicit `LIMIT 1` |
| Schedule lookup | Explicit `LIMIT 1` |

No current metered `.first()` call was found that can return an unbounded multi-row result set to the wrapper. The two aggregate research-context queries return one aggregate row. The query that returns a list of due joined conversations correctly uses `.all()` with an explicit 200-row maximum.

## Existing test coverage

`tests/persistence/d1-usage-meter.test.js` verifies that:
- `.first()` uses the metadata-bearing path rather than calling the provider's metadata-free `.first()`;
- the wrapper returns only the first row;
- optional column selection returns the same scalar shape;
- no-row results return `null`;
- provider row counters are added exactly once.

The fake fixture includes two matching rows, confirming that the second row is not exposed to the original caller. The source audit above separately verifies that current production query call sites are bounded to one result.

## Decision

**No source change is required for current call sites.** The adapter's extra result materialisation is bounded to one row or one aggregate result in the audited production repositories, so no unbounded result-fetch regression was found in the current implementation. This conclusion is limited to current call sites; it does not claim that `.all()` and `.first()` are generally interchangeable.

Future code review rule: every new `.first()` query passed through the metered wrapper must be demonstrably single-row by primary/unique key, aggregate shape, or explicit `LIMIT 1`. If not, add a safe SQL limit where semantics allow or redesign the metadata collection; do not silently add an unbounded `.first()` query.

No production D1 row-read savings or cost change is claimed from this audit.
