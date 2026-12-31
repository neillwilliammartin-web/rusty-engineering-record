# Historical readback allowlist test assertion — post-change audit

**Recorded:** 2026-12-31T04:53:15Z UTC  
**Branch:** `fix/rusty-exact-readback-error-history-20261231`  
**Pre-change head:** `68ced77d0a0c1ab7b1c8c3ae0821bd3e1b1fb899`

- Updated only the missing-ID negative test's expected error regex to match the verifier's earlier aggregate inventory mismatch rejection.
- The test still proves that omitting one exact historical ID blocks release. It now asserts the actual earlier fail-closed message from `readWorkflowInventory`.
- No production code, allowlist data, release admission condition, budget or quota changed.
- Fresh exact-head Source CI and fast feedback must pass before merge. First-pass writing and offline CPU checks must also pass at the exact final SHA.
