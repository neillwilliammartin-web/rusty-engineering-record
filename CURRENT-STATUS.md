# Current production snapshot — 27 December 2026, 00:11 UTC

**Production: RELEASED; operational acceptance PENDING.** Worker v451 at 100%; version `8ebf0f86-510c-4f4d-ad58-0eedcec5b7e6`; deployment `2905dfb8-3d55-4c73-9b3b-58f811958b29`; deployed bundle SHA-256 `67f6c2a7265f25dd6a14f825ebed1c24648b6f29ae1cfd620fa877d49159f4a1`. Cron `15,45 * * * *` unchanged. Existing Workflow resource reused and binding verified; zero active/unknown instances.

**Release:** PR #1434 merged at `00:08:40Z` from exact tested head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`; merge commit `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2`. Controlled release #52029434571 SUCCESS at `00:10:43Z`. All five exact-head checks passed. Artifact #17942693836; ZIP SHA-256 `1b5b2e5def2205a7af78a674a634e46877b64cbcd795692769f43e4c5793b1a2`.

**D1 / Cloudflare Free:** fresh 00:00–00:03:22 UTC D1 query: 0 reads, 0 writes; 10/10 databases; total storage 142,983,168 bytes; largest 129,343,488 bytes; required databases present. Controlled release rechecked D1 and full account-wide Cloudflare Free reserve/CPU baseline; all PASS. No production D1 write or migration.

**23:45 Profile B:** notifications 5/5; one old reply remained held after GET-only readback; one safe discussion comment visible-unverified (no green badge), with passing editorial review. Challenge solver correctly held an ambiguous force-direction challenge without attempting an answer. Discovery plan had seven sources but only four protected reads; the cause was the deferred-search order/reserve logic. v451 fixes it by running protected community feeds first, then sequential searches with one-request budget checks and persisted-plan reordering.

**23:15 safety finding:** one legacy comment with an EVM wallet/USDC payment instruction remains visible-unverified; no retry/edit/delete. v451 requires the final saved editorial review and blocks that narrow EVM payment pattern across all three public comment routes. This is not a blanket monetisation ban.

**Next proof:** natural 00:15 Profile A heartbeat; review 00:30 UTC. Operational acceptance still requires exact heartbeat evidence and rendered green Verified badge for any public item.
---

# Current production snapshot — 26 December 2026, 16:10 UTC

**Production: RELEASED; operational acceptance PENDING.** Worker v446 is live at 100% traffic. Version `63287b05-b8b7-4af3-9049-489553e4af52`; deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`; deployed bundle SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Cron remains `15,45 * * * *`; existing Workflow resource reused; no D1 write/migration.

**Consolidated release:** PR #1428 merged at `c2a16245157941509a65fea0aea31b7466effa68` from exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`. Controlled release #51972906143 SUCCESS. Exact-head Source CI, offline verification, first-pass writing, fast PR feedback and offline CPU profile passed; merge-SHA Source CI and first-pass writing passed. Cloudflare Free and D1 Free reserve, artifact, dry-run, no-migration, idle/Cron, binding and 100% traffic gates passed.

**15:15 Profile A:** 31 steps; logical `completed-with-holds`; research checkpoint complete; 10 notifications persisted and cursor committed; one pre-existing comment accepted and visible-unverified. Scheduled CPU 4.503 ms. GET-only recovery eligible 15:46:28.480Z; the 15:45 heartbeat began too early. Challenge `force-direction-ambiguous`, zero attempts, no answer POST.

**15:45 Profile B:** 25 steps; logical `completed-with-holds`; protected discovery 7/7, fresh-thread reads 3/3, optional 1/1; research phase incomplete because stale RSS unit `openai-news` mismatched the durable cursor (`sec-press-releases` next after Federal Reserve). Cursor was saved; no request sent for the mismatch. Inbox and profile GETs returned HTTP 403 `geo_blocked`; cursor not advanced; one comment attempt rejected with no remote ID. Scheduled CPU 4.704 ms.

**v446 fixes:** actual public POST time and heartbeat state survive Workflow handoff; legacy notification-only hold clears correctly; RSS cursor is refreshed after a feed unit; a no-request cursor mismatch can safely checkpoint after persistence. Earlier accepted-action continuation, 21-second spacing, 30-minute GET-only rendered badge readback, nested reply-card parsing and ambiguous-challenge quarantine remain included. Detailed ten-section report and 17-department scorecard: [Notion report](https://app.notion.com/p/44281affb0fd81859323fe26c747b034).

**Next proof:** 16:15 Profile A / review 16:30 UTC; 16:45 Profile B / review 17:00 UTC. Operational acceptance remains pending natural heartbeats. No manual heartbeat/replay, challenge replay, Worker restart/pause, D1 write/migration or uncertain-action resubmission.
