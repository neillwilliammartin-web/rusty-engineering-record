# D1 catalogue follow-up — heartbeat repository migration boundary

**Recorded:** 2026-12-30T13:40:58.645Z UTC  
**PR:** #1611  
**Reviewed head:** `b40ebb64cee7203d87b3a1c3e33138bf160e7b16`

## Exact-head workflow status

- First-pass writing regression: passed.
- Source CI: in progress.
- Fast PR feedback: in progress.
- Independent Cron watchdog: pending/in progress.
- Offline CPU profile: in progress.
- No latest-head workflow is yet complete for the new catalogue and batch-admission code. No test-pass claim is made.

## Heartbeat repository boundary re-read

- `src/persistence/d1-heartbeat-repository.js` blob: `cb6988a18be2f8e0468ee868741439f2e7899802`.
- `src/persistence/d1-usage-meter.js` blob: `f9dd4792703e02a9a63b906f71a890f5830399e4`.
- Repository-local helpers `firstBounded(sql,...values)`, `all(sql,...values)` and `run(sql,...values)` accept SQL strings and invoke `db.prepare()`; they are used throughout the 2,903-line repository. Converting only their definitions without migrating every SQL template would not create a closed catalogue.
- The daily usage reservation function creates 2 or 4 SQL statements directly and calls `db.batch(statements)`. It needs stable IDs for both the base pair and AI pair, exact SQL templates, bounded parameter validation, and an atomic batch-admission route.
- The generic catalogue constructor currently accepts entries from its caller. It is a primitive, not by itself a security boundary. The trusted production catalogue must be owned by the persistence module/worker composition and must not accept caller-provided arbitrary SQL as an approved entry.
- Current standard runtime still has legacy prepare/batch paths. Universal default-deny remains unimplemented and must not be claimed complete.

## Safe next implementation sequence

1. Inventory each repository SQL template and every helper callsite, including dynamic fragments, and record exact IDs/parameters.
2. Move the trusted catalogue registry into a closed module with no production caller-controlled registration.
3. Convert daily reservation batch to fixed catalogue IDs and `batchAdmitted()`; prove invalid later members cause zero provider calls.
4. Convert remaining heartbeat repository queries in reviewable groups, then research/community repositories and Worker preflight composition.
5. Only after complete migration, make legacy prepare/batch reject before provider access and prove all standard runtime paths pass.

No production D1 calls, migration, Cloudflare API calls, Worker deployment, synthetic heartbeat, or Moltbook public action.
