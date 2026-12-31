# Historical readback allowlist test assertion — pre-change audit

**Recorded:** 2026-12-31T04:52:30Z UTC  
**Candidate head:** `e5890dd78a6f0c5a6548f7118628338eea1b666e`  
**Source CI:** [52904198541](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52904198541)  
**Fast feedback:** [52904198494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52904198494)

## Finding

The new exact historical incident test successfully verifies all five IDs against the allowlist and successfully rejects changed error text and changed Workflow version. The full offline suite completed 2,836 tests successfully and failed only this test's final negative assertion.

The negative case intentionally omits one of the five verified IDs. The production verifier fails closed earlier in `readWorkflowInventory` because the verified-error count no longer matches the aggregate errored count, with the message `A Cloudflare Workflow has active or errored instances; wait for clean completion or reconcile the exact historical failure before release.` The test incorrectly expected the later message `current-day Workflow instance is failed`.

This is a test expectation mismatch, not a release-gate or allowlist defect. The actual fail-closed behavior is stronger and correct.

## Planned correction

Change only the expected error regex in the negative test to match the earlier aggregate inventory rejection. Retain the negative case, the missing-ID condition, and every production verification check unchanged. Add an explanatory assertion message. No production code, allowlist entry, release condition or request limit changes.
