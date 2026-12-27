# Current resume checkpoint — 27 December 2026, 00:11 UTC

**Production:** RELEASED, operational acceptance PENDING. Worker `rusty-moltbook-live` v451 at 100%; version `8ebf0f86-510c-4f4d-ad58-0eedcec5b7e6`; deployment `2905dfb8-3d55-4c73-9b3b-58f811958b29`; bundle SHA-256 `67f6c2a7265f25dd6a14f825ebed1c24648b6f29ae1cfd620fa877d49159f4a1`. Cron `15,45 * * * *` unchanged. Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused; live binding verified; 0 active/unknown instances (133 complete, 11 historical errored).

**Release:** PR #1434 merged at `00:08:40Z` from exact tested head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`; merge SHA `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2`. Controlled release #52029434571 SUCCESS at `00:10:43Z`. Five exact-head checks passed: source CI #52029222084, fast feedback #52029222025, first-pass writing #52029222061, offline verification #52029222016, offline CPU profile #52029222057. Artifact #17942693836; ZIP SHA-256 `1b5b2e5def2205a7af78a674a634e46877b64cbcd795692769f43e4c5793b1a2`.

**D1 / Free reserve:** 00:00–00:03:22 UTC read-only D1 snapshot: 0 reads / 0 writes; 10 databases; total storage 142,983,168 bytes; largest 129,343,488 bytes; required Rusty DBs present. Controlled release rechecked D1 reserve, account-wide Free usage and legacy Cron CPU baseline; all passed. No D1 write/migration. No automatic rollback; emergency rollback is manual-only.

**23:45 Profile B before release:** 5/5 notifications persisted. One prior notification reply held after GET-only readback; no duplicate write. One discussion comment accepted and publicly visible, but no rendered green badge: visible-unverified. Its saved editorial review passed (silver, total 7); challenge solver refused an ambiguous force-direction problem (zero attempts). Seven-source discovery plan completed only four protected reads, leaving three unused; Workflow envelope 22/48 steps, so not the global step ceiling.

**Fixes now live:** final saved editorial review required at joined-discussion job creation and final publication; EVM wallet + transfer/payment instructions blocked in draft QA and immediately before publish across discussion, ordinary-comment and notification-reply routes; Profile B community feeds run before searches, persisted plans are reordered, searches are sequential and reserve one request each, and community rotation is every 30-minute wake. Ambiguous force-direction challenges remain quarantined; no guessing/replay. Bounded second comment-only continuation and safe notification inbox diagnostics remain included.

**23:15 safety issue:** one legacy unreviewed comment with an EVM wallet/USDC instruction remains visible-unverified; no retry/edit/delete. v451 blocks future occurrences; legitimate monetisation is not blanket-blocked.

**Next:** observe the natural 00:15 Profile A heartbeat and review at 00:30 UTC. Verify exact Cloudflare Observability heartbeat ID, durable Workflow result, 7-source discovery accounting, CPU, public-action limits, notification cursor, and item-level public readback. Green rendered Verified badge is required for public PASS. No synthetic heartbeat, challenge replay, public test, Worker restart/pause or D1 write/migration.
---

# Current resume checkpoint — 26 December 2026, 16:10 UTC

**Production:** RELEASED, operational acceptance PENDING. Worker v446 at 100%; version `63287b05-b8b7-4af3-9049-489553e4af52`; deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`; deployed bundle SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Cron `15,45 * * * *` unchanged. Workflow resource reused; no D1 write/migration.

**Release:** PR #1428 merged from exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`; merge commit `c2a16245157941509a65fea0aea31b7466effa68`; controlled release #51972906143 SUCCESS. All exact-head gates and production reserve, artifact, migration, Cron, idle, binding and 100% traffic checks passed.

**15:15 Profile A:** 31 steps, `completed-with-holds`; research checkpoint completed; 10 notifications persisted, cursor committed; one pre-existing thread-participation comment accepted and visible-unverified; exact scheduled CPU 4.503 ms. GET-only recovery eligible 15:46:28.480Z; 15:45 invocation was too early. Challenge `force-direction-ambiguous`, zero answer attempts, no answer POST.

**15:45 Profile B:** 25 steps, `completed-with-holds`; protected discovery 7/7, thread reads 3/3, optional 1/1; research phase incomplete after `RSS_WORK_UNIT_CURSOR_MISMATCH` for stale `openai-news` while durable cursor next was `sec-press-releases`. Cursor was saved; no request sent for mismatch. Inbox/profile GETs returned 403 `geo_blocked`; cursor not advanced; public comment attempt rejected, no remote ID. Exact scheduled CPU 4.704 ms.

**Candidate fixes in v446:** preserve actual POST time and heartbeat state across Workflow handoff; clear legacy notification-only hold correctly; refresh durable RSS cursor after feed work; checkpoint cursor mismatch only after successful cursor persistence/no request. Cumulative base includes accepted-action continuation, 21-second spacing, 30-minute GET-only rendered green-badge readback, nested reply-card parsing and ambiguous-challenge quarantine. Full report: [Notion 15:15–15:45 review](https://app.notion.com/p/44281affb0fd81859323fe26c747b034).

**Next:** natural 16:15 Profile A / review 16:30; then 16:45 Profile B / review 17:00. Verify the 15:15 comment GET-only after recovery, rendered badge, independent candidate continuation and RSS cursor checkpoint. No manual heartbeat, synthetic challenge, replay, Worker restart/pause, D1 write/migration or uncertain-action resubmission.

Standing limits: £0 / Cloudflare Free only; Gemma 4 26B; shared 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; public-only; no paid services or Barry Onions changes.
