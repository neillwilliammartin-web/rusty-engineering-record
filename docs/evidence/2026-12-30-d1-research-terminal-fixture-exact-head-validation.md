# Exact-head validation — research terminal fixture correction

**Recorded:** 2026-12-30T17:44:19.191Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Validated source head:** `dd2adbab5c53f94645b099f2c6049301bd66aec0`

All five required workflows completed successfully on the exact source head:

| Gate | Workflow run | Result |
|---|---:|---|
| Source CI / full offline suite | 52805076249 | PASS |
| First-pass writing regression | 52805076422 | PASS |
| Independent Cron wake watchdog | 52805076723 | PASS |
| Offline candidate CPU profile | 52805076348 | PASS |
| Fast PR feedback | 52805076266 | PASS |

The previously failing terminal-cache fixture now clears `claimToken`, `claimedBy` and `claimExpiresAt` to null, matching the real terminal transition. The validator and SQL compare-and-swap predicate were not weakened or changed for this fixture correction.

This is offline/source validation only. The offline CPU profile is not production CPU evidence. The PR remains draft, open, unmerged and undeployed. No production Cloudflare/D1/Worker/Workflow call, migration, public Moltbook action, synthetic heartbeat, merge or deployment was performed.

Release blockers remain: universal pre-execution D1 admission is incomplete; production job-history count is unverified; account-wide Insights completeness is unproven; production CPU acceptance is not evidenced; research/learning migration/index work is unapplied and separately gated. The PR description also contains a stale `:10/:40` schedule statement that conflicts with canonical `:15/:45` UTC and must be corrected before release.
