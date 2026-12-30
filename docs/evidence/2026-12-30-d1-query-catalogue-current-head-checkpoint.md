# D1 query catalogue implementation checkpoint

**Recorded:** 2026-12-30T13:37:34.440Z UTC  
**PR:** #1611  
**Reviewed branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed PR head before this documentation commit:** `59e21a3dd2b7353217e383111b46d8d469ff6682`  
**Scope:** offline source inspection only; no production calls.

## Current provider boundary

The generic wrapper in `src/persistence/d1-usage-meter.js` still calls the provider immediately from `prepare(sql)`; therefore it cannot reject unknown SQL before provider preparation. The wrapper currently denies `.raw()`, database `.exec()` and `.withSession()`, while `.all()`, `.run()`, native `.first()` and `.batch()` remain callable and are only metered after completion.

## Rechecked standard-path prepare sites

At the reviewed head, the following current files and blob SHAs were inspected:

| File | Blob SHA | Lines | Direct `.prepare()` source sites |
|---|---|---:|---:|
| `src/worker/index.js` | `440d8694fe2553365ae59d30cc2710228666c117` | 265 | 1 |
| `src/persistence/d1-heartbeat-repository.js` | `cb6988a18be2f8e0468ee868741439f2e7899802` | 2,903 | 9 |
| `src/persistence/d1-daily-governor.js` | `bc8e0e7160dfc75dbab0ce84bcc80c4f284fad98` | 744 | 4 |
| `src/research/d1-community-action-budget.js` | `86ac5ac660546cee6a15c312efe299be2b0be910` | 381 | 6 |
| `src/research/d1-research-repository.js` | `7688589199818b5b87b0c40d0011e4e00eacac02` | 822 | 6 |
| `src/persistence/d1-usage-meter.js` | `0ff509dd7edf90342f50fbf038eeda1b8971539c` | 194 | 1 provider boundary |

The repository helper sites are not a complete query catalogue: several accept SQL strings, so the number of source callsites is not the number of distinct SQL templates. The heartbeat repository also constructs statements for batches. The D1 runtime composes these repositories but has no direct `.prepare()` call in its own source.

## Safe implementation sequence

1. Introduce an explicit admitted-statement capability which carries a stable query ID and the exact prepared SQL/bind contract. Do not let callers create an admitted capability from arbitrary SQL.
2. Convert one repository family at a time, preserving its exact SQL and existing boundedness/overflow checks.
3. Make the provider wrapper reject ordinary `prepare(sql)` before provider invocation. Only the internal catalogue path may reach provider `prepare()`.
4. Admit batches atomically: every member must be an admitted statement from the same database wrapper; reject the whole batch before provider `batch()` otherwise.
5. Add fake-provider counters for unknown IDs, SQL mismatch, invalid binds, over-bound parameters, foreign statements and mixed safe/unsafe batches. Each denial must prove zero provider prepare/batch calls.
6. Do not enable the default-deny boundary until all standard production callsites and any deployed test/diagnostic entrypoints are migrated and verified. No fallback to permissive metering.

## Status

This is a current-head implementation checkpoint, not proof that admission has been implemented. The universal SQL pre-execution guard remains a hard release blocker. No production D1 access, migration, Worker deployment, heartbeat, or Moltbook public action was performed.
