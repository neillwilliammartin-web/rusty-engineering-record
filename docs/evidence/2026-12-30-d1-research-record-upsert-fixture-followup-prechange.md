# Research-record upsert fixture — follow-up pre-change audit

**Recorded:** 2026-12-30T17:53:08.384Z UTC
**PR:** #1611
**Reviewed head:** 2b7efc3384c3fb605c9fe18dc8da5019b05599fb
**Affected test:** `tests/research/d1-repository.test.js` — “D1 adapter saves and filters research with bound values”

## Follow-up finding

The first fixture correction canonicalised the injected `clock()` timestamp, but the same test still supplied non-canonical `createdAt` values ending in `Z` without milliseconds. The strict `validResearchTimestamp()` validator checks that parsing and re-serialising yields the identical timestamp, so those input bindings are also correctly rejected before provider prepare. The exact-head CPU profile confirms the same test still fails.

## Planned correction

Canonicalise both test record `createdAt` values to full `toISOString()` form:
- `2026-12-07T09:00:00.000Z`
- `2026-12-07T09:01:00.000Z`

Keep the production validator strict. No SQL or production code change is needed for this fixture failure. Re-run exact-head Source CI, fast feedback and offline CPU profile after the correction. No live Cloudflare/D1 or production action.
