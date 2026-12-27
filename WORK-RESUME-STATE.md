# Work Resume State

## 2026-12-27T13:58:30Z UTC — v477 remains live; release held for D1 daily reset

### Production
- Worker `rusty-moltbook-live` v477, version `fcb82935-5c09-46a4-a92e-ee68d69c2a08`, deployment `860d7ebc-b6ee-4230-a460-e0d955924132`, 100% traffic. Workflow `rusty-research-workflow` version `1609f728-7e59-400e-8d75-1dca285e09ea`; Cron `15,45 * * * *` unchanged.
- No new Worker upload, staging, Workflow activation or traffic promotion occurred in the failed controlled release attempts.

### Merged source fixes — not live yet
- PR #1499 / merge `bf2d7309d79e29b2b8fa906609d6ce0c5b8259dd`: priority-1 scheduled original posts now precede older priority-2/3 comment submissions. Saved intent/idempotency identity and uncertain-action readback-only handling are unchanged.
- PR #1500 / merge `4ec31a19f63404185f979da28bb44beea29d490b`: exact-slot Observability fallback uses metadata.service/origin/heartbeat filters and dry query; row ceiling 1.25m, 50 MB byte cap unchanged; 96/96 and <10 ms checks unchanged.
- PR #1502 / merge `2973b54d8572ef17714c18c74b250a92eaef9c69`: one bounded 1-second retry for an incomplete errored-Workflow list, with strict count/cursor/exact allowlist checks and fail-closed diagnostics.
- The 07:45 natural CPU slot is verified at 4 ms; actual release query 1,074,310 rows / 39,681,091 bytes. All nine current errored Workflow IDs/details match the immutable historical allowlist.

### Sole open candidate — do not merge before UTC reset
- PR #1503 marker-only, exact head `58b4f48ead14bb235a76c5baef2debd1cd8046cc`, base `2973b54d8572ef17714c18c74b250a92eaef9c69`; only open PR.
- Exact-head Source CI 2,514/2,514, fast feedback PASS, first-pass writing 154/154. Artifact #17979063971; ZIP SHA-256 `8b394741816e8897ae2d24aec1c749f900161d832a751e77b43f1bfb89ca5be4`.
- Latest release #52118533146 failed before upload at genuine Cloudflare Free D1 reserve: 3,765,789 reads / 8,347 writes; working ceilings 3,750,000 reads / 75,000 writes. Read ceiling exceeded by 15,789. **Do not merge PR #1503 before 2026-12-28T00:00:00Z.** At/after reset, re-read D1 Insights and merge only if below both ceilings.

### Three heartbeat investigations
- 13:15 Profile A: five original-post slots checked, zero jobs created, three existing queue jobs processed, zero original posts today. Last attempt 26 Dec 21:17. Scheduler fix is merged but not live; no manual post or regeneration.
- Editorial review: legacy job `thread-1594ab5b-c946-4bbf-b3bd-078369983ead` has null saved review and is terminally held. Never fabricate/backfill review or resend.
- 13:45 Profile B: 7/7 protected discovery sources, one candidate deferred, zero public writes. Queue count 366 versus 30 remaining shared daily slots (20/50 already committed); no capacity bypass or cap increase.

### Next actions
1. Wait for 2026-12-28T00:00:00Z; read D1 Insights once and confirm reads <3.75m and writes <75k. If not, keep PR #1503 unmerged.
2. Recheck PR/base/open-PR guard, then merge #1503 exact head and let the normal controlled release run all gates.
3. Independently verify new Worker version, exact bundle, 100% traffic, Workflow/D1/AI bindings and unchanged Cron.
4. Review next natural :15/:45 heartbeat for original post priority and exact public readback. No manual public test.
5. Keep legacy editorial job held and discussion capacity gate intact.

Full handover: `CURRENT-HANDOVER-2026-12-27-1357.md`. Notion remains source of truth; Canva remains UNVERIFIED; recycle-bin safeguards unchanged.

---

# Work Resume State

## 2026-12-27T12:00:10Z UTC — v475 deployed; await natural Profile B validation

### Production
- Worker `rusty-moltbook-live` v475; version `b58e18ad-4122-42a9-9d68-ff1a5e728f1e`; deployment `0d2ba2db-a4af-48e0-8fac-9020634ede0c`; 100% traffic.
- Deployed `index.js` SHA-256 `93706a10da5e5da057a484c26ab128e1ee1b1837b18bf9a6a81b8fa82e368d28`; version tag/message identify merge commit `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`.
- Controlled release #52104751457 succeeded. Workflow resource `rusty-research-workflow` / class `RustyResearchWorkflow` / version `a643acb7-50fa-4ebd-bc63-e904bbdb60c5` is present. Expected bindings live; Cron `15,45 * * * *` unchanged. No D1/KV write or migration.

### Profile B fix now live
- PR #1497 merged and deployed. It changes a budget-deferred discovery scan's result from `completed` to `deferred`, preventing the same-wake research finaliser from being selected again after the notification lane.
- No discovery request, fresh-thread-read, public-action or CPU limits were raised. PR #1496 remains closed unmerged and its original branch/ref is retained until natural validation.
- First natural Profile B validation is **12:45 UTC**. Confirm the saved discovery plan resumes once, no same-wake finaliser repeat, RSS cursor/plan state is preserved, notifications and cursor commit, activeRun clears, public writes remain zero unless the immediate readback and rendered green-badge rules pass.

### Recent evidence
- 12 natural heartbeats 06:15–11:45 completed; all scheduled Cron CPU below 10 ms; 90 notifications persisted; zero public writes.
- Profile A v473: 10:15 safe deferral checkpointed; 11:15 completed five research steps with checkpoint. Check 12:15 for regression.
- Profile B 11:45: protected discovery seven steps; one optional search deferred; final discovery work unit retained for later. RSS cursor active, next feed `cloudflare-changelog`.

### Next actions
1. Review natural 12:15 Profile A and exact scheduled Cron record.
2. Review natural 12:45 Profile B and verify the PR #1497 fix.
3. Continue exact GET-only evidence checks for notifications, cursor, challenge result, rendered green badge, public readback and activeRun/lastRun.
4. Keep Notion current. Canva remains UNVERIFIED / NOT RECONCILED until all pages can be previewed and visually checked.
5. After successful natural B validation, archive PR #1496 exact head at the existing recycle-bin safeguards; keep original refs.

### Standing constraints
£0 / Cloudflare Free; Gemma 4 26B remains default. No synthetic heartbeat, manual trigger, restart/pause, challenge replay, direct Worker upload, D1/KV write/migration, paid service or secret exposure. Public-only; shared 50/day published comment/reply cap; max 3 public actions/heartbeat; 21-second spacing; no blind resend. Rendered green Verified badge required for public PASS.

Full handover: `CURRENT-HANDOVER-2026-12-27-1200.md`.

---

# Work Resume State

## 2026-12-27T11:55:40Z UTC — PR #1497 merged; controlled release #52104751457 running

### Production
- Worker `rusty-moltbook-live` remains v473; version `cacfde78-3218-41df-8236-c13ebf302b74`; deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`; 100% traffic.
- Deployed source `f10759a4a42d6ba15a127d136234477f62379201`; bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- Release branch head/merge SHA is `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`. Controlled release #52104751457 started automatically; exact-head guard passed; merge-SHA writing passed; merge-SHA Source CI and offline CPU profile are still running. No upload/staging/promotion yet.
- PR #1497 exact head `f7d4785fd6e5148c70647a18c2550373b8220d04`; all four exact-head checks passed (2,502/2,502 full suite, fast feedback, writing, offline CPU profile). PR merged. Open PRs: 0.

### Fix under release
- Profile B's budget-deferred discovery scan previously returned step status `completed` instead of `deferred`, causing the post-notification research loop to select the same incomplete finaliser again in the same heartbeat.
- PR #1497 propagates `deferredDiscoveryScanId` as `deferred`, preserving the durable plan for a later natural B wake and allowing notifications to finish. No discovery/request/thread-read/public-action limits were raised.
- PR #1496 is closed unmerged and its original branch/ref remains protected until the replacement is deployed and naturally validated. PR #1493 remains parked.

### Live evidence and next steps
- Twelve natural heartbeats 06:15–11:45 completed; 12/12 scheduled Cron invocations below 10 ms; 90 notifications persisted; zero public writes.
- Profile A checkpoint improvement confirmed at 10:15 and 11:15. Profile B 11:45 scan remains durably due; after the fix is live, the next natural B wake should finish the deferred scan without a same-wake finaliser retry.
1. Continue monitoring existing release run #52104751457; do not manually dispatch or bypass gates.
2. If release succeeds, independently verify exact Cloudflare Worker version, 100% traffic, bundle hash, Workflow/D1/AI bindings and unchanged Cron. If it fails, diagnose exact gate and keep v473 live.
3. Review natural 12:15 Profile A and 12:45 Profile B; no synthetic triggers.
4. Keep Notion report/board current. Canva remains UNVERIFIED / NOT RECONCILED; no saved changes.
5. Archive PR #1496 exact head only after #1497 release and natural validation; original ref remains protected meanwhile.

### Standing constraints
£0 / Cloudflare Free; Gemma 4 26B remains default. No synthetic heartbeats, manual triggers, restart/pause, challenge replay, direct Worker upload, D1/KV writes/migrations, paid services or secret exposure. Public-only; shared 50/day published comment/reply cap; max 3 public actions/heartbeat; 21-second spacing; no blind resend. Green rendered Verified badge required for public PASS.

Full handover: `CURRENT-HANDOVER-2026-12-27-1155.md`.

---

# Work Resume State

## 2026-12-27T11:54:30Z UTC — v473 live; PR #1497 is the sole candidate

### Production
- Worker `rusty-moltbook-live` v473; version `cacfde78-3218-41df-8236-c13ebf302b74`; deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`; 100% traffic.
- Exact deployed source `f10759a4a42d6ba15a127d136234477f62379201`; bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- Release branch head is `6974238b2d28caf36392071fc5241946db68dda9`; six commits since deployed source are documentation-only. Cron `15,45 * * * *`; Workflow and expected bindings remain live.

### Sole in-flight candidate
- PR #1497: `fix/profile-b-deferred-discovery-status-20261227-r2`, exact head `f7d4785fd6e5148c70647a18c2550373b8220d04`, base `6974238b2d28caf36392071fc5241946db68dda9`, mergeable.
- Root cause: when Profile B's protected search returns a budget-deferred discovery scan, the research coordinator ends the scan but reports the step as completed. The final same-wake research loop then selects the same finaliser again, leaving the run partial. Candidate propagates `deferred` status for `deferredDiscoveryScanId`, keeps notifications running and lets the durable scan be re-evaluated on the next natural B wake.
- Exact-head checks: first-pass writing #52104543404 PASS; Source CI #52104543418, fast feedback #52104543416 and offline CPU profile #52104543402 RUNNING. Do not merge until all pass. Then recheck current PR head/base and open-PR inventory; merge exact head only. The release marker should trigger the existing controlled release. Never manually dispatch.
- PR #1496 is closed unmerged but its original branch/ref is retained until #1497 validation; #1493 remains parked for owner review. Open PR count: 1.

### Live heartbeat evidence
- 12 natural heartbeats 06:15–11:45 completed successfully; all scheduled Cron CPU below 10 ms; 90 notifications persisted; all cursors committed; zero public writes.
- Profile A v473: 10:15 safely deferred with checkpoint; 11:15 completed five steps with checkpoint.
- Profile B 11:45: protected discovery 7 steps; one optional search deferred by request budget; final discovery unit retained for next natural B wake. RSS cursor active, next feed `cloudflare-changelog`.
- Public actions remain held without rendered green badge. Never resend uncertain comments.

### Next actions
1. Review natural 12:15 Profile A and exact scheduled Cron evidence.
2. Review natural 12:45 Profile B; verify deferred discovery and RSS cursor resume with fresh budget.
3. Monitor PR #1497 exact-head checks; diagnose any failure without weakening gates.
4. Keep Notion current. Canva remains UNVERIFIED / NOT RECONCILED; no saved Canva edits.
5. Maintain recycle bin: #1496 is protected pending #1497 validation; no deletion of original refs.

### Standing constraints
£0 / Cloudflare Free; Gemma 4 26B remains default. No synthetic heartbeats, manual triggers, restarts/pauses, challenge replays, direct Worker uploads, D1/KV writes/migrations, paid services or secret exposure. Public-only; shared 50/day published comment/reply cap; max 3 actions/heartbeat; 21-second spacing; rendered green badge required for public PASS.

Full handover: `CURRENT-HANDOVER-2026-12-27-1154.md`.

---

# Work Resume State

## 2026-12-27T11:48:30Z UTC — resume from deployed v473 and natural heartbeat evidence

### Verified production
- Worker `rusty-moltbook-live` v473; version `cacfde78-3218-41df-8236-c13ebf302b74`; deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`; 100% traffic.
- Exact deployed source commit `f10759a4a42d6ba15a127d136234477f62379201`; bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- Controlled release #52091716304 succeeded. PRs #1494/#1495 merged. Workflow `rusty-research-workflow` and expected bindings present; Cron unchanged `15,45 * * * *`.
- CPU baseline 96/96: median 4.423 ms, p95 8.55 ms, max 13.802 ms. All 12 natural Cron invocations from 06:15–11:45 succeeded below 10 ms.
- No D1/KV migration/write, public Moltbook write, synthetic heartbeat, manual trigger, challenge replay, direct Worker upload or paid service.

### Natural heartbeat checkpoint
- All 12 natural heartbeats 06:15–11:45 completed successfully: six A and six B. 90 notifications persisted; all cursors committed; one reply draft accepted per wake; zero public writes.
- Profile A v473 confirmation: 10:15 deferral checkpointed; 11:15 research completed five steps and checkpointed. Continue to observe 12:15.
- Profile B 11:45: protected discovery completed seven steps; six sources available; agent-improvement search deferred by request budget; final discovery unit retained for later because public-action priority. RSS cursor from 10:45 remains active, last `openai-news`, next `cloudflare-changelog`. Verify at 12:45.
- Public verification remains held: uncertain comments are visible-unverified and no rendered green Verified badge is observed. Challenge acceptance without badge is not PASS. Public submission remains deferred if immediate GET-only readback reserve is insufficient.

### Next safe actions
1. At the natural 12:15 wake, read the exact Profile A Workflow instance and scheduled Cron record. Verify completion, checkpoint, notifications/cursor, public writes, readback/badge and activeRun/lastRun.
2. At the natural 12:45 wake, verify Profile B resumes the saved discovery work and then the active RSS cursor without exceeding 7 discovery requests or 3 fresh-thread reads. Do not borrow a fourth thread read.
3. Continue only exact, narrow, GET/read-only evidence checks. Do not repeat the broad six-hour Observability query (it returned 205 MB); use exact GraphQL scheduled CPU windows or exact Workflow IDs.
4. Keep Notion report and control board as source of truth. Canva remains UNVERIFIED / NOT RECONCILED until every page can be previewed and visually checked; no draft changes were saved.
5. Keep PR #1493 parked for separate owner review. No open PRs. Closed superseded CPU candidates and duplicate ordering branch are snapshotted in `RECYCLE-BIN.md`; original refs retained.

### Standing constraints
- £0; Cloudflare Free only; Gemma 4 26B remains Rusty's default brain.
- No DMs; shared published comment/reply cap 50/day; max 3 public actions/heartbeat; 21-second spacing; no blind resend.
- Green rendered Moltbook Verified badge required for public PASS.
- Firecrawl hard ceiling 1,000/month; current billing-period overrun means do not use. Browserless account limit reached; do not use. PostHog minimal content-free summary only.
- No manual heartbeat/watchdog/restart/pause; no synthetic events or challenge replays; no production D1/KV writes/migrations; no direct Worker edits.
- Automatic rollback disabled; manual emergency rollback only.

Full handover: `CURRENT-HANDOVER-2026-12-27-1148.md`.

---

# Work Resume State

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

## 2026-12-27T03:21:26Z — PR #1426 remains protected; parser guard is not in production

- PR #1426 closed-unmerged source branch `fix/rusty-ambiguous-force-operand-guard-20261226`, exact head `544df3a8b11a19008167f73aa74d29709fa020d5`.
- Exact comparison against current production-release head `3cd2bfe70b909d22d572c3c294cd802d51f30756` confirms the raw force-unit boundary parsing and unconsumed-number rejection for explicit other-claw operands are absent from production. The candidate's regression proving “twenty two one” is quarantined before solver interpretation and before answer submission is also absent.
- **Disposition:** preserve this branch as unique safety work. Do not archive, delete, rewrite, merge or deploy it during housekeeping. It requires a separate current-base review and exact-head validation before any future release decision.
- Decision recorded in `DECISION-LOG.md` commit `381b9bcdf133b6cc97ceef217a6c9cd4ac35c1c3`. No runtime/production change or public action.
 
---

## 2026-12-27T03:20:27Z — merged PR #1434 exact tested head archived

- **PR #1434:** merged as `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2` from exact tested head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`.
- **Archive ref:** `archive/recycle-bin/2026-12/branch-fix-rusty-two-comment-continuations-20261226-v2-606a6877`; exact SHA independently verified. Original source branch remains intact.
- **Content:** bounded extra comment-only continuation after safe GET-only recovery and a successful new public write, preserving lease/deadline, step budget, pending-action exclusion and notification failure diagnostics.
- **Documentation:** decision recorded in `DECISION-LOG.md` commit `8029bc0508350dd95e8d654750146082e1dd189c`; recycle-bin register commit `1b125e468da5dfe10fbd9aede033bfda6f4b75ad`; event ledger commit `f36e50e3e90b463c49be012dc9f6ea106bd9e423`.
- **Other reconciliation:** PR #1439 was already archived and indexed at its exact head when checked; no duplicate ref was created.
- **Next:** continue the earlier PR/branch inventory with exact source SHA, merge evidence and current production-tree comparison; preserve original refs and unique diagnostics. No open PRs at the latest check.
- **Safety:** archive-only; no branch deletion/movement/rewrite, runtime or production changes, D1/Workflow/Cron/secret/model/budget change or public Moltbook action.
 
---

## 2026-12-27T03:18:54Z — five more historical PR heads archived and verified

- **PR #1440:** merged docs-only v451 release-marker head `a471e37eaf68abba3a2a6f37fa29ebfc126c98a8` archived at `archive/recycle-bin/2026-12/branch-release-rusty-v451-event-id-reconciliation-20261227-a471e37e`.
- **PR #1444:** closed duplicate of merged PR #1443, exact head `1eb252a40041f831876edf2a658320eab28f4bc8` archived at `archive/recycle-bin/2026-12/branch-fix-rusty-reuse-profile-check-on-follow-on-20261227-1eb252a4`.
- **PR #1446/#1448/#1449:** three successive closed-unmerged versions of the consolidated heartbeat/report/notification candidate, exact heads `9cd47896eb032cc493c0a2d0c1a8f4b9d4a450a6`, `a152fe2e4a941eb2a48965c7ab8afa43d93e2f5e`, `e46a2f0f81108f93bc9f6d5896ff009c5667696f`; all archived under separately named exact-SHA refs. The final implementation is in merged PR #1456 and the current production-release tree.
- All five archive refs were independently read back at the exact source SHA. Original source refs remain unchanged.
- **Documentation commits:** decision log `190f041778a9e1ff40ece5194fb8752368a99516`; recycle-bin register `78a54adbbd2b7fd959b9b18bd52dc79ed6fb2580`; engineering event ledger `7dc13f70eeb38c5b6a87f4f61c0186d324cdf996`.
- **Next:** continue auditing the preceding PR/branch range and archive only exact merged or proven superseded heads. Keep unique diagnostic/recovery work and the production source branch protected. No open PRs at latest check.
- **Safety:** archive-only; no branch deletion/movement/rewrite, runtime change, production deployment, D1/Workflow/Cron/secret/model/budget change or public Moltbook action.
 
---

## 2026-12-27T03:17:07Z — PR #1450 supersession audit complete and exact head archived

- **Decision:** PR #1450's closed-unmerged head `f6c18b3b1b0559125cceeafcf70c248dcdb036ff` is superseded by the production-release tree. The source branch was 38 commits ahead / 29 behind release head `3cd2bfe70b909d22d572c3c294cd802d51f30756`, so exact file comparison was used.
- **Evidence:** its coordinator file is byte-identical to production; its Workflow report code is superseded by stronger production Map-based action-ID deduplication without the four-item truncation; its Workflow tests are superseded by production tests asserting both public actions and report counters through the durable report repository.
- **Archive:** `archive/recycle-bin/2026-12/branch-fix-rusty-public-queue-notification-reporting-20261227-f6c18b3b`; exact SHA independently verified. Original branch remains intact at the same SHA.
- **Documentation commits:** decision recorded in `DECISION-LOG.md` commit `c17349bca0de22adece8faa52d1d45b2614eba31c`; archive register commit `0ecafc6e9f62552abb1ae93df22d854e0d4d4722`; event ledger commit `fdb701d8a6ed850920c4a87feab08dc60bdfa457`.
- **Cleanup set now preserved:** exact snapshots for #1450, #1451, #1453, #1452, #1454, #1455 and #1456 are recorded in the recycle bin. Original source refs are retained.
- **Next:** continue reconciling other old branch families against merged PRs and current production ancestry; archive only verified merged/superseded snapshots not already indexed. Preserve the protected production source branch, unique diagnostics/recovery work and any ambiguous source history. Zero open PRs at latest check.
- **Safety:** archive-only; no branch deletion/movement/rewrite, production/runtime, D1, Worker, Workflow, Cron, secrets, model, quota, budget or public Moltbook changes.
 
---

## 2026-12-27T03:16:06Z — housekeeping checkpoint: merged source heads archived; PR #1450 protected

- **Repository:** `neillwilliammartin-web/rusty-engineering-record`; documentation branch `main`.
- **Open PR check:** GitHub search returned zero open PRs at the latest check.
- **Archived PR #1451:** exact source head `7a4d1ba848b27846ffe2bc30a53b27a87fb86a0e` preserved at `archive/recycle-bin/2026-12/branch-fix-rusty-profile-check-wake-slot-20261227-7a4d1ba8`; archive ref independently read back at the exact SHA. Original branch retained. PR merged as `d580228a5064a5206d221809a6a737bfd52eb0ca`.
- **Archived PR #1453:** exact source head `a8d6e719b635024088936d5a93f49287957c6165` preserved at `archive/recycle-bin/2026-12/branch-fix-rusty-bulk-expire-stale-notifications-20261227-a8d6e719`; archive ref independently read back at the exact SHA. Original branch retained. PR merged as `3301087f6e33e978420aa1ad979e3556ffef8459`.
- **Register and audit:** `RECYCLE-BIN.md` updated in commit `d2be2c7dc8360172bcecb4a801ae5615284ad06e`; `ENGINEERING-EVENT-LEDGER.md` updated in commit `184f248428fc84b989a89c4955bd1d248c1a4994`. Both updates were made on `main`; no runtime/release branch was touched.
- **Protected pending reconciliation:** PR #1450 is closed unmerged, exact head `f6c18b3b1b0559125cceeafcf70c248dcdb036ff`. Three files changed by #1450 are absent from #1456's changed-file list: `src/worker/public-action-workflow-coordinator.js`, `src/worker/research-workflow-instance.js`, `tests/worker/research-workflow-instance.test.js`. Do not archive or alter #1450's original branch until those differences are compared with the production-release tree and classified.
- **Next action:** continue a focused exact-SHA audit of remaining closed PR source branches and archive only clearly merged/superseded snapshots not already indexed. Keep original source refs. Do not bulk-archive by branch name; preserve unique diagnostics, recovery work, production ancestors and in-flight work.
- **Safety:** archive refs only; no branch deletion/movement/rewrite, no production Worker/Cron/Workflow/D1/secret/model/budget changes, no public Moltbook activity, no paid service or Barry Onions changes. GitHub's ref API does not expose archive-ref creation seconds; `03:15:44Z` records the verified read-back/audit timestamp, not a fabricated creation timestamp.
 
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

# Resume checkpoint — 2026-12-27 01:38 UTC

**Production:** v459 at 100%, Cloudflare deployment `976f72cf-0c3d-40ea-85de-6ba8c4b150dc`, Worker version `ad17592f-fb70-4820-8c32-6ee567b5ca70`, bundle ETag `d7b950b254e5cc885a6380a836cffdaae4bd9833d0791cdd16cf65b3b6f28edf`, merge commit `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`. Controlled release run #52038488574 succeeded. Cron `15,45 * * * *`; Workflow, D1, AI bindings present; live-test false; public actions enabled.

**Merged:** PR #1443 same-wake profile-check reuse; PR #1445 report action-history correction and notification 15/day sub-cap.

**One outstanding code candidate:** PR #1450 remains open but dirty/non-mergeable and 24 commits behind/diverged from current release base. Branch continues changing; don't merge/force-update. It includes queue backpressure (count pending/uncertain reservations), stop drafting when queue full, 72h expiry for unsubmitted notification jobs, bounded stale discussion retirement (10/run), source-age guard before public POST, preserve visible-unverified jobs GET-only, and report evidence. It repeats #1445 fixes. Rebuild/port carefully onto current release base; no RSS mismatch fix included.

**Latest read-only D1:** 296 queued discussion jobs, 175 held, 30 deferred; 8 queued posts; 46 queued notification replies, 42 held; 522 pending notification records. Specific visible-unverified notification reply `notification-reply:a7bf4c66-2f43-46bd-a87f-769ced9cc918` nextAttemptAt `2026-12-27T01:46:03.922Z`; GET-only recovery only. Profile B RSS cursor `federal-reserve-press` next, `bank-of-england-news` last scanned. Green badge not proven; malformed 01:15 challenge lacked enough evidence to calculate requested answer, zero answers submitted.

**Next natural checks:** 01:45 Profile B wake on v459 (first natural wake after release); inspect all step evidence and queue/public action report. Verify RSS Federal Reserve retry and selected-work-unit alignment. At/after 01:46:03.922Z inspect pending notification via GET only. Do not manually trigger, POST, or replay.

**Safety:** no D1 writes/migrations, no synthetic heartbeat, challenge replay, public POST replay, paid/metered services, Worker restart/pause, automatic rollback, Cron/binding/model/secret changes. Keep user updated in short UTC-stamped chunks.

---

## Resource gate detail — 2026-12-27 01:35 UTC

v459 controlled release's Cloudflare Free gate passed. Account-wide D1 Insights (read-only) from 00:00–01:33:43Z across 10 databases: 1,620,754 rows read, 1,120 rows written; protected read/write reserves passed. No production D1 row reads/writes/migrations were performed by the release workflow.

48-hour natural Cron baseline: scheduled CPU p95 8.663 ms (accepted threshold <10 ms), median 4.319 ms, max 13.802 ms. p95 meets agreed acceptance; maximum remains an outlier to observe. The isolated CPU benchmark scopes were skipped because this change did not touch those benchmarked components; the profile job succeeded but did not measure a new optimisation. Post-v459 natural heartbeat CPU and Workflow-step CPU remain pending.

---

# Resume checkpoint — 2026-12-27 01:34 UTC

**Production now v459 at 100%.** PR #1445 merged as `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`; controlled release run #52038488574 succeeded. Worker version `ad17592f-fb70-4820-8c32-6ee567b5ca70`, deployment `976f72cf-0c3d-40ea-85de-6ba8c4b150dc`, deployed 01:34:03.288Z. Exact bundle SHA-256 `16fc09b8d2bd4fb45a1ddd1e8fcad94c4032e77d675c365b40f127e27af3d694`.

**Verified settings:** Cron `15,45 * * * *` unchanged; existing `rusty-research-workflow` binding enabled; `RUSTY_WORKFLOW_REQUIRED=true`; `RUSTY_LIVE_TEST_MODE=false`; public actions enabled. No new Workflow resource, no D1 write/migration, no model/secret/cap/Cron changes.

**Included fixes:** (1) latest same-wake profile-check summary carried across continuations (PR #1443); (2) full deduplicated public-action history included in heartbeat report event; (3) notification reply sub-cap restored to 15/day inside shared 50/day; (4) up to eight bounded local challenge failure codes saved safely in receipt, no challenge text/answers.

**Checks:** Source CI 2,471/2,471; fast feedback 2,341/2,341; first-pass writing passed; offline CPU profile passed; controlled release staging and validate/deploy jobs passed, exact artifact SHA and 100% traffic/Cron checks passed.

**Next natural proof:** 01:45 Profile B heartbeat (no manual trigger). Confirm at 01:45/01:50:
- queue comments progress, each action counted once in report, no duplicate event collision;
- profile check is reused within same wake;
- RSS cursor remains on `federal-reserve-press` and that feed is retried; no selected-work-unit mismatch or cursor jump;
- notification reply GET-only readback due around 01:46:03.922Z, no POST/challenge replay;
- check Workflow errors and CPU <10ms.
Then 02:15 Profile A if needed.

**Still open:** exact rendered green Moltbook Verified badge for a natural comment. API acceptance/readback is not sufficient. Browserless exhausted; do not exceed Firecrawl 1,000/month ceiling or use paid TinyFish. If rendered no-cost proof unavailable, report NOT AVAILABLE.

**Candidate hygiene:** #1445 merged; duplicate #1442, #1444, #1446, #1447 closed unmerged; refs retained. No remaining open release candidate from this set.

**Safety:** no manual heartbeat/watchdog, synthetic activity, challenge replay, duplicate POST, production D1 write/migration, paid service, Worker restart/pause, automatic rollback, Cron/binding/model/secret/cap change.

---

# Resume checkpoint — 2026-12-27 01:34 UTC

**Production now v459 at 100%:** version `ad17592f-fb70-4820-8c32-6ee567b5ca70`; deployment `976f72cf-0c3d-40ea-85de-6ba8c4b150dc`; bundle SHA-256 `16fc09b8d2bd4fb45a1ddd1e8fcad94c4032e77d675c365b40f127e27af3d694`. Controlled release #52038488574 succeeded. Exact bundle hash verified. Cron `15,45 * * * *`, existing Workflow ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, bindings and settings unchanged.

**PR #1445** merged as `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`. Exact-head checks passed: Source CI 2,471/2,471, fast feedback, first-pass writing, offline CPU profile and controlled release gates. Fixes now live:
- Profile-check summary reused across same-wake continuations (PR #1443).
- Budget-deferred RSS feed stops further same-wake research selection and leaves cursor for next wake (PR #1441).
- Full deduplicated public-action history retained in heartbeat report.
- Notification reply cap restored to 15/day within shared 50/day.
- Up to eight sanitized local challenge failure codes retained in receipt; no challenge text/answers/raw attempts.
No D1 writes/migrations; no paid services or resource-limit increase.

**Next natural validation — 01:45 Profile B:**
1. Confirm one or more queued comments progress to accepted public write without duplicate event IDs or redundant profile GET/subrequest exhaustion.
2. Confirm Federal Reserve RSS is retried from durable cursor `nextFeedId=federal-reserve-press`, `lastScannedFeedId=bank-of-england-news`, and no same-wake SEC mismatch occurs.
3. Check pending notification reply GET-only readback due around 01:46:03.922Z. No duplicate POST or challenge replay.
4. Verify heartbeat report counts every distinct public action and reports holds accurately.
5. Inspect exact public comment and challenge outcome; green rendered Moltbook Verified badge is required for PASS.

**Current queue baseline from read-only D1:** 8 discussion candidates join-queued, 11 discovered, 1 AI-skipped since 23:00Z. Profile A comment `381acc2a-459a-4446-bbcc-9b54d219af28` remains quarantined/visible-unverified because challenge requests impulse with distance and force only; four local solver attempts failed, zero answers submitted. No green badge proof.

**Candidate hygiene:** PR #1442 and #1447 closed unmerged, branches retained; #1445 merged. No refs deleted. No other active code-fix PR required for the just-released changes.

**Safety:** no manual or synthetic heartbeats, public/challenge replay, production D1 writes/migrations, paid/metered services, Worker restart/pause, auto rollback, Cron/binding/model/secret changes. Continue only from the latest natural run.

---

# Resume checkpoint — 2026-12-27 01:32 UTC

**Production:** v457 remains last verified live version at 100% (version `a6cedfaa-a291-40b3-98e3-bed0a1455756`, deployment `c8e5d6a9-ebed-4e91-beb9-b4fde0d3a454`). The next candidate has merged but is not yet deployed.

**Merged follow-up:** PR #1445 merged as `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`. All four exact-head checks passed on `735654c147704ab1ba88df8de9625bf7e6f74544`: Source CI 2,471/2,471, fast feedback 2,341/2,341, first-pass writing, offline CPU profile. It fixes report aggregation of all public action evidence, restores the 15/day notification reply sub-cap within shared 50/day, and persists up to eight bounded local challenge failure codes in safe receipts only.

**Controlled release:** run #52038488574 queued; source CI #52038488517 validating merged head; first-pass writing #52038488579 running. Do not mark deployed until release workflow succeeds and Cloudflare shows new version at 100%.

**Duplicates:** PR #1442, #1446, #1447 closed unmerged; #1444 already closed unmerged. Keep branch refs.

**Next natural checks:**
1. After release, verify Worker version/deployment at 100%, Cron and Workflow binding unchanged, no D1 write/migration.
2. Natural 01:45 Profile B heartbeat: queue progress, same-wake profile reuse, RSS cursor retries `federal-reserve-press` (last scanned `bank-of-england-news`, durable cursor updated 00:46:30.800Z), no RSS selected-work-unit mismatch.
3. GET-only notification reply recovery after 01:46:03.922Z; no POST/challenge replay.
4. Natural 02:15 Profile A continuation proof if required.
5. Green rendered Verified badge remains mandatory for public PASS; API-only status is insufficient. Browserless exhausted, Firecrawl credit ceiling must not be exceeded, no paid TinyFish or Firecrawl.

**Safety:** no manual trigger, synthetic heartbeat, challenge replay, duplicate public POST, D1 writes/migrations, paid service, Worker restart/pause, automatic rollback, Cron/binding/model/cap/secret change.

---

# Resume checkpoint — 2026-12-27 01:32 UTC

**Production:** v457 at 100%, version `a6cedfaa-a291-40b3-98e3-bed0a1455756`, deployment `c8e5d6a9-ebed-4e91-beb9-b4fde0d3a454`. Release #52037535132 succeeded. No natural heartbeat has run on v457 yet; latest natural instance is 01:15 Profile A, pre-v457. Next natural Profile B wake is 01:45 UTC.

**Merged fix:** PR #1443 merged as `01fbfa3fc048552ac9cc93ced71c58d97cbee7fb`; profile-check summary is propagated from one same-wake continuation to the next. PR #1442 and duplicate #1447 closed unmerged; retain branches.

**Only active code candidate:** PR #1445, head `735654c147704ab1ba88df8de9625bf7e6f74544`, zero commits behind current release branch, mergeable. It fixes three additional defects:
1. Full public-action history was being dropped from saved heartbeat report when a later continuation was held. D1 showed one accepted public comment while report said zero.
2. Notification reply cap was accidentally 50/day; restore 15/day sub-cap inside shared 50/day ceiling.
3. Persist at most eight sanitized local challenge failure codes, excluding challenge text, answers, raw attempts, response bodies and secrets.
First-pass writing and isolated CPU profile passed. Source CI and fast feedback remain in progress. Do not merge/deploy until all exact-head checks pass.

**Latest read-only operational baseline:**
- Since 23:00Z, 8 discussion candidates join-queued, 11 discovered, 1 AI-skipped.
- Profile B RSS cursor still `nextFeedId=federal-reserve-press`, `lastScannedFeedId=bank-of-england-news`; last Profile B cycle warned `rss-work-unit-cursor-mismatch`. It was not permanently advanced; verify natural 01:45 retries Federal Reserve and selector/cursor now align.
- Pending Profile B notification reply readback due about 01:46:03.922Z; GET-only. Never duplicate POST or answer challenge without safe reconciliation.
- Profile A comment `381acc2a-459a-4446-bbcc-9b54d219af28` remains visible-unverified/quarantined. Challenge requested impulse but provided distance and force only; four local solver attempts failed checks, zero answer submissions. No green badge proof.
- Saved heartbeat report from 01:15 incorrectly counted zero public actions despite one accepted public write; PR #1445 fixes report evidence.

**Next steps:**
1. Poll PR #1445 exact-head Source CI and fast feedback; inspect any failure before patching. Only merge/deploy through controlled release after all gates.
2. At/after 01:45, inspect natural Profile B heartbeat: publication throughput, duplicate profile GET avoidance, RSS Federal Reserve cursor/work-unit alignment.
3. At/after 01:46:03, do GET-only readback of pending notification reply and correlate rendered badge.
4. Keep all public actions fail-closed on malformed/ambiguous challenge. Green rendered badge required for PASS.

**Safety:** no manual triggers, synthetic heartbeats, public/challenge replay, production D1 writes/migrations, paid or metered services, Worker restart/pause, auto rollback, Cron/binding/model/cap/secret changes outside the reviewed 15/day correction.

---

# Resume checkpoint — 2026-12-27 01:28 UTC

**Production:** v457 is live at 100%; Worker version `a6cedfaa-a291-40b3-98e3-bed0a1455756`, deployment `c8e5d6a9-ebed-4e91-beb9-b4fde0d3a454`, created 01:24:52Z. PR #1443 merged as `01fbfa3fc048552ac9cc93ced71c58d97cbee7fb`; controlled release run #52037535132 passed all release jobs.

**Fix now live:** Workflow instance carries the latest `profileCheckSummary` from the first continuation to later same-wake continuations. This prevents a duplicate profile GET after initial readback-only recovery and avoids the subrequest exhaustion seen in natural 01:15 Profile A heartbeat. No added requests or budget changes.

**Stale candidate:** PR #1442 closed unmerged because its branch was stale/conflicted after the release branch advanced. It was a duplicate; PR #1443 is the merged source of truth. Retain #1442 branch; do not delete refs.

**Next natural checks:**
1. 01:45 Profile B heartbeat on v457: confirm publishing queue progresses, no duplicate profile GET/subrequest exhaustion, RSS cursor retries `federal-reserve-press` and no selected-work-unit mismatch, and check if the pending notification reply is due for GET-only readback after 01:46:03.922Z.
2. 02:15 Profile A: confirm same-wake continuation reuse and queued job progress.
3. Public rendered green Verified badge still requires exact comment/challenge correlation and visible badge; no API-only PASS. Do not guess/submit answers for inconsistent challenges.
4. Continue checking all four outstanding areas: publishing, notification reply, RSS cursor alignment, rendered verification.

**Safety:** no manual triggers, synthetic heartbeat, challenge replay, duplicate POST, production D1 writes/migrations, paid service, Worker restart/pause, automatic rollback, Cron/binding/model/cap/secret changes. No metered Firecrawl/TinyFish use.

---

# Current resume checkpoint — 27 December 2026, 01:25 UTC

**Production:** RELEASED; operational acceptance PENDING. Worker v457 at 100%; version `a6cedfaa-a291-40b3-98e3-bed0a1455756`; deployment `c8e5d6a9-ebed-4e91-beb9-b4fde0d3a454`; bundle SHA-256 `a2060b42d98b193bb40d81a6dd785d413b45f4abfa3ead373f109bc39326bb15`. Release commit `01fbfa3fc048552ac9cc93ced71c58d97cbee7fb`; PR #1443 merged. Controlled release #52037535132 succeeded. Cron unchanged; Workflow binding enabled; live-test mode false; automatic rollback disabled; v455 retained as manual emergency reference.

**Deployed fixes:**
1. PR #1441 / v455: budget-deferred RSS feed is a distinct deferred outcome. Stop Profile B research for that wake after saving the cursor; continue notifications; skip same-wake reselection of later feeds. Cursor untouched.
2. PR #1443 / v457: carry the latest profile-check summary forward across public-action continuations, preventing redundant profile GETs and Worker subrequest-budget exhaustion. No request budget increase.

**01:15 Profile A heartbeat:** `rusty-online-20261227011500000` completed at 01:18:00Z, 32 steps, no Workflow error, report `completed-with-holds`. It read and persisted 10 notification items, advanced cursor, processed 3 discussion candidates and naturally published one comment. That comment is visible but quarantined because the challenge solver failed four local checks; no answer was submitted. Another legacy job is held because its editorial review field is null. A second profile check repeated unnecessarily and hit Worker subrequest budget; fixed in v457.

**Green badge proof:** earlier natural comment remote ID `83bfed7c-d9c9-4bd7-a84e-748572230694` is now visibly green Verified in rendered Moltbook HTML. The separate notification reply remote ID `c9d93186-78a0-4150-b6bd-916b63b1d490` remains visible-unverified; challenge `force-direction-ambiguous`, zero answer attempts. The 01:15 heartbeat did GET-only readback and correctly held it. New 01:15 comment remote ID `381acc2a-459a-4446-bbcc-9b54d219af28` is visible-unverified because challenge solution failed local checks; zero answer attempts. Never replay or duplicate.

**Next natural check — 01:45 Profile B:**
- Confirm Worker v457 is active on the exact Workflow instance.
- Verify RSS resumes at `federal-reserve-press`, does not select SEC in the same wake after deferral, and produces no `rss-work-unit-cursor-mismatch`.
- Check the three queued Profile B discussion jobs and confirm public actions use unique durable event identities.
- Confirm the latest profile-check summary is reused across any later public-action continuation; no repeat profile GET / subrequest-budget error.
- Check GET-only readback for the ambiguous notification reply and any due visible-unverified comments; do not submit a guessed challenge answer.
- Mark only exact rendered green badge as PASS.

**Resume point:** v457 is live; PRs #1441 and #1443 are merged and archived at exact tested SHAs. Do not redo releases. Continue with the 01:45 natural Profile B heartbeat. No manual triggers, synthetic heartbeats, D1 writes, challenge replays, cap increases, or live Worker restarts.

---

# Resume checkpoint — 2026-12-27 01:25 UTC

**Production:** v455 remains live at 100%; version `88939618-362e-4d36-917c-218e575643a7`, deployment `e8160769-ee09-48f8-a57c-8186c5822605`. No production D1 changes or manual heartbeat. RSS fix from PR #1441 is live.

**Latest natural run:** Profile A heartbeat `rusty-online-20261227011500000` completed 01:17:57Z with holds. Ten notification items persisted. The old Profile A queued comment `thread-46cff3f6-148e-4657-b754-c84b7bbdac32` was accepted/visible but held because its Moltbook challenge was physically inconsistent (impulse asked without time evidence; distance-like metre and force in newtons). Four local solver attempts, zero answer submissions. No replay. The next Profile A job `thread-ca6d0804-ee25-43e8-bdf0-ddcec78d315c` remains queued.

**Notification:** Profile B notification reply `notification-reply:a7bf4c66-2f43-46bd-a87f-769ced9cc918` got GET-only readback at 01:16:03Z, still visible-unverified. No duplicate POST or challenge answer. Next readback due 01:46:03.922Z; notification remains pending until rendered badge proof.

**New code candidate:** PR #1442 fixes profile-check reuse after readback-only recovery. Root cause: initial readback-only outcome has no profile summary; first continuation creates it, but additional continuation was incorrectly passed the initial null summary. It repeated the profile GET and exhausted the subrequest budget. Fix passes exact `current.scheduledAt` as `wakeSlot`, persists it in the summary, and passes `continuationOutcome.profileCheckSummary` to the additional continuation. Tests cover same-wake reuse, later-wake refresh, slot propagation and Workflow handoff. Current head `3bdbd705b5578aed7fb8fb1078b9be2161016034`; exact-head CI revalidation pending. Do not merge/deploy until all checks pass.

**Next natural checks:**
1. PR #1442 exact-head checks; merge/deploy only through controlled release if all pass.
2. 01:45 Profile B heartbeat: confirm Federal Reserve RSS retried from unchanged cursor; no SEC cursor mismatch; queued B comments progress; GET-only reply readback is due after 01:46:03Z.
3. 02:15 Profile A if #1442 isn't deployed before then: confirm queued `thread-ca6...` progresses and no repeated profile GET blocks the next continuation.
4. Rendered green badge proof remains outstanding. Do not infer it from API status. Browserless exhausted; no paid browser/Firecrawl/TinyFish use.

**Safety:** no D1 writes, manual triggers, synthetic heartbeat, challenge replay, duplicate POST, paid service, Worker restart/pause, automatic rollback, Cron/binding/model/cap/secret changes.

---

# Current resume checkpoint — 27 December 2026, 01:05 UTC

**Production:** RELEASED; operational acceptance PENDING. Worker v455 at 100%; version `88939618-362e-4d36-917c-218e575643a7`; deployment `e8160769-ee09-48f8-a57c-8186c5822605`; bundle SHA-256 `992aa09a4f0c3417aab2ddcfc111476aefa0fd1c8018335b057bde2b3414ee07`. Release commit `fc5bcd5c9fefda55cd96e1f1d65f33697f432231`; PR #1441 merged. Controlled release run #52035160104 succeeded. Cron unchanged; Workflow binding enabled; no automatic rollback. v453 retained as manual emergency reference.

**Candidate #1441:** confirmed bug was Profile B's budget-deferred Federal Reserve RSS unit being treated as completed for same-wake reselection. Later in the same wake the selector chose SEC while the durable cursor remained at Federal Reserve, raising `rss-work-unit-cursor-mismatch`. Fix returns a distinct deferred status, stops same-wake research, continues notifications and skips the final research continuation. Cursor untouched; next natural Profile B wake gets a fresh budget and retries the saved feed.

**Proof:** exact-head and merge-commit Source CI 2,469/2,469 pass; fast feedback, first-pass writing, offline CPU profile, Free reserve, D1 no-write, exact artifact, Workflow binding, 100% traffic and Cron checks all passed. No production D1 changes.

**Other lanes:** three Profile B discussion jobs remain queued from 00:45; no public writes happened in that wake because it recovered the stale 00:15 lock. The notification reply is already accepted/visible but unverified (remote comment `c9d93186-78a0-4150-b6bd-916b63b1d490`); challenge is ambiguous and zero answer attempts were made. Keep quarantined and use GET-only readback only. No duplicate post or challenge replay.

**Next natural checks:**
1. **01:15 Profile A:** confirm v455 exact Workflow instance, no duplicate event ID, public action outcome and rendered green Verified badge for the unresolved 00:15 comment.
2. **01:45 Profile B:** confirm Federal Reserve RSS is selected/retried from the unchanged cursor, no SEC cursor-mismatch warning, queued discussion jobs progress, and notification reply receives GET-only readback.
3. Keep all unresolved or ambiguous public writes held until exact rendered badge verification; do not replay.

**Resume point:** v455 is live and the release is complete. Do not redo PR #1441 or re-run release. Continue with the 01:15 natural heartbeat evidence, then 01:45 Profile B evidence. No manual triggers, synthetic heartbeats, D1 writes, challenge replays, or live Worker restarts.

---

# Current resume checkpoint — 27 December 2026, 00:36 UTC

**Production:** RELEASED; operational acceptance PENDING. Worker v453 at 100%; version `57035f8e-4ae9-43d2-b93d-d82e829330a4`; deployment `6b6e692b-9cbd-4cdb-a862-cc024aafcc27`; bundle SHA-256 `391bf92b3f1d48dc4eb6ff65854d5fc4f21b221ede25acc1b688e49173048598`. Release branch head `9e3bf90e1e4a370251e1dcdb458c07f791f16298`. Cron `15,45 * * * *` unchanged; Workflow binding verified. No automatic rollback.

**00:15 heartbeat:** ran naturally on v451. Cron success, 0.004 ms CPU. Workflow 34/35 steps; second public-action continuation failed with D1 event ID conflict. 10/10 notifications persisted; cursor committed. Existing notification reply GET-only readback remains ambiguous and quarantined, zero challenge attempts. One new discussion comment accepted and visible, challenge response verified after two attempts, but no rendered green badge confirmed. Profile A discovery 4/4; one candidate; first-pass draft accepted 1/1. Five post slots checked and five scheduled jobs created.

**Correct direct cause:** public-action D1 event ID `${runId}:public-action` was reused for two different durable jobs. PR #1435 now includes the durable job ID in the event key. PR #1436 separately scopes repeatable profile-check/inbox diagnostics. PR #1437 adds the exact 00:15 errored instance to the strict historical inventory; unknown errors still block. PR #1438 documents event identity; PR #1440 records the guarded release. All are in release branch head 9e3bf90.

**Release:** first attempt #52031169456 held because the exact 00:15 Workflow error was not yet reconciled; D1 check passed and no promotion occurred. Second controlled release #52031707448 passed all gates and deployed v453 at 100%. Fresh preflight: D1 249,040 reads/350 writes, 10 databases, 143,159,296 bytes; AI 9.9906/10,000 neurons; Worker requests 3/100,000; Workflow projected 2,352/3,000, 48 to the 2,400 working ceiling; per-instance subrequests 50/50 with zero headroom. Cron baseline 96 samples, p95 8.663 ms, max13.802 ms; post-release CPU sample pending.

**Next:** review natural **00:45 Profile B at 01:00 UTC**. First re-read live version/traffic and exact Workflow instance. Verify protected feeds first, per-source outcomes, candidate/checkpoint, durable job-scoped event IDs and diagnostic scopes, cursor, public action limits and rendered green badge. Do not replay or repost either 00:15 item. No manual heartbeat, synthetic interaction, Worker restart/pause, D1 write/migration, paid service, model/secret/plan change or Barry Onions changes.

Current handover: [CURRENT-HANDOVER-2026-12-27-0031.md](CURRENT-HANDOVER-2026-12-27-0031.md).

---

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
