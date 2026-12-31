# Daily governor query catalogue — post-change audit

**Recorded:** 2026-12-30T13:50:13.825Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Change:** Four daily-governor SQL operations now have stable catalogue IDs and exact templates. Their fixed record types, UTC day keys, canonical timestamps, and JSON state identity are checked before provider preparation. The next-day record key is constrained to the actual following UTC day or the explicit no-next-day sentinel. The production operation-mode preflight and daily governor share one combined catalogue.

**Follow-up correction:** Review of the first committed implementation found the UTC-day regular expression was over-escaped in the new validator. It was corrected before relying on this change, and the validators were tightened so inserted/updated payload timestamps must match their SQL bindings. This is recorded as a source correction, not as a test result.

**Safety:** Source-only GitHub edits. No production Cloudflare/D1 calls, migrations, deployments, synthetic heartbeats or Moltbook actions. Exact-head CI is still pending.