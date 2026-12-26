# Branch / PR status — 26 December 2026, 22:57 UTC

**Production release branch:** `rusty-production-release-20261211`; candidate base `7e134c1f0ab0add0f25d8b5c39ba5b14ee577e32`.

| PR | State | Classification / result |
|---|---|---|
| #1434 | OPEN / READY FOR REVIEW | Single consolidated runtime candidate. Exact head `acef656823fc6a09542f4fef19084922b650be6c`; bounded second comment-only continuation after GET-only recovery plus safe notification inbox failure diagnostics. All four exact-head checks PASS. NOT MERGED / NOT DEPLOYED. |
| #1406 | OPEN / DRAFT | Heartbeat evidence packet; preserve. |
| #1368 | OPEN / DRAFT | CPU diagnostic-only work; preserve. |

PR #1434 is the designated rolling runtime candidate. PR #1433 is closed/superseded and its exact snapshot is in RECYCLE-BIN; original source refs remain retained.

**Production:** Worker v449, version `0e65820f-21e6-4d9e-87d0-7656e3022bd9`, deployment `c7b51276-c39e-4861-874d-34c288a24251`, 100% traffic. Cron `15,45 * * * *` unchanged. No deployment or D1 write/migration during the 22:45 review.

**Latest finding:** 22:45 Profile B inbox read failed and cursor remained held; separate public profile/comment requests returned 403 `geo_blocked`; attempted comment rejected, no remote ID or rendered green Verified badge. The precise inbox error was not retained retrospectively. PR #1434 now preserves safe diagnostics on future failures; tests prove cursor retention and sensitive-field exclusion.

**Release:** prior controlled run #52018034185 failed safely on the D1 Free reserve (4,402,797 reads > 3.75m threshold). No upload or traffic change. Recheck fresh account-wide reserve after 00:00 UTC; do not bypass. See [current handover](CURRENT-HANDOVER-2026-12-26-2257.md).
