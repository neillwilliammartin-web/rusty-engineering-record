# Exact-history negative tests — pre-change review

**Recorded:** 2026-12-31T04:55:00Z UTC  
**PR:** #1654  
**Reviewed head:** `213837ae80295bffc32d88a858b623e72563d039`

The second full-suite run exposed that the two negative fixtures fail at different validation layers:
- The older 28–29 December fixture has a current-day list entry with a missing verified ID; it reaches `readWorkflowInstances()` and must expect “current-day Workflow instance is failed”.
- The newer 30–31 December fixture has a Workflow inventory errored-count mismatch; it is rejected earlier by `readWorkflowInventory()` and must expect “active or errored instances”.

The previous test-only edit changed the first assertion instead of the second. Both production guards are correct; update each assertion at its own validation layer. No verifier logic or release policy change.
