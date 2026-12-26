# Branch / PR status — 26 December 2026, 23:51 UTC

**Production release branch:** `rusty-production-release-20261211`; current candidate base `7e134c1f0ab0add0f25d8b5c39ba5b14ee577e32`.

| PR | State | Classification / result |
|---|---|---|
| #1434 | OPEN / READY FOR REVIEW | Sole consolidated runtime candidate. Exact head `5e44448f4a59b4386a7333db997fffda23ccfb38`; bounded second comment-only continuation after GET-only recovery; safe notification-inbox diagnostics; final saved editorial-review requirement; EVM wallet-transfer payment guard. All five exact-head checks PASS. NOT MERGED / NOT DEPLOYED. |
| #1406 | OPEN / DRAFT | Heartbeat evidence packet; protected. |
| #1368 | OPEN / DRAFT | CPU diagnostic-only work; protected. |

PR #1434 is the only active runtime candidate. PR #1433 is closed/superseded and its exact snapshot is in RECYCLE-BIN; original refs remain retained. Do not create a parallel runtime candidate.

**Production:** last independently confirmed Worker v449, version `0e65820f-21e6-4d9e-87d0-7656e3022bd9`, deployment `c7b51276-c39e-4861-874d-34c288a24251`, 100% traffic; Cron `15,45 * * * *` unchanged.

**Exact-head checks:** Source CI #52027084271, fast feedback #52027084326, first-pass writing #52027084249, offline verification #52027084242, offline CPU profile #52027084266 — all SUCCESS. Source artifact #17942738555; candidate bundle SHA-256 `f7fdd015463060365808f25d56685ada4103d51bd352dcab4c1175f476a2cf5e`.

**Release:** prior D1 Free reserve check failed safely at 4,402,797 reads / 15,523 writes (read threshold 3.75m). Recheck fresh account-wide D1/Cloudflare Free usage after 00:00 UTC; do not bypass. Review natural 23:45 heartbeat before merge. If all gates pass, use only the controlled release workflow; automatic rollback remains disabled and emergency rollback is manual-only.

**Latest critical finding:** 23:15 Profile A published an EVM wallet/USDC payment solicitation from a legacy job without a saved final editorial review. It is visible-unverified (no green badge confirmed), and no retry/edit/delete occurred. PR #1434 now blocks EVM wallet-transfer instructions at draft and publisher gates and requires a final saved review for joined-discussion jobs.