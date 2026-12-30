# Latest full-suite failures — pre-fix audit

**Recorded:** 2026-12-30T18:37:09Z UTC  
**PR:** #1611  
**Reviewed branch head:** `585f2ac069d870463e0a160037427f0cc9b3432c`  
**Workflow run:** `52814458919` — Rusty source CI  
**Job:** `163484267068`

## Result

The full offline suite ran 2,741 tests: 2,737 passed and 4 failed. The targeted research/editorial stage passed 192/192, and the release-approval validator passed 11/11.

## Four failures and causes

1. `tests/persistence/d1-heartbeat-repository.test.js`: the job-candidate sentinel implementation returned the intended fixed SQL with line breaks, while the new assertion expected a whitespace-flattened literal. This is a test assertion formatting defect; the query ID, fixed 5,001 binding and provider-boundary denial were reached.
2. `tests/release-workflow-staging.test.mjs`: the pending-CPU release test still expected the old pre-deployment requirement `scheduledCpuTargetMet == true`. That assertion conflicts with the newly intended observe-only repair-forward gate.
3. `tests/release-workflow-staging.test.mjs`: the :15/:45 guard test expected an older exact shell-text layout. The current guard calculates seconds within the hour and chooses :15, :45 or the next hour's :15; the regression should assert that actual logic and reject :10/:40.
4. `tests/scripts/verify-rusty-cloudflare-free-reserve.test.js`: the new observe-only CPU test passed `stepCpuMs: 10` to `graphqlResponse()`, but that helper did not forward the option to `buildWorkflowStepEvents()`; the fixture therefore retained its default 1 ms.

## Planned corrections

- Normalise whitespace in the sentinel SQL assertion without weakening its exact SQL or binding checks.
- Update the pending-CPU release test to assert observe-only preflight, preserve explicit pending evidence, and allow measured over-target CPU to proceed as a repair-forward candidate.
- Assert the current idle-guard arithmetic rather than a brittle old shell snippet.
- Forward the per-step CPU fixture value through the test helper so the observe-only test actually exercises 10 ms.
- Rerun the complete exact-head suite; do not claim validation until all required workflows pass.

No production Cloudflare or D1 operation, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
