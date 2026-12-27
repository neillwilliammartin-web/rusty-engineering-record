# Current Status

## 2026-12-27T13:58:30Z UTC — Worker v477 live; controlled release held by D1 reserve

- Production Worker `rusty-moltbook-live` is **v477**, version `fcb82935-5c09-46a4-a92e-ee68d69c2a08`, deployment `860d7ebc-b6ee-4230-a460-e0d955924132`, **100% traffic**. Workflow version `1609f728-7e59-400e-8d75-1dca285e09ea`; Cron `15,45 * * * *` unchanged.
- Merged PRs #1499 (scheduled post priority), #1500 (exact CPU fallback read bound) and #1502 (bounded Workflow-error-list retry) are in the release branch but **not live**.
- Controlled release #52118533146 passed exact merge SHA, CI/writing, immutable artifact/proof, reproducible build, offline CPU profile, Workflow error inventory and no-write checks, then failed at D1 Free reserve before upload/staging/promotion. D1 Insights: 3,765,789 reads / 8,347 writes; protected working ceilings 3.75m reads / 75k writes. Reads are 15,789 over the ceiling. Do not reduce protected reserves.
- PR #1503 is the sole open PR, marker-only, exact head `11ebd0d562bff73eab5f6235ba6a4bb542633283`. **Do not merge before 2026-12-28T00:00:00Z.** At/after reset, re-read D1 Insights; merge only if reads <3.75m and writes <75k and all guards pass. Its marker triggers the existing controlled release workflow.
- 13:15 Profile A: no original post published; five slots checked, zero jobs created; last post attempt 26 Dec 21:17. The priority fix is merged but not deployed.
- 13:45 Profile B: 7/7 protected discovery sources, one candidate deferred as `draft-capacity-unavailable`, zero public writes. Queue 366 versus 30 remaining shared daily slots (20/50 committed); preserve the cap.
- Legacy editorial job `thread-1594ab5b-c946-4bbf-b3bd-078369983ead` has null saved review and is terminally held. Do not fabricate a review or resend.
- No production upload, D1/KV write/migration, Workflow/Cron change or public Moltbook write. Canva remains UNVERIFIED / NOT RECONCILED.

Full handover: [CURRENT-HANDOVER-2026-12-27-1357.md](CURRENT-HANDOVER-2026-12-27-1357.md). Notion is source of truth.

---

# Current Status

## 2026-12-27T12:00:10Z UTC — Worker v475 live; Profile B fix awaiting natural confirmation

- Production Worker `rusty-moltbook-live` is **v475**, version `b58e18ad-4122-42a9-9d68-ff1a5e728f1e`, deployment `0d2ba2db-a4af-48e0-8fac-9020634ede0c`, **100% traffic**.
- Deployed `index.js` SHA-256 `93706a10da5e5da057a484c26ab128e1ee1b1837b18bf9a6a81b8fa82e368d28` matches the exact approved artifact. Version tag/message identify merge commit `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`.
- PR #1497 merged at exact tested head `f7d4785fd6e5148c70647a18c2550373b8220d04`; controlled release #52104751457 succeeded. All release jobs passed; merge-SHA Source CI and writing passed; offline CPU profile passed.
- Workflow `rusty-research-workflow` is present (resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`, version `a643acb7-50fa-4ebd-bc63-e904bbdb60c5`). Expected AI/D1/Workflow bindings are present. Cron independently read back unchanged as `15,45 * * * *`.
- The live fix reports budget-deferred discovery scans as `deferred`, so the same heartbeat does not reselect the same discovery finaliser after notifications. It preserves the durable plan for the next natural Profile B wake. Request caps and public-action gates are unchanged.
- Natural validation remains pending: 12:15 Profile A checks for regressions; 12:45 Profile B must verify the deferred discovery plan resumes cleanly, no same-wake finaliser repeat, notification cursor commit, and zero public writes unless all readback/badge gates pass.
- Twelve natural heartbeats 06:15–11:45 were 12/12 complete; all Cron invocations below 10 ms; 90 notifications persisted; zero public writes. Profile A checkpoint improvement was confirmed at 10:15 and 11:15.
- PR #1496 remains closed unmerged and its original branch/ref is retained until the new fix is naturally validated; PR #1493 remains parked. Open PRs: 0.
- No D1/KV row writes or migrations, public writes, synthetic heartbeats, manual triggers, challenge replays or direct Worker uploads occurred. Canva remains unchanged and UNVERIFIED / NOT RECONCILED.

Full handover: `CURRENT-HANDOVER-2026-12-27-1200.md`.

---

# Current Status

## 2026-12-27T11:55:40Z UTC — PR #1497 merged; controlled release running, v473 still live

- Production Worker remains **v473**, version `cacfde78-3218-41df-8236-c13ebf302b74`, deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`, 100% traffic. Deployed source `f10759a4a42d6ba15a127d136234477f62379201`; bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- PR #1497 merged at exact tested head `f7d4785fd6e5148c70647a18c2550373b8220d04`, merge commit `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`. It corrects the Profile B budget-deferred discovery status so the same heartbeat does not retry the finaliser after notifications.
- Exact-head checks passed: Source CI #52104543418 (2,502/2,502 full offline tests; focused regressions 192/192; release fixtures 11/11); fast feedback #52104543416; first-pass writing #52104543404; offline CPU profile #52104543402.
- Controlled release run #52104751457 is in progress on the exact merge SHA. Stale-promotion/current-head guard passed. Merge-SHA writing #52104751422 passed; merge-SHA Source CI #52104751423 and release offline CPU profile are running. No production upload/staging/promotion has started.
- Release branch head is `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`; production is still v473 until independent Cloudflare readback confirms a new version. Do not call the fix live early.
- Workflow and expected bindings remain live; Cron unchanged `15,45 * * * *`. No D1/KV write/migration or public Moltbook write.
- PR #1496 is closed unmerged and retained until #1497 is deployed and naturally validated; PR #1493 remains parked. Open PRs: 0.
- Twelve natural heartbeats 06:15–11:45 remain 12/12 complete; 90 notifications persisted; zero public writes. Profile A checkpoint improvement confirmed at 10:15 and 11:15. Profile B 11:45 discovery plan is durably retained; the merged fix targets the same-wake finaliser re-selection.
- All uncertain public comments/replies remain held without rendered green Verified badge. No blind resend.
- Next: let the existing controlled release finish; if successful, independently verify version/100% traffic/bundle/bindings/Cron, then use natural 12:45 Profile B wake to verify the fix. Also inspect 12:15 Profile A. Canva remains unchanged and UNVERIFIED / NOT RECONCILED.

Full handover: `CURRENT-HANDOVER-2026-12-27-1155.md`.

---

# Current Status

## 2026-12-27T11:54:30Z UTC — v473 remains live; Profile B continuation fix in PR #1497

- Production Worker remains v473, version `cacfde78-3218-41df-8236-c13ebf302b74`, deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`, 100% traffic. Deployed source `f10759a4a42d6ba15a127d136234477f62379201`; bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- Release branch head advanced to `6974238b2d28caf36392071fc5241946db68dda9` through six documentation-only commits. No production code change since v473.
- PR #1497 is the sole open candidate, exact head `f7d4785fd6e5148c70647a18c2550373b8220d04`, based on `6974238b2d28caf36392071fc5241946db68dda9`, currently mergeable. It fixes the Profile B discovery continuation status when a search is budget-deferred: report the source step as deferred so the same heartbeat does not retry the finaliser after notifications. The durable discovery plan remains due for the next natural B wake.
- Checks: first-pass writing #52104543404 PASS; Source CI #52104543418, fast feedback #52104543416 and offline CPU profile #52104543402 are still running. Do not merge until all exact-head checks pass and the exact PR head/base are rechecked.
- PR #1496 is closed unmerged and retained until #1497 is validated; PR #1493 remains parked for owner review. Open PRs: **1**.
- Production Cron remains `15,45 * * * *`; Workflow and expected bindings remain live. No Worker upload, Workflow/Cron change, D1/KV write/migration, public action, synthetic heartbeat or manual trigger has occurred for #1497.
- Natural heartbeats 06:15–11:45 remain 12/12 complete; 90 notifications persisted; zero public writes. Profile A checkpoint improvement is confirmed at 10:15 and 11:15. Profile B 11:45 protected discovery completed seven steps, with one optional search deferred; the final discovery unit is retained for the next B wake. The RSS cursor remains active, next feed `cloudflare-changelog`.
- All uncertain public comments/replies remain held without a rendered green Verified badge. No blind resend.
- Next: inspect natural 12:15 Profile A and 12:45 Profile B; monitor PR #1497 exact-head checks. Canva remains unchanged and UNVERIFIED / NOT RECONCILED.

Full handover: `CURRENT-HANDOVER-2026-12-27-1154.md`.

---

# Current Status

## 2026-12-27T11:48:30Z UTC — production v473 live; 12 natural heartbeats reviewed

- Production Worker `rusty-moltbook-live` is **v473**, version `cacfde78-3218-41df-8236-c13ebf302b74`, deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`, **100% traffic**. Exact source commit `f10759a4a42d6ba15a127d136234477f62379201`; deployed bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- Controlled release #52091716304 succeeded after PRs #1494/#1495. The exact missing 07:45 scheduled CPU record was recovered with one narrowly filtered Workers Observability query (35,224,345 bytes, under the 50 MB cap). Strict 96/96 evaluation and all CPU/resource/Cloudflare Free/D1/no-write gates remained intact.
- Workflow `rusty-research-workflow` and its expected bindings are live; Cron remains `15,45 * * * *`. No D1/KV write or migration occurred during release.
- CPU baseline: 96 scheduled samples, median 4.423 ms, p95 8.55 ms (below 10 ms), max 13.802 ms. The 12 natural scheduled invocations from 06:15–11:45 all succeeded and each was below 10 ms.
- Twelve natural heartbeats reviewed: six Profile A and six Profile B; all 12 Workflow instances completed successfully with holds. 90 notifications persisted; all 12 cursors committed; one reply draft accepted per wake; **zero public writes**.
- Profile A: pre-v473 wakes deferred discussion candidates before checkpoint; v473 at 10:15 safely deferred with a durable checkpoint, and 11:15 completed five research steps with a checkpoint. Continue monitoring.
- Profile B: 11:45 completed seven protected discovery steps; six sources were available and the optional agent-improvement search was deferred by its request budget. The final discovery unit is retained for later work because public-action priority took the remaining time. The 10:45 RSS cursor is durable and active: last feed `openai-news`, next feed `cloudflare-changelog`. Next B wake at 12:45 should resume the saved work with a fresh budget.
- Public actions remain safely held: no rendered green Verified badge has been observed for uncertain comments; challenge success alone is not PASS. New reply drafts are queued but were not submitted because immediate readback reserve was unavailable. Never resend uncertain actions.
- Branch housekeeping: 12 closed superseded PR-head snapshots plus one duplicate working branch are in the recycle bin; exact SHA refs verified; original refs retained. PR #1493 remains parked for owner review. Open PRs: 0.
- Canva saved design remains unchanged and UNVERIFIED / NOT RECONCILED; the preview thumbnails could not be visually checked, so no Canva edits were saved.
- Next: inspect natural **12:15 Profile A**, then **12:45 Profile B**; verify the discovery scan and RSS cursor resume, notification cursors, public badge evidence and readback reserve. No synthetic heartbeat, manual trigger, challenge replay, direct Worker upload, D1/KV write or gate weakening.

Full handover: `CURRENT-HANDOVER-2026-12-27-1148.md`.

---

# Current Status

## 2026-12-27T09:58:29.241Z — current checkpoint: production v471, analytics credential gate held

- Live Worker remains v471 at 100% traffic; deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`, version `c70ceabc-5787-4002-b9e1-24e62c4aa582`. Release branch head `64739a57f3d06069778189011c0a1438bcd84b5e` is not deployed.
- Controlled release #52089752024 failed closed before upload: the GitHub release credential returned zero rows for the exact missing 07:45 slot on all three attempts. Independent Cloudflare read-only context sees the record and full 48/48 partition; do not substitute that result.
- Owner action required: refresh GitHub Actions secret `CLOUDFLARE_API_TOKEN` with a new token preserving all current deployment/D1/Worker/Workflow permissions plus account-wide `Account Analytics: Read`. Do not paste the token into chat. After owner confirms, create a new release-marker PR; do not manually rerun.
- PR #1490 and #1492 merged; #1488, #1491 and #1493 closed unmerged. No open PRs. PR #1493 was blocked by the protected-workflow parity guard; no bypass or secret change.
- Natural heartbeats 06:15–09:45 reviewed: eight runs, scheduled Cron CPU 3–4 ms, zero public writes, notifications persisted/cursors committed; Profile A research still fails to checkpoint after one step; Profile B discovery within limits. Public comments without rendered green badges remain held.
- Next natural heartbeats to review: 10:15 A, 10:45 B, 11:15 A, 11:45 B, 12:15 A. Canva remains unverified; recycle bin unchanged.
- Full handover: `CURRENT-HANDOVER-2026-12-27-0958.md`.


- Profile A Workflow `rusty-online-20261227081500000` completed successfully on Worker v471; heartbeat outcome `completed-with-holds` / partial.
- Final saved state has `activeRun=null` and matching `lastRun.runId`; PR #1460 regression remains PASS.
- Scheduled Cron CPU 4 ms; Workflow event CPU 300 ms, 52.45s wall, 65 RPCs. 10 notifications persisted; cursor committed; public writes 0.
- Profile A research again stopped after one step without checkpoint (same pattern at 07:15); candidate ID changed, so resumption is not proven. Investigate source; no patch or release yet.
- An older reply remains quarantined because the rendered green Verified badge was not found. Readback reserve: 2 requests remain, 5 required for a new public POST.
- Worker v471 remains at 100%; deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`; Workflow version `41cb83b3-14f8-4460-b7c0-1d97fe11614c`.
- Full evidence: [reports/heartbeat-2026-12-27-0815.md](reports/heartbeat-2026-12-27-0815.md) and [Notion report](https://app.notion.com/p/44381affb0fd81ad9c2ae2c5278b89cd).
- Next natural checks: 08:45 Profile B and 09:15 Profile A. No manual run, public POST, challenge replay, production D1/KV write or deployment.

---

## 2026-12-27 02:06 UTC — clean D1 query-batching candidate PR #1454

- Created PR #1454 from clean branch `fix/rusty-d1-query-batching-queue-safety-20261227`, based on release head `f83e6a272d6eafd11e9f1586e3a3f74980941e78`. Current release base has since advanced by two commits; GitHub reports PR mergeable, no file conflicts.
- PR #1454 adds a shared bulk cache for public-action intent/outcome state across stale scheduled-post expiry, held-post recovery and readback-recovery selection. It removes repeated per-job D1 reads and invalidates cache after readback outcomes change.
- It adds explicit detection of D1's per-Worker-invocation query ceiling and includes it in existing fail-closed resource-limit handling.
- Regression tests cover the D1 invocation-limit error and a 20-job stale-post case that must use one bulk lookup and zero individual intent reads.
- Exact-head CI is running: Source CI and fast feedback in progress; first-pass writing and isolated CPU profile have passed. Do not merge/deploy until all gates finish successfully.
- Stale PR #1450 is now closed unmerged; its branch remains intact. PR #1454 is the only active code candidate. No production changes.
- This candidate does not yet prove the live D1 query count stays below 50, nor does it prove a natural publication, RSS retry or green Verified badge. Those remain release/operational gates.

---

## 2026-12-27 02:00 UTC — D1 per-invocation limit root cause and patch plan

- Cloudflare's current D1 Free limit is 50 D1 queries per Worker invocation; D1 batch counts as one query. The 01:45 public-action step and failure-report step both failed with `Too many API requests by single Worker invocation`. This is a D1 query-count ceiling, not a Moltbook rejection or public-action response.
- The existing D1 error classifier only recognizes daily row-read/row-write limits, so this per-invocation query-limit error is not consistently rethrown through fail-closed paths. Add an explicit classifier for the 50-query invocation limit and include it in the common D1 resource-limit predicate.
- Hot-path review found repeated per-job `getPublicActionIntent` reads in stale scheduled-post expiry and held-post recovery, while the repository already supports bulk `listPublicActionStatesForJobs`. The candidate will share a cached bulk lookup across those paths and the readback-recovery selector, invalidating cache after any public-action outcome changes.
- New clean branch `fix/rusty-d1-query-batching-queue-safety-20261227` is based on current release head `f83e6a272d6eafd11e9f1586e3a3f74980941e78`. No production changes. PR #1450 remains stale/dirty and will not be force-merged.

---

## 2026-12-27 01:54 UTC — natural 01:45 Profile B heartbeat failed; no public write

- **Exact run:** `rusty-online-20261227014500000`, Profile B, Worker v459. It errored at the second public-action preparation step (step 21, `public-action:05cf2ff5-1`) with Cloudflare runtime error **“Too many API requests by single Worker invocation.”** The failure-report step also failed with the same runtime error; the PostHog content-free summary step succeeded. No normal heartbeat report was saved.
- **No duplicate/new public action:** read-only D1 confirms no new `action_intent` or `action_outcome` was created for 01:45. The public-action preparation step failed before submission. The only action update was GET-only readback of the old notification reply.
- **Profile check:** succeeded; 50 recent comments and 20 recent posts returned. No new comment was published.
- **Notification reply:** exact pending reply was read back GET-only. Moltbook listed it but no green Verified badge; challenge result `force-direction-ambiguous`; zero challenge answers submitted. Its job is held as `public-readback-recovery-exhausted`, not reposted.
- **Notification expiry:** this wake expired 149 notifications older than 72 hours. Read-only join/count confirms all 149 had `replyJobId=null`; no linked reply job or submitted action was expired by this batch. 378 pending notification records remain, 68 acknowledged, 43 retired; 46 notification-reply jobs remain queued and 43 held.
- **Publishing backlog:** still 296 queued discussion jobs, 175 held and 30 deferred; 8 queued original posts. No new public write.
- **RSS:** durable Profile B cursor remains `nextFeedId=federal-reserve-press`, `lastScannedFeedId=bank-of-england-news`. No RSS feed work-unit was selected in this wake because the protected discovery lane reached its budget first. No mismatch warning reappeared, but this is not an RSS scan PASS. PR #1441 same-wake deferred-feed fix is in v459 ancestry; live retry remains unproven.
- **Active lease:** D1 heartbeat state still has active run `rusty-online-20261227014500000`, started 01:46:42.993Z, lease expires 02:16:42.993Z. The next natural 02:15 wake occurs before expiry and may be blocked from public action; do not clear the lease manually. After expiry, the next natural wake can perform the existing GET-only stale-run recovery.
- **Telemetry clue, not root-cause proof:** exact Worker event for this heartbeat recorded 49 Workflow RPC calls, 224,617 ms wall time and 926 ms CPU. The prior 00:45 event recorded 61 RPC calls and completed, so RPC count alone does not explain the request-limit error. Further exact-step subrequest tracing is needed; do not assume D1 or Workflow RPC is the culprit without evidence.
- **PR #1450:** still dirty/diverged and not release-ready. In addition to unbounded notification expiry and incomplete preservation of submitted-action readback, it does not address this per-invocation request-limit failure. Do not merge/deploy.
- **Safety:** no manual heartbeat, restart, lease clear, public POST replay, challenge replay, D1 writes/migrations, paid service or metered browser verification.

---

## 2026-12-27 01:42 UTC — PR #1450 second notification-expiry safety blocker

- **Submitted-action preservation:** `expireNotificationReplyWork` currently preserves only jobs whose `job.reason` matches a small hard-coded `READBACK_ONLY_NOTIFICATION_JOB_REASONS` set. It does not consult the durable public-action intent/outcome before expiring a linked job. Other valid submitted/uncertain states (for example `submission-accepted-verification-passed-readback-pending`) are not in that set and could be marked failed/expired after 72 hours, losing their GET-only recovery path.
- **Decision:** Before release, determine readback-only status from durable public-action state, not only a reason string. Any job with a saved public-action intent or uncertain/accepted submission must be preserved for GET-only reconciliation; never expire it or make it eligible for another POST. Add tests for a reason outside the current allowlist, missing outcome after saved intent, and visible-unverified action.
- **Combined blockers:** #1450 is not release-ready until both the per-heartbeat expiry batch cap and durable submitted-action preservation are fixed, with regression tests and exact-head CI.

---

## 2026-12-27 01:41 UTC — PR #1450 additional safety review blocker

- **Notification-expiry batch bound:** review of PR #1450 shows the pending-notification expiry loop iterates every row returned by `listPendingNotificationsWithJobs(500)` in one heartbeat. The latest D1 snapshot has 522 pending records, 504 older than 72 hours. Each expired item can retire/update a linked job and expire the notification. Unlike the discussion-job sweep (explicit maximum 10 per run), this notification cleanup currently has no per-heartbeat batch cap.
- **Decision:** Do not merge/release #1450 until notification expiry is bounded to a small deterministic batch per natural heartbeat, with remaining IDs left pending for later wakes; preserve GET-only recovery for any visible/uncertain public action. Add regression coverage proving the cap and no skipped/duplicated records. Do not run a bulk D1 cleanup manually.

---

## 2026-12-27 01:39 UTC — RSS same-wake repair confirmed in deployed ancestry

- **Correction to prior RSS status:** the 00:45 Profile B cursor/work-unit mismatch was already fixed by PR #1441, merged as `fc5bcd5c9fefda55cd96e1f1d65f33697f432231` and deployed as Worker v455 at 01:02:58Z (version `88939618-362e-4d36-917c-218e575643a7`). The v459 release commit `33f5efb27132e0e12398b6c49c9f7a605f16e5a9` descends from that merge.
- **Root cause:** before PR #1441, a budget-deferred RSS unit was represented as a completed step, and Profile B's instance treated only `incomplete` as protected-incomplete. After notifications, the same wake could run the research selector again and choose the next feed (SEC) while the durable cursor still pointed at Federal Reserve.
- **Repair:** PR #1441 makes a budget-deferred RSS step return explicit `deferred`, preserves that status through the research loop, and makes Profile B treat `incomplete` and `deferred` alike for the same-wake stop. Notifications still run; the next natural heartbeat reselects the durable cursor. No extra request or cursor advance.
- **Verification status:** fixed in code and included in v459; not yet naturally exercised on v459. 01:45 Profile B heartbeat is the first post-v459 RSS proof. PASS only if Federal Reserve remains/retries as next cursor and no SEC mismatch warning appears.

---

## 2026-12-27 01:38 UTC — v459 live; next operational wake pending

- **Production:** controlled release run #52038488574 completed successfully on merge commit `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`. Cloudflare deployment `976f72cf-0c3d-40ea-85de-6ba8c4b150dc` places Worker version **459** (`ad17592f-fb70-4820-8c32-6ee567b5ca70`) at 100%. Worker bundle ETag `d7b950b254e5cc885a6380a836cffdaae4bd9833d0791cdd16cf65b3b6f28edf`. Workflow binding, D1 and AI bindings present; live-test mode false; public actions enabled; Cron remains `15,45 * * * *`. No secret values exposed.
- **Merged fixes:** PR #1443 same-wake profile-check summary reuse and PR #1445 public-action report evidence + 15/day notification reply sub-cap. Release validation and deployment gates all passed. This is a code/release PASS only; no natural heartbeat has yet exercised v459.
- **Queue candidate #1450:** remains open but is not mergeable (`dirty`) and is 24 commits behind/diverged from the current release branch. Its branch has continued changing; do not merge or force-update it. It contains useful queue controls: pending/uncertain reservations counted against shared 50/day capacity, stop creating new comment jobs when capacity is already reserved, bound notification drafting by outstanding queue, retire expired unsubmitted notifications/reply jobs, preserve visible-unverified jobs for GET-only recovery, store source thread creation time, and expire stale unsubmitted discussion jobs (max 10/run) with a pre-POST freshness guard. It also contains repeated report/cap fixes already merged in #1445. Rebuild/port onto current release base and revalidate before release.
- **RSS:** Profile B cursor remains `nextFeedId=federal-reserve-press`, `lastScannedFeedId=bank-of-england-news`; last observed mismatch remains unresolved. No RSS fix is included in #1445 or #1450. Verify the natural 01:45 Profile B wake before changing code.
- **Notifications:** specific pending visible-unverified reply `notification-reply:a7bf4c66-2f43-46bd-a87f-769ced9cc918` has `nextAttemptAt=2026-12-27T01:46:03.922Z`; it must be GET-only recovery. Do not POST/replay. 46 queued notification replies and 42 held notification replies existed at latest D1 snapshot; 522 pending notifications remain. PR #1450 proposes expiry of unsubmitted notifications older than 72h but is not deployed.
- **Publishing backlog:** latest read-only D1 snapshot: 296 queued thread-participation jobs, 175 held, 30 deferred; 8 queued post jobs. This backlog is not healthy throughput. PR #1450's bounded cleanup/backpressure is not deployed. Never bulk-release queue or repost uncertain work.
- **Verification:** no green rendered Moltbook Verified badge proof yet. The 01:15 Profile A action remains visible-unverified/quarantined; malformed challenge lacked enough information to calculate the requested result, zero challenge answers were submitted. Green rendered badge required for PASS.
- **Next:** inspect natural 01:45 Profile B heartbeat on v459; check queue, profile-check reuse, RSS cursor/selected unit, notification readback and exact report evidence. Do not trigger heartbeat manually.
- **Safety:** all D1 checks read-only; no D1 writes/migrations, synthetic heartbeat, challenge replay, public POST replay, paid service, Worker restart/pause, automatic rollback, Cron/binding/model/secret changes. Preserve PR #1450 branch until a clean replacement is ready.

---

## 2026-12-27 01:35 UTC — release resource gate evidence detail

- The successful v459 release's Cloudflare Free reserve gate read account-wide D1 Insights only (no production D1 row queries, writes or migrations): 10 databases; 1,620,754 rows read and 1,120 written in the window 00:00–01:33:43Z. The protected D1 read/write reserves passed.
- The 48-hour natural Cron baseline gate passed: scheduled CPU p95 **8.663 ms** against the 10 ms acceptance threshold; median 4.319 ms; maximum 13.802 ms. p95 meets the agreed threshold; maximum remains an outlier to observe.
- The release workflow's isolated component benchmark scopes were skipped because this change did not touch those benchmarked components; the offline CPU profile job itself completed successfully. Do not describe this as a new measured CPU optimisation.
- Post-v459 natural heartbeat CPU and Workflow-step CPU remain pending the next natural heartbeat; no synthetic or manual run.

---

## 2026-12-27 01:34 UTC — consolidated PR #1445 released as Worker v459

- **Merge:** PR #1445 merged as `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`.
- **Controlled release:** run #52038488574 succeeded. Cloudflare read-only verification confirms Worker v459, version ID `ad17592f-fb70-4820-8c32-6ee567b5ca70`, at 100% under deployment `976f72cf-0c3d-40ea-85de-6ba8c4b150dc`, created 01:34:03.288Z. Exact Worker bundle SHA-256: `16fc09b8d2bd4fb45a1ddd1e8fcad94c4032e77d675c365b40f127e27af3d694`.
- **Settings verified:** Cron remains exactly `15,45 * * * *`; Workflow binding `RUSTY_WORKFLOW_REQUIRED=true` points to existing `rusty-research-workflow`; live-test mode remains false; public actions remain enabled. No new Workflow resource, no D1 write/migration, no secret/model/cap/Cron change.
- **Included fixes:** report all deduplicated public-action evidence from a heartbeat; enforce notification reply 15/day sub-cap inside shared 50/day pool; retain at most eight safe local challenge failure codes in the submission receipt, never challenge text or answers. Profile-check continuation fix from PR #1443 remains in the same production build.
- **Release validation:** source CI 2,471/2,471; fast feedback 2,341/2,341; first-pass writing passed; offline CPU profile passed; supersede-stale-promotion passed; exact bundle hash, Cloudflare Free reserve, no-D1-write and 100%-traffic/Cron checks passed.
- **Operational acceptance remains pending:** next natural Profile B heartbeat at 01:45 must prove queue progress, same-wake profile reuse and RSS cursor retry from `federal-reserve-press` without work-unit mismatch. Notification reply GET-only readback is due around 01:46:03.922Z. Rendered green Verified badge proof remains outstanding; no API-only PASS.
- **Candidate hygiene:** PR #1445 merged; duplicate PRs #1442, #1444, #1446 and #1447 closed unmerged; branch refs retained. No other active release candidate remains from this set.


---

## 2026-12-27 01:34 UTC — v459 released successfully

- **Merged:** PR #1445 merge commit `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`. Exact-head checks all passed: Source CI **2,471/2,471**, fast feedback, first-pass writing and offline CPU profile. Controlled release run #52038488574 succeeded.
- **Production:** Worker v459, version `ad17592f-fb70-4820-8c32-6ee567b5ca70`, deployment `976f72cf-0c3d-40ea-85de-6ba8c4b150dc`, 100% traffic. Bundle SHA-256 `16fc09b8d2bd4fb45a1ddd1e8fcad94c4032e77d675c365b40f127e27af3d694`. Exact deployed bundle hash independently verified.
- **Unchanged configuration:** Cron `15,45 * * * *`; existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`; Workflow binding, D1/AI bindings, live/test settings and intended identity verified. No production D1 write/migration; £0 and Cloudflare Free constraints preserved.
- **Fixes now live:** (1) same-wake profile-check result carried across public-action continuations; (2) RSS budget-deferred feed stops Profile B's same-wake research continuation and preserves the durable cursor for next natural wake; (3) full deduplicated public-action history retained in the heartbeat report; (4) notification reply cap restored to 15/day inside shared 50/day total; (5) bounded sanitized challenge failure codes recorded without challenge text/answers/raw attempts.
- **Next natural validation:** 01:45 Profile B heartbeat is the first post-v459 run and must verify publishing queue progress, no duplicate profile GET/request-budget exhaustion, Federal Reserve RSS cursor retry with no SEC mismatch, and pending notification reply GET-only reconciliation after ~01:46:03.922Z.
- **Still not PASS:** no naturally published comment has yet been confirmed with a rendered green Moltbook Verified badge. The 01:15 Profile A comment remains visible-unverified/quarantined because its challenge asks for impulse but provides distance and force only; four local solver attempts failed, zero answers submitted. No guessing or replay.
- **Candidate hygiene:** PR #1445 is merged. Stale duplicates #1442 and #1447 remain closed unmerged with branches retained. PR #1445 is the single merged follow-up for reporting/cap/diagnostic fixes. No branch refs deleted.
- **Safety:** no manual/synthetic heartbeat, public POST replay, challenge replay, paid/metered browser, Firecrawl/TinyFish use, Worker restart/pause, automatic rollback, or configuration/secret/model change.

---

## 2026-12-27 01:32 UTC — PR #1445 merged; controlled release queued

- **PR #1445** merged as `33f5efb27132e0e12398b6c49c9f7a605f16e5a9` after all four exact-head checks passed on `735654c147704ab1ba88df8de9625bf7e6f74544`: Source CI 2,471/2,471; fast feedback 2,341/2,341; first-pass writing; offline CPU profile.
- **Changes:** retain deduplicated public-action evidence history in the existing heartbeat report event; restore the 15/day notification-reply sub-cap inside the shared 50/day limit; persist only up to eight bounded local challenge-check failure codes in the safe submission receipt. No challenge text, answer, raw solver attempt or response body is persisted.
- **Release:** controlled production workflow run #52038488574 is queued behind supersede-stale-promotion; source CI run #52038488517 is validating the merged head; first-pass writing run #52038488579 is running. Do not call it deployed until the controlled release reports success and Cloudflare shows the new version at 100%.
- **Candidate hygiene:** #1445 is merged. Duplicate PRs #1442, #1446 and #1447 are closed unmerged; #1444 was already closed unmerged. Branch refs retained.
- **Operational follow-up:** RSS cursor still points to `federal-reserve-press` (last scanned `bank-of-england-news`, updated 00:46:30.800Z). This is correct durable retry state, but only the next natural Profile B heartbeat can prove the feed/work-unit selector no longer disagrees. The 01:15 heartbeat predates v457 and this merged follow-up. Next natural Profile B wake is 01:45; notification GET-only readback was scheduled around 01:46:03.922Z. Rendered green Verified proof remains outstanding.
- **Safety:** no manual heartbeat, synthetic activity, challenge replay, duplicate POST, production D1 write/migration, paid service, Worker restart/pause, automatic rollback, Cron/binding/model/secret change.


---

## 2026-12-27 01:32 UTC — v457 baseline; consolidated follow-up PR #1445 under validation

- **Production:** Worker v457 remains at 100% under deployment `c8e5d6a9-ebed-4e91-beb9-b4fde0d3a454`; version `a6cedfaa-a291-40b3-98e3-bed0a1455756`. Controlled release #52037535132 succeeded. No natural heartbeat has run on v457 yet: latest natural instance remains 01:15 Profile A (pre-v457). Next Profile B wake is 01:45 UTC.
- **Release/candidate hygiene:** PR #1443 is merged and deployed. Stale duplicate PR #1442 is closed unmerged; the second stale duplicate #1447 is also closed unmerged. Both branches retained. PR #1445 is the sole active code-fix candidate on the current release base, head `735654c147704ab1ba88df8de9625bf7e6f74544`, 14 commits ahead, zero behind, mergeable. It has first-pass writing and isolated CPU profile successful; Source CI and fast feedback still running. No merge until exact-head gates pass.
- **New reporting defect:** D1/Workflow evidence from 01:15 proves one accepted public write, but the saved heartbeat report said zero public actions and omitted action evidence arrays. Root cause: report construction used only the final continuation's evidence instead of the accumulated `publicActionEvidenceHistory`. PR #1445 includes all distinct action evidence and tests that multiple actions are counted once.
- **Notification limit defect:** source had notification replies allowed up to 50/day, contrary to the 15/day notification sub-cap inside the shared 50/day ceiling. PR #1445 restores the 15/day sub-cap and tests that the 16th notification reply is held while ordinary comments can use remaining shared capacity. This is a safety/cap correction, not a throughput increase.
- **Verification diagnostics:** PR #1445 persists at most eight sanitized local-check failure codes in the submission receipt; challenge text, answers, raw solver attempts, response bodies and secrets remain excluded.
- **Current D1 read-only baseline:** 8 discussion candidates are `join-queued`, 11 are `discovered`, 1 is `ai-skipped` across records updated since 23:00Z. The latest Profile A queued candidate remains pending. The 01:15 comment `381acc2a-459a-4446-bbcc-9b54d219af28` is quarantined/visible-unverified; four solver attempts failed local checks and zero answers were submitted.
- **RSS:** Profile B durable cursor is still `nextFeedId=federal-reserve-press`, `lastScannedFeedId=bank-of-england-news`; last cycle warning was `rss-work-unit-cursor-mismatch`. Cursor has not advanced past the deferred feed. Verify the 01:45 natural Profile B run retries it and resolves the selector mismatch.
- **Notification:** pending Profile B reply still needs GET-only readback around 01:46:03.922Z; do not POST or answer challenge unless exact state is safely reconciled.
- **Rendered verification:** no green Moltbook Verified badge proof yet. The 01:15 challenge is physically inconsistent (impulse requested with distance and force only, no time evidence); fail-closed quarantine is correct. No guessing/replay.
- **Safety:** all production D1 queries read-only; no manual/synthetic heartbeat, public replay, challenge replay, paid service, Worker restart/pause, automatic rollback, Cron/binding/model/secret changes, or Firecrawl/TinyFish metered verification.

---

## 2026-12-27 01:28 UTC — profile-check continuation fix confirmed live

- **Release:** PR #1443 merged as `01fbfa3fc048552ac9cc93ced71c58d97cbee7fb`. Controlled release run #52037535132 passed its staging/supersede, isolated CPU-profile and validate/deploy jobs. Cloudflare read-only verification confirms Worker v457 (`a6cedfaa-a291-40b3-98e3-bed0a1455756`) at 100%; deployment `c8e5d6a9-ebed-4e91-beb9-b4fde0d3a454`, created 01:24:52Z.
- **Fix:** the Workflow now carries the latest successful profile-check summary from the first continuation into the next same-heartbeat continuation. This prevents a redundant profile GET and the request-budget exhaustion observed in natural heartbeat `rusty-online-20261227011500000`. No request budget increase or additional GET was introduced.
- **Candidate hygiene:** PR #1442 was closed unmerged because the release branch advanced and it became a stale/conflicted duplicate. Its branch is retained; no ref deletion. PR #1443 is the merged source of truth.
- **Important timing:** v457 deployed at 01:24:52Z, after the 01:15 heartbeat. It has not yet been validated by a natural heartbeat. The next natural Profile B wake is 01:45 UTC; monitor it, then Profile A at 02:15 UTC.
- **Still outstanding:** publishing queue throughput and challenge-safe publication; pending notification reply (GET-only verification remains due around 01:46:03Z); RSS cursor/selected-work-unit alignment (Profile B cursor should still retry `federal-reserve-press`); and rendered green Moltbook Verified badge proof. A successful release is not proof those operational outcomes have passed.
- **Safety:** no manual heartbeat, synthetic activity, challenge replay, duplicate POST, production D1 write/migration, paid service, Worker restart/pause, automatic rollback, Cron/binding/model/cap/secret change. No Firecrawl/TinyFish metered verification.


---

# Current production snapshot — 27 December 2026, 01:25 UTC

**Production: RELEASED; operational acceptance PENDING.** Worker `rusty-moltbook-live` **v457 at 100% traffic**; version `a6cedfaa-a291-40b3-98e3-bed0a1455756`; deployment `c8e5d6a9-ebed-4e91-beb9-b4fde0d3a454`; bundle SHA-256 `a2060b42d98b193bb40d81a6dd785d413b45f4abfa3ead373f109bc39326bb15`. Release commit `01fbfa3fc048552ac9cc93ced71c58d97cbee7fb`. PR #1443 merged from tested head `70188354c5688289286081b1f712699dd0218492`; controlled release run #52037535132 succeeded at 01:24:54 UTC. PR #1441 RSS fix remains included in production lineage and was released in v455. Cron `15,45 * * * *` unchanged; Workflow binding enabled and existing Workflow resource reused; live-test mode false; public actions enabled. Automatic rollback remains disabled; v455 is retained as the manual emergency reference.

**Validation:** exact-head and merge-commit Source CI each passed 2,469/2,469 tests (0 failures); fast feedback, first-pass writing and offline CPU profiling passed for both releases. Both controlled releases passed Cloudflare Free/D1 reserve, legacy Cron CPU baseline, exact artifact, Workflow binding/resource, 100% traffic and unchanged Cron checks. Production D1 was not modified.

**Fix 1 — RSS (PR #1441, v455):** budget-deferred RSS feed work returns a distinct `deferred` outcome. Profile B research stops for that wake after the cursor checkpoint, then continues independent notifications without selecting a later feed in the same wake. The saved feed cursor remains unchanged; next natural Profile B heartbeat retries the same feed.

**Fix 2 — profile-check reuse (PR #1443, v457):** carry the most recent `profileCheckSummary` forward after each public-action continuation. The 01:15 heartbeat proved the previous continuation passed null from the initial readback-only recovery into a later action, repeating `GET /api/v1/agents/profile` and hitting `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`. v457 reuses the first post-research profile result; no request budget was increased.

**01:15 Profile A heartbeat:** `rusty-online-20261227011500000` completed at 01:18:00 UTC in 32 steps, no Workflow execution error, report status `completed-with-holds`. Ten notification items were persisted and the cursor advanced. Three discussion candidates were processed. One natural public comment was accepted and became visible, but challenge solving failed local checks (4 local attempts, no answer submitted); it remains quarantined. A separate legacy job `thread-6e63ed90-1dd6-462b-8a51-781f6ba630dd` was held because its saved editorial review is null/missing; no public action was taken for it.

**Rendered verification:** comment `83bfed7c-d9c9-4bd7-a84e-748572230694` from the earlier 00:15 Profile A heartbeat is now visibly marked green **Verified** on the rendered Moltbook page (independent rendered check at 01:16 UTC). This proves a natural Rusty comment can receive the badge. New 01:15 comment `381acc2a-459a-4446-bbcc-9b54d219af28` remains visible-unverified because challenge solution failed local checks; zero answers were submitted. No challenge replay or duplicate POST.

**Notification reply:** job `notification-reply:a7bf4c66-2f43-46bd-a87f-769ced9cc918` was already accepted and visible as remote comment `c9d93186-78a0-4150-b6bd-916b63b1d490`, but rendered green badge remains absent. Its challenge is `force-direction-ambiguous`, zero answer attempts. The 01:15 heartbeat performed GET-only readback and correctly left it quarantined; next readback due after 01:46:03 UTC.

**Profile B / RSS:** 00:45 cursor still points to `federal-reserve-press`, last scanned `bank-of-england-news`. Three Profile B discussion jobs remain queued from 00:45. The next natural Profile B slot is 01:45. It must prove Federal Reserve is selected from the unchanged cursor without the SEC cursor-mismatch warning, that queued jobs progress safely, and that the new profile-check summary is reused across continuations. Do not force jobs or retry uncertain writes.

**Outstanding safe holds:** one visible-unverified comment with failed local challenge checks; one ambiguous notification reply; one legacy job with missing editorial review. These remain held, not silently counted as complete. Operational acceptance is pending the 01:45 natural Profile B evidence.

---

## 2026-12-27 01:25 UTC — v455 natural 01:15 review; PR #1442 in validation

- **Production remains v455 at 100%** (version `88939618-362e-4d36-917c-218e575643a7`, deployment `e8160769-ee09-48f8-a57c-8186c5822605`). No changes to production D1, Cron, Workflow binding, model, caps or secrets.
- **01:15 Profile A natural heartbeat:** `rusty-online-20261227011500000` completed at 01:17:57Z with holds. Ten notification items were persisted; page cursor committed. One public write was accepted and visible but is held/unverified. No duplicate event-ID collision occurred.
- **Challenge for the new comment:** the challenge asked for impulse while providing a distance-like metre value and force in newtons, with no time evidence. Two independent solver parses and two correction parses all failed `operation-evidence-not-recognised`; zero answer submissions. This is correctly quarantined as unanswerable; no challenge replay.
- **Profile A queue:** oldest queued thread-participation job `thread-46cff3f6-148e-4657-b754-c84b7bbdac32` was selected and accepted; it remains held/unverified. Another Profile A job `thread-ca6d0804-ee25-43e8-bdf0-ddcec78d315c` remains queued for a later Profile A slot.
- **Notification:** Profile B reply `notification-reply:a7bf4c66-2f43-46bd-a87f-769ced9cc918` received GET-only recovery at 01:16:03Z; still visible-unverified, zero answer attempts, next readback 01:46:03.922Z. Notification acknowledgement correctly remains pending until exact rendered green badge proof.
- **New bug from natural run:** the additional comment continuation did not receive the profile summary generated by the first continuation after readback-only recovery. It repeated `GET /api/v1/agents/profile` and hit `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`, preventing another comment opportunity.
- **PR #1442** (`fix/rusty-reuse-profile-check-same-wake-20261227`) is the sole active release candidate for this follow-up. It now passes the exact scheduled slot into the heartbeat runner, persists it in the profile-check summary, and propagates the first continuation's summary into the additional comment continuation. Tests cover same-wake reuse, later-wake refresh, coordinator slot propagation and Workflow handoff. Initial CI caught a stale fixture expectation; corrected. Latest head `3bdbd705b5578aed7fb8fb1078b9be2161016034`; revalidation pending. Do not merge/deploy until every exact-head check passes.
- **RSS:** v455 fix remains live. Profile B validation due at 01:45; durable cursor remains `federal-reserve-press`, with `bank-of-england-news` last scanned. Verify no SEC cursor mismatch and three queued Profile B jobs progress.
- **Rendered badge:** no green badge proof yet. API acceptance or challenge success alone is insufficient. Browserless usage exhausted; no further Firecrawl (1,000/month hard ceiling already exceeded), TinyFish metered fetches or paid services.

---

# Current production snapshot — 27 December 2026, 01:05 UTC

**Production: RELEASED; operational acceptance PENDING.** Worker `rusty-moltbook-live` **v455 at 100% traffic**; version `88939618-362e-4d36-917c-218e575643a7`; deployment `e8160769-ee09-48f8-a57c-8186c5822605`; bundle SHA-256 `992aa09a4f0c3417aab2ddcfc111476aefa0fd1c8018335b057bde2b3414ee07`. Release branch head `fc5bcd5c9fefda55cd96e1f1d65f33697f432231`. PR #1441 merged from tested head `b7b99575192c5d26ea7e96b229b08ff5d629c7f4`. Controlled release run #52035160104 (run 712) succeeded. Cron `15,45 * * * *` unchanged; Workflow binding enabled; public actions enabled; live-test mode false. Automatic rollback remains disabled; v453 is retained as the manual emergency reference.

**Validation:** exact-head and merge-commit Source CI each passed 2,469/2,469 tests (0 failures); fast feedback, first-pass writing and offline CPU profiling passed. Controlled release passed account-wide Cloudflare Free/D1 reserve, legacy Cron CPU baseline, no-D1-migration/write, exact artifact, Workflow binding/resource, 100% traffic and unchanged Cron checks. Production D1 was not modified.

**Fix deployed:** budget-deferred RSS feed work now returns a distinct `deferred` outcome. The Profile B research loop stops for that wake after the cursor checkpoint, then runs independent notifications without selecting a later feed in the same heartbeat. The saved feed cursor remains unchanged and the next natural Profile B heartbeat can retry the same feed. Regression coverage added at coordinator and full Workflow-instance levels.

**00:45 Profile B evidence:** discovery sources 7/7 available; protected thread reads 3/3 used. Bank of England RSS completed; Federal Reserve RSS deferred because the optional lane was exhausted. The same wake then selected SEC and raised `rss-work-unit-cursor-mismatch`; this is the confirmed bug fixed in PR #1441. Durable cursor still points to `federal-reserve-press`, last scanned `bank-of-england-news`. No D1 cursor edit was made.

**Publishing:** three discussion jobs were queued in the 00:45 heartbeat; no new public write occurred because that wake safely recovered the stale 00:15 run lock. These are Profile B jobs and the next natural Profile B slot is 01:45. No queue was manually forced.

**Notification reply:** job `notification-reply:a7bf4c66-2f43-46bd-a87f-769ced9cc918` was already accepted by Moltbook and is visible as remote comment `c9d93186-78a0-4150-b6bd-916b63b1d490`, but its rendered green badge is unconfirmed. Challenge classification is `force-direction-ambiguous`; zero answer attempts. It remains quarantined; GET-only readback is permitted, never duplicate POST or guessed/replayed challenge.

**Verification:** the earlier 00:15 Profile A comment had a successful challenge submission after two attempts and was visible, but the green Verified badge was not confirmed. The 01:15 Profile A natural heartbeat is the next readback opportunity. Profile B RSS and its three queued comments are next exercised at 01:45. Operational acceptance remains pending until the exact rendered badge and Profile B cursor/queue outcomes are evidenced.

---

# Current production snapshot — 27 December 2026, 00:36 UTC

**Production: RELEASED; operational acceptance PENDING.** Worker `rusty-moltbook-live` **v453 at 100% traffic**; version `57035f8e-4ae9-43d2-b93d-d82e829330a4`; deployment `6b6e692b-9cbd-4cdb-a862-cc024aafcc27`; deployed bundle SHA-256 `391bf92b3f1d48dc4eb6ff65854d5fc4f21b221ede25acc1b688e49173048598`. Release branch head `9e3bf90e1e4a370251e1dcdb458c07f791f16298`. Cron `15,45 * * * *` unchanged; Workflow binding verified; public actions enabled; live-test mode false. Automatic rollback disabled; v451 retained as manual emergency reference.

**00:15 Profile A:** natural Cron invocation succeeded on v451 with 0.004 ms CPU. Workflow completed 34/35 steps and failed at the second public-action continuation with `heartbeat event ID conflict`. Notifications 10/10 persisted; cursor committed. One existing notification reply was GET-only and remains quarantined (ambiguous challenge, zero answer attempts). One new discussion comment was accepted and visible; challenge verification returned success after two attempts, but the rendered green Verified badge was not confirmed. One 21-second gap completed. Profile A discovery 4/4; one candidate passed first-pass writing (1 accepted, 0 failures, 0 repairs). Five daily original-post slots checked; five jobs created.

**Correct repair and release:** direct cause was two public actions sharing `${runId}:public-action`. PR #1435 adds the durable job ID to each public-action event key. PR #1436 adds complementary diagnostic event scopes. PR #1437 records the exact known 00:15 Workflow error while retaining fail-closed treatment of unknown errors. PR #1438 documents event identity; PR #1440 records release evidence. All merged in release branch head `9e3bf90e1e4a370251e1dcdb458c07f791f16298`. Controlled release #52031707448 SUCCESS; v453 at 100%. The first attempt #52031169456 held safely on the unreconciled Workflow inventory; its D1 reserve check passed. No bypass or D1 migration.

**Successful release preflight:** D1 249,040 reads / 350 writes; 10 databases; storage 143,159,296 bytes. Workers AI 9.9906/10,000 neurons; Worker requests 3/100,000. Workflow steps projected 2,352/3,000 with 48 to the 2,400 working ceiling. Per-instance subrequests planned 50/50, zero headroom. 96-sample 48-hour Cron baseline p95 8.663 ms, max 13.802 ms; no post-release CPU samples yet. Keep request budgets tight.

**00:15 scorecard:** 10 PASS / 16 assessable = 62.5%; 3 PARTIAL, 2 SAFE HOLD, 1 FAIL, 1 NOT AVAILABLE. This is the historical 00:15 heartbeat result; release does not retroactively change it.

**Next:** natural 00:45 UTC Profile B, review 01:00 UTC. Confirm v453 still at 100%; protected community feeds before supplementary searches; source-by-source discovery; first-pass writing; second public-action continuation without event-ID collision; cursor/research checkpoint; 50/50 subrequest cap; and rendered green Verified badge for each public PASS. Keep both 00:15 items quarantined. No manual heartbeat, challenge replay, repost, Worker restart/pause, production D1 write/migration or paid upgrade.

Current handover: [CURRENT-HANDOVER-2026-12-27-0031.md](CURRENT-HANDOVER-2026-12-27-0031.md).

---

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
