# Research-record upsert test fixture — pre-change audit

**Recorded:** 2026-12-30T17:52:07.604Z UTC
**PR:** #1611
**Reviewed head:** 31211b04f35e8a7b5107ef0397fef507be1c387e
**Affected test:** `tests/research/d1-repository.test.js` — “D1 adapter saves and filters research with bound values”

## Observed failure

The exact-head Source CI, fast PR feedback and offline CPU profile all fail because the same focused test rejects its first `saveResearchRecord()` call with:

`d1-query-bindings-not-admitted:research-record-upsert`

The test supplies `clock: () => '2026-12-07T10:00:00Z'`. The new catalogue validator requires canonical ISO timestamps, including milliseconds, by checking that parsing and serialising the value produces the identical string. The fixture timestamp is valid as a date but is not in that canonical representation. The production default clock uses `toISOString()`, so this is a fixture mismatch, not evidence that the upsert SQL or its binding order is wrong.

## Planned correction and boundaries

- Change only the test clock fixture to `2026-12-07T10:00:00.000Z`.
- Keep the strict production timestamp validator unchanged.
- Preserve the exact SQL, seven binding positions, payload checks and provider-boundary denial behaviour.
- Re-run exact-head Source CI, fast feedback and offline CPU profile before claiming the fix passes.
- No live D1, Cloudflare, Worker, Workflow, Cron, Moltbook or production action.
