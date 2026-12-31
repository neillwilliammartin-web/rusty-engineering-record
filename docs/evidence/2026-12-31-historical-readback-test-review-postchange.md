# Historical readback fixture — post-change test review

**Recorded:** 2026-12-31T04:53:30Z UTC

- Updated the negative fixture to assert the actual earlier fail-closed message emitted by `readWorkflowInventory()`.
- No production logic or allowlist entry changed.
- The exact-head full suite and fast feedback must rerun; no merge or deployment is permitted until green.
