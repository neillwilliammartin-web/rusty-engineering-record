# Branch cleanup checkpoint — 2026-12-27T23:18:30.000Z UTC

## fix/ family, batch 19 — Profile A/B research and discovery budgets (10 branches)

- Ten branches screened. Nine current source/archive comparisons are identical; Profile B deferred-discovery r2 is one commit ahead of merged PR #1497 and now has a newly created exact current-tip recovery snapshot.
- PRs: #1370 closed-unmerged, #1144 merged, #1351 merged, #1070 closed-unmerged, #1497 merged, #1496 closed-unmerged, #1119 merged, #1116 closed-unmerged, #931 closed-unmerged, #1124 closed-unmerged.
- #1497 current source tip 0f265dc6909168000d7cf9973105a1962354897b is one commit beyond PR head f7d4785fd6e5148c70647a18c2550373b8220d04. Created exact archive snapshot `archive/recycle-bin/2026-12/branch-fix-profile-b-deferred-discovery-status-20261227-r2-current-0f265dc6`; readback comparison is identical. Original source and PR-head archive remain unchanged.
- Preserve closed-unmerged #1370, #1070, #1496, #1116, #931 and #1124. The optional fallback/retry/extra-lane work in #1119/#1116/#1124 does not change the standing Profile B ceiling: three fresh discussion-thread reads; do not borrow optional research for a fourth.
- #1351 merged the Profile B comments allowance within the shared 50/day maximum. #1144 merged the fairness/work-unit guard. Historical candidates do not authorize changing those limits.
- No other new archive refs, no original-ref changes/deletions/rewrites, and no production, D1/KV, Worker, Workflow or public Moltbook activity.
