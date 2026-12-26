# Current production snapshot — 26 December 2026, 23:51 UTC

**Production:** last independently confirmed Worker v449 at 100% traffic; version `0e65820f-21e6-4d9e-87d0-7656e3022bd9`; deployment `c7b51276-c39e-4861-874d-34c288a24251`; Cron `15,45 * * * *`. No production deployment or D1 write/migration during this review.

**Candidate:** PR #1434 OPEN / UNMERGED / NOT DEPLOYED at exact head `5e44448f4a59b4386a7333db997fffda23ccfb38`, base `7e134c1f0ab0add0f25d8b5c39ba5b14ee577e32`. All five exact-head checks PASS. Source CI completed full offline suite, exact-SHA proof, reproducible production build, and production/isolated Wrangler dry-runs. Candidate artifact #17942738555; deterministic bundle SHA-256 `f7fdd015463060365808f25d56685ada4103d51bd352dcab4c1175f476a2cf5e`.

**23:15 safety finding:** a legacy joined-discussion comment without its own final editorial review reached Moltbook with an EVM wallet/USDC payment instruction. API acceptance and public visibility were observed, but no rendered green Verified badge was confirmed; classify visible-unverified. No retry/edit/delete. PR #1434 now requires a validated final review at job creation and publication and applies the narrow EVM payment guard to discussion, ordinary-comment and notification-reply routes.

**Release hold:** prior D1 snapshot 4,402,797 reads / 15,523 writes exceeded the protected 3.75m read threshold. Fresh account-wide Cloudflare Free/D1 usage must be verified after 00:00 UTC; do not assume reset or bypass. Review the natural 23:45 heartbeat at 00:00 before any merge.
---

# Current production snapshot — 26 December 2026, 16:10 UTC

**Production: RELEASED; operational acceptance PENDING.** Worker v446 is live at 100% traffic. Version `63287b05-b8b7-4af3-9049-489553e4af52`; deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`; deployed bundle SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Cron remains `15,45 * * * *`; existing Workflow resource reused; no D1 write/migration.

**Consolidated release:** PR #1428 merged at `c2a16245157941509a65fea0aea31b7466effa68` from exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`. Controlled release #51972906143 SUCCESS. Exact-head Source CI, offline verification, first-pass writing, fast PR feedback and offline CPU profile passed; merge-SHA Source CI and first-pass writing passed. Cloudflare Free and D1 Free reserve, artifact, dry-run, no-migration, idle/Cron, binding and 100% traffic gates passed.

**15:15 Profile A:** 31 steps; logical `completed-with-holds`; research checkpoint complete; 10 notifications persisted and cursor committed; one pre-existing comment accepted and visible-unverified. Scheduled CPU 4.503 ms. GET-only recovery eligible 15:46:28.480Z; the 15:45 heartbeat began too early. Challenge `force-direction-ambiguous`, zero attempts, no answer POST.

**15:45 Profile B:** 25 steps; logical `completed-with-holds`; protected discovery 7/7, fresh-thread reads 3/3, optional 1/1; research phase incomplete because stale RSS unit `openai-news` mismatched the durable cursor (`sec-press-releases` next after Federal Reserve). Cursor was saved; no request sent for the mismatch. Inbox and profile GETs returned HTTP 403 `geo_blocked`; cursor not advanced; one comment attempt rejected with no remote ID. Scheduled CPU 4.704 ms.

**v446 fixes:** actual public POST time and heartbeat state survive Workflow handoff; legacy notification-only hold clears correctly; RSS cursor is refreshed after a feed unit; a no-request cursor mismatch can safely checkpoint after persistence. Earlier accepted-action continuation, 21-second spacing, 30-minute GET-only rendered badge readback, nested reply-card parsing and ambiguous-challenge quarantine remain included. Detailed ten-section report and 17-department scorecard: [Notion report](https://app.notion.com/p/44281affb0fd81859323fe26c747b034).

**Next proof:** 16:15 Profile A / review 16:30 UTC; 16:45 Profile B / review 17:00 UTC. Operational acceptance remains pending natural heartbeats. No manual heartbeat/replay, challenge replay, Worker restart/pause, D1 write/migration or uncertain-action resubmission.
