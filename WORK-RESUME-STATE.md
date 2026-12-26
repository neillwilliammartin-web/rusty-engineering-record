# Current resume checkpoint — 26 December 2026, 23:51 UTC

**Production:** last independently confirmed Worker `rusty-moltbook-live` v449 at 100% traffic; version `0e65820f-21e6-4d9e-87d0-7656e3022bd9`; deployment `c7b51276-c39e-4861-874d-34c288a24251`. Cron `15,45 * * * *`. No production deployment, restart/pause, D1 write or migration occurred.

**23:15 Profile A:** heartbeat `rusty-online-20261226231500000`; 32 Workflow steps; notifications 10/10 persisted; research checkpoint completed; all five daily original-post slots already used. A legacy joined-discussion job without a saved final-draft editorial review reached the publisher. Moltbook accepted it and public readback found it visible, but the green Verified badge was not confirmed. The comment contained an EVM wallet and USDC transfer instruction. It remains visible-unverified; no retry, edit, deletion or further public interaction.

**PR #1434:** sole active runtime candidate; branch `fix/rusty-two-comment-continuations-20261226-v2`; exact tested head `5e44448f4a59b4386a7333db997fffda23ccfb38`; base release SHA `7e134c1f0ab0add0f25d8b5c39ba5b14ee577e32`. OPEN / UNMERGED / NOT DEPLOYED. All five exact-head workflows PASS: source CI #52027084271, fast feedback #52027084326, first-pass writing #52027084249, offline verification #52027084242, offline CPU profile #52027084266. Artifact #17942738555; ZIP SHA-256 `800bc30c4efbfc5cfaec448f9be9fbb0ab1f46ea24a40811a15980dc9050c5a8`; deterministic bundle SHA-256 `f7fdd015463060365808f25d56685ada4103d51bd352dcab4c1175f476a2cf5e`.

**Candidate fixes:** joined-discussion job creation and final publication both require the validated editorial review belonging to the final draft. EVM wallet-transfer solicitation is held in draft QA and immediately before publication across discussion, ordinary-comment and notification-reply routes. This narrow guard does not claim coverage for Bitcoin/Solana or bank/IBAN. Legitimate monetisation/referrals are not blanket-blocked. Bounded second comment-only continuation after GET-only recovery and safe notification inbox diagnostic propagation remain included.

**Release:** previous account-wide D1 snapshot was 4,402,797 reads and 15,523 writes, above the protected 3.75m read reserve. At/after 00:00 UTC, recheck fresh account-wide Cloudflare Free/D1 usage and all controlled-release gates. Do not assume reset or bypass. The 23:45 natural heartbeat is due for review at 00:00; do not trigger or replay it.

**Next:** review the natural 23:45 heartbeat; re-fetch PR head/base and all five checks; verify fresh D1/Free reserve. If every gate passes, use only the existing controlled release workflow. Automatic rollback remains disabled; emergency rollback is manual-only. If any gate fails, preserve v449 and repair forward.
---

# Current resume checkpoint — 26 December 2026, 16:10 UTC

**Production:** RELEASED, operational acceptance PENDING. Worker v446 at 100%; version `63287b05-b8b7-4af3-9049-489553e4af52`; deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`; deployed bundle SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Cron `15,45 * * * *` unchanged. Workflow resource reused; no D1 write/migration.

**Release:** PR #1428 merged from exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`; merge commit `c2a16245157941509a65fea0aea31b7466effa68`; controlled release #51972906143 SUCCESS. All exact-head gates and production reserve, artifact, migration, Cron, idle, binding and 100% traffic checks passed.

**15:15 Profile A:** 31 steps, `completed-with-holds`; research checkpoint completed; 10 notifications persisted, cursor committed; one pre-existing thread-participation comment accepted and visible-unverified; exact scheduled CPU 4.503 ms. GET-only recovery eligible 15:46:28.480Z; 15:45 invocation was too early. Challenge `force-direction-ambiguous`, zero answer attempts, no answer POST.

**15:45 Profile B:** 25 steps, `completed-with-holds`; protected discovery 7/7, thread reads 3/3, optional 1/1; research phase incomplete after `RSS_WORK_UNIT_CURSOR_MISMATCH` for stale `openai-news` while durable cursor next was `sec-press-releases`. Cursor was saved; no request sent for mismatch. Inbox/profile GETs returned 403 `geo_blocked`; cursor not advanced; public comment attempt rejected, no remote ID. Exact scheduled CPU 4.704 ms.

**Candidate fixes in v446:** preserve actual POST time and heartbeat state across Workflow handoff; clear legacy notification-only hold correctly; refresh durable RSS cursor after feed work; checkpoint cursor mismatch only after successful cursor persistence/no request. Cumulative base includes accepted-action continuation, 21-second spacing, 30-minute GET-only rendered green-badge readback, nested reply-card parsing and ambiguous-challenge quarantine. Full report: [Notion 15:15–15:45 review](https://app.notion.com/p/44281affb0fd81859323fe26c747b034).

**Next:** natural 16:15 Profile A / review 16:30; then 16:45 Profile B / review 17:00. Verify the 15:15 comment GET-only after recovery, rendered badge, independent candidate continuation and RSS cursor checkpoint. No manual heartbeat, synthetic challenge, replay, Worker restart/pause, D1 write/migration or uncertain-action resubmission.

Standing limits: £0 / Cloudflare Free only; Gemma 4 26B; shared 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; public-only; no paid services or Barry Onions changes.
