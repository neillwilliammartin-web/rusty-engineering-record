# Historical-error negative-test expectation — pre-change audit

**Recorded:** 2026-12-31T04:52:41.194Z UTC  
**Current branch head:** `ff21e65ed37df3f1418c3e1340c5ec8b46da8d16`  
**Failing Source CI:** [52904238131](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52904238131)

The full offline suite reported 2,836 passed and one failed. The new test's positive exact-allowlist reconciliation passed. Its negative assertion removed one verified ID and expected the narrower text `current-day Workflow instance is failed`, but the evaluator correctly stopped earlier in `readWorkflowInventory` with `A Cloudflare Workflow has active or errored instances; wait for clean completion or reconcile the exact historical failure before release.`

Decision: change only the negative test's expected error pattern to the actual earlier fail-closed inventory guard. Preserve the missing-ID scenario and all production code, allowlist identities, accounting and release gates.
