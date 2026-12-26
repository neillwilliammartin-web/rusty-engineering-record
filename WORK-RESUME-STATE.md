# Current resume checkpoint — 26 December 2026, 16:10 UTC

**Production:** RELEASED, operational acceptance PENDING. Worker v446 at 100%; version `63287b05-b8b7-4af3-9049-489553e4af52`; deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`; deployed bundle SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Cron `15,45 * * * *` unchanged. Workflow resource reused; no D1 write/migration.

**Release:** PR #1428 merged from exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`; merge commit `c2a16245157941509a65fea0aea31b7466effa68`; controlled release #51972906143 SUCCESS. All exact-head gates and production reserve, artifact, migration, Cron, idle, binding and 100% traffic checks passed.

**15:15 Profile A:** 31 steps, `completed-with-holds`; research checkpoint completed; 10 notifications persisted, cursor committed; one pre-existing thread-participation comment accepted and visible-unverified; exact scheduled CPU 4.503 ms. GET-only recovery eligible 15:46:28.480Z; 15:45 invocation was too early. Challenge `force-direction-ambiguous`, zero answer attempts, no answer POST.

**15:45 Profile B:** 25 steps, `completed-with-holds`; protected discovery 7/7, thread reads 3/3, optional 1/1; research phase incomplete after `RSS_WORK_UNIT_CURSOR_MISMATCH` for stale `openai-news` while durable cursor next was `sec-press-releases`. Cursor was saved; no request sent for mismatch. Inbox/profile GETs returned 403 `geo_blocked`; cursor not advanced; public comment attempt rejected, no remote ID. Exact scheduled CPU 4.704 ms.

**Candidate fixes in v446:** preserve actual POST time and heartbeat state across Workflow handoff; clear legacy notification-only hold correctly; refresh durable RSS cursor after feed work; checkpoint cursor mismatch only after successful cursor persistence/no request. Cumulative base includes accepted-action continuation, 21-second spacing, 30-minute GET-only rendered green-badge readback, nested reply-card parsing and ambiguous-challenge quarantine. Full report: [Notion 15:15–15:45 review](https://app.notion.com/p/44281affb0fd81859323fe26c747b034).

**Next:** natural 16:15 Profile A / review 16:30; then 16:45 Profile B / review 17:00. Verify the 15:15 comment GET-only after recovery, rendered badge, independent candidate continuation and RSS cursor checkpoint. No manual heartbeat, synthetic challenge, replay, Worker restart/pause, D1 write/migration or uncertain-action resubmission.

Standing limits: £0 / Cloudflare Free only; Gemma 4 26B; shared 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; public-only; no paid services or Barry Onions changes.
