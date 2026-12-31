# Heartbeat repository D1 admission coverage — pre-change audit

**Recorded:** 2026-12-30T18:54:14.310Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed branch head:** `c5f63f537d289bec82c466a64c4a07bec68f096d`

## Finding

The latest D1 review confirms that catalogue admission is only partial in `src/persistence/d1-heartbeat-repository.js`.

The repository defines three generic helpers:

- `firstBounded(sql, ...values)` calls `db.prepare(sql)` directly, then `.bind(...values).all()`.
- `all(sql, ...values)` does the same for multi-row reads.
- `run(sql, ...values)` directly prepares and runs writes.

These helpers remain used across job creation/update, notification state, action-intent/outcome recovery, public-action reservations, usage accounting and research checkpoint persistence. The file still contains numerous generic helper call sites, including interpolated SQL statements. This means the query catalogue does not yet enforce default-deny admission across the heartbeat repository.

The separate admitted helpers (`allAdmitted`, `firstAdmitted`, `runAdmitted`) correctly validate known query IDs and bindings before provider prepare, but they do not protect SQL that continues through the generic helpers.

The same pattern is present in the metered database wrapper: `createMeteredD1Database.prepare(sql)` currently permits arbitrary SQL and only meters its result afterwards. Usage metering is not pre-execution admission.

## Safety impact

- A query can reach D1 without its exact SQL shape and bindings passing the shared admission catalogue.
- Post-execution usage accounting cannot prevent an unbounded or unintended query from running.
- The existing per-query admission tests do not establish universal repository coverage.
- Do not describe D1 admission as complete or the account-wide governor as universally enforcing pre-execution limits.

## Required repair plan

1. Inventory every generic `all`, `run` and `firstBounded` call in the heartbeat repository, including dynamically assembled SQL.
2. Give each fixed query shape a stable catalogue ID and explicit binding validator. For dynamic SQL, replace interpolation with a finite set of fixed catalogue entries or a reviewed bounded query builder; never admit arbitrary SQL strings.
3. Convert every call site to the admitted helpers, retaining row-window limits, index choices, ordering, idempotency and transaction semantics.
4. Add provider-boundary tests proving unknown query IDs and invalid bindings fail before `db.prepare()`; test each admitted query family for its expected SQL and bindings.
5. Change the metered database wrapper's ordinary `prepare(sql)` surface to fail closed when used by production repositories, while preserving only explicitly approved non-production test adapters if needed. Ensure admitted statements are the only production path.
6. Repeat the audit across the research repository, community-action budget repository and daily governor; their admitted helpers are useful, but their raw fallback `db.prepare()` paths and any generic SQL helpers must also be checked at the actual provider boundary.
7. Only claim universal admission after a repository-wide search and provider-boundary test prove there are no production bypasses.

## Current validation and production boundary

At this audit, PR #1611 remains open and draft. On branch head `c5f63f537d289bec82c466a64c4a07bec68f096d`, first-pass writing regression, independent Cron watchdog and offline CPU profile have passed; Source CI and Fast PR feedback were pending. Earlier passing runs on older commits do not validate this head.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

The CPU rule remains separate: pre-deployment CPU evidence is observe-only; strict below-10-ms Cron and direct Workflow-step acceptance must be measured from natural production heartbeats after an authorised deployment. No automatic rollback.
