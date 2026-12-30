# Job-candidate sentinel test regex — pre-change audit

**Recorded:** 2026-12-30T18:41:04Z UTC  
**PR:** #1611  
**Reviewed head:** `e9ca6e532f448b1b004f9a1ed389d1d59f32c8ef`  
**Workflow run:** `52815195580` — Source CI, job `163486728623`

## Finding

The full suite now reports 2,740 passed and one failed. The sole failure is the new job-candidate sentinel test. The assertion source contains `replace(/\\s+/gu, ' ')`, which matches a literal backslash followed by `s`, not whitespace. Consequently the captured, correctly formatted multiline SQL is not normalised before comparison.

The implementation itself returned the expected fixed indexed SQL and the expected 5,001 binding. The provider-boundary invalid-limit test passed. The failing assertion is test-only.

## Planned correction

Change the test regex to the actual JavaScript whitespace expression `/\s+/gu`, preserving the exact normalised SQL comparison and the separate binding assertion. Then rerun the full exact-head suite.

No production D1, Cloudflare API, Worker, Workflow or Moltbook operation was performed.
