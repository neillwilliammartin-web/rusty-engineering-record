# Historical readback fixture — pre-change test review

**Recorded:** 2026-12-31T04:53:00Z UTC  
**PR:** #1654  
**Reviewed head:** `9d42b5136b21a20b377927c59243939a983e2cc9`

The full offline suite reached 2,837 passed / 1 failed. The sole failure was the negative test for omitting one exact historical Workflow ID. The production verifier correctly rejected the mismatch earlier in `readWorkflowInventory()` with the stable message “A Cloudflare Workflow has active or errored instances”; the test expected a later `readWorkflowInstances()` message. This is a test expectation mismatch, not a release-gate or source-code failure.

Decision: update the assertion to match the earlier fail-closed guard. Do not change verifier logic, the allowlist, reserve accounting, or release conditions.
