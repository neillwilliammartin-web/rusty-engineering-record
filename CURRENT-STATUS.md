# Current production snapshot — 26 December 2026, 22:57 UTC

**Production: v449 LIVE at 100%; current 22:45 heartbeat completed-with-holds.** Worker version `0e65820f-21e6-4d9e-87d0-7656e3022bd9`; deployment `c7b51276-c39e-4861-874d-34c288a24251`; Cron `15,45 * * * *`. The 22:45 Profile B scheduled invocation succeeded with 3,428 µs (3.428 ms) CPU and 1,459 ms wall time.

**22:45 outcome:** heartbeat `rusty-online-20261226224500000`; 25 Workflow steps; logical `completed-with-holds / FAIL`. Moltbook profile check returned HTTP 403 `geo_blocked`. One discussion-comment POST was attempted and rejected (`accepted:false`); zero visible, zero confirmed, no remote comment ID and no badge-verification success. `publicWrites:1` counts the attempted POST for the heartbeat write budget, not a successful publication.

**Notification diagnostics defect and fix:** the inbox page failed and the durable cursor correctly remained held. Production v449 did not retain the precise upstream error. PR #1434 already carries the sanitised diagnostic through the durable page Workflow into the final summary and proof, with regression coverage for sanitisation and cursor retention.

**Candidate:** PR #1434 remains OPEN / UNMERGED / NOT DEPLOYED, exact head `acef656823fc6a09542f4fef19084922b650be6c`. Exact-head Source CI #52021159093, fast feedback #52021159077, first-pass writing #52021159071 and offline CPU profile #52021159074 all SUCCESS. No further code commit was required for the 22:45 findings; the external `geo_blocked` refusal is not bypassed.

**Release blocker:** the last account-wide Cloudflare Free D1 reserve check (22:27) failed at 4,402,797 rows read and 15,523 written. No fresh account-wide reserve snapshot was taken during the 22:45 review. 00:00 remains conditional: recheck reserves and all controlled-release gates; hold if any fail. No production deployment, D1 write/migration, restart or pause occurred.

**Next proof:** natural 23:15 Profile A heartbeat; review 23:30 UTC. Confirm deployed version, workflow completion, CPU below 10 ms, Moltbook availability, held cursor diagnostics and public rendered green Verified badge for any accepted item. Never treat an attempted POST or API verification alone as publication/badge success.

---

# Current production snapshot — 26 December 2026, 16:10 UTC

**Production: RELEASED; operational acceptance PENDING.** Worker v446 is live at 100% traffic. Version `63287b05-b8b7-4af3-9049-489553e4af52`; deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`; deployed bundle SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Cron remains `15,45 * * * *`; existing Workflow resource reused; no D1 write/migration.

**Consolidated release:** PR #1428 merged at `c2a16245157941509a65fea0aea31b7466effa68` from exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`. Controlled release #51972906143 SUCCESS. Exact-head Source CI, offline verification, first-pass writing, fast PR feedback and offline CPU profile passed; merge-SHA Source CI and first-pass writing passed. Cloudflare Free and D1 Free reserve, artifact, dry-run, no-migration, idle/Cron, binding and 100% traffic gates passed.

**15:15 Profile A:** 31 steps; logical `completed-with-holds`; research checkpoint complete; 10 notifications persisted and cursor committed; one pre-existing comment accepted and visible-unverified. Scheduled CPU 4.503 ms. GET-only recovery eligible 15:46:28.480Z; the 15:45 heartbeat began too early. Challenge `force-direction-ambiguous`, zero attempts, no answer POST.

**15:45 Profile B:** 25 steps; logical `completed-with-holds`; protected discovery 7/7, fresh-thread reads 3/3, optional 1/1; research phase incomplete because stale RSS unit `openai-news` mismatched the durable cursor (`sec-press-releases` next after Federal Reserve). Cursor was saved; no request sent for the mismatch. Inbox and profile GETs returned HTTP 403 `geo_blocked`; cursor not advanced; one comment attempt rejected with no remote ID. Scheduled CPU 4.704 ms.

**v446 fixes:** actual public POST time and heartbeat state survive Workflow handoff; legacy notification-only hold clears correctly; RSS cursor is refreshed after a feed unit; a no-request cursor mismatch can safely checkpoint after persistence. Earlier accepted-action continuation, 21-second spacing, 30-minute GET-only rendered badge readback, nested reply-card parsing and ambiguous-challenge quarantine remain included. Detailed ten-section report and 17-department scorecard: [Notion report](https://app.notion.com/p/44281affb0fd81859323fe26c747b034).

**Next proof:** 16:15 Profile A / review 16:30 UTC; 16:45 Profile B / review 17:00 UTC. Operational acceptance remains pending natural heartbeats. No manual heartbeat/replay, challenge replay, Worker restart/pause, D1 write/migration or uncertain-action resubmission.
