# Engineering event ledger — Rusty Moltbook Agent

**Timestamp policy adopted:** `2026-12-23T20:38:59Z` (owner request).
**Canonical clock:** UTC, ISO 8601 to seconds. Entries are append-only. Corrections are new entries referencing earlier ones.

## Event schema

For each build, decision, update, patch, test, merge, deployment, verification and handover, record:
- `event_at`: when the event occurred; `recorded_at` if different.
- `type`, plain-English summary, outcome and evidence.
- Repository/service, branch, PR, file and exact base/head/merge SHA as applicable.
- Build/test/workflow run ID, tested SHA, start/end timestamps, conclusion and URL.
- Deployment ID, Worker version, traffic percentage and independent read-back timestamp.
- If a source does not expose seconds, mark precision unavailable; never invent timestamps.
- If a call times out or streaming is interrupted, record `outcome=unknown` until remote state is checked. Do not blindly retry.

## 2026-12-23 event entries

### 2026-12-23T20:36:21Z — runtime fix PR opened
- PR #1095, candidate branch `candidate/two-claw-scalar-total-ellipsis-20261223`.
- Base SHA: `861273acaff8c59c12b824f63108f68b6412a259`.
- Candidate SHA: `e8e7fa15ada18a5103b2604073b9552711aaca3e`.
- Change: narrow “and the other exerts” scalar total-force grammar and positive/negative offline regression tests.

### 2026-12-23T20:37:44Z — runtime fix merged
- PR #1095 merged to `rusty-production-release-20261211`.
- Merge commit: `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`.
- Exact candidate checks succeeded: Source CI run 51432438561; offline verification run 51432438576; first-pass writing run 51432438686; fast PR feedback run 51432438712; offline CPU profile run 51432438648.

### 2026-12-23T20:37:46Z — controlled production release started
- Workflow run 51432694082; exact release SHA `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`.
- Workflow URL: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51432694082
- At observation `2026-12-23T20:39:11Z`, workflow status was `in_progress`. Deployment not yet confirmed. Add completion and independent Worker read-back as a new entry; do not edit this entry.

### 2026-12-23T20:38:59Z — owner decision: second-precision timestamping
- Timestamp all builds, decisions, updates, patches, tests, merges, deployments and handovers to exact seconds where available.
- UTC ISO 8601; record event and record time, exact SHA/run ID, start/end, outcome and evidence. Never invent precision. Append corrections. Ambiguous operations require remote read-back before retry.

### 2026-12-23T20:39:40Z — timestamped handover/resume update
- Added mandatory timestamp protocol and exact release checkpoint to `AGENTS.md`, `DECISION-LOG.md`, `OPERATOR-HANDBOOK.md`, `WORK-RESUME-STATE.md`, and `CURRENT-HANDOVER-2026-12-23-2039.md` on branch `docs/second-precision-event-ledger-20261223`.
- Exact Git commit SHAs for each documentation write are available in GitHub commit history; record them here after read-back.

### 2026-12-23T20:40:00Z — documentation commit references
- `AGENTS.md`: commit `abe5946a9b7629c46bd2414586e8ede5ddd81715`.
- `DECISION-LOG.md`: commit `0ea8a31d0c97ba1294e54d37e4408103c8178107`.
- `OPERATOR-HANDBOOK.md`: commit `17615c7dc2dc013c3e631a73ad7c87a06c472528`.
- `WORK-RESUME-STATE.md`: commit `1df0c0931e6126eb5be70064db34e3db554f7d8a`.
- `CURRENT-HANDOVER-2026-12-23-2039.md`: commit `bbec6e3925747f2b2a2320e17f9371697377b6be`.
- `ENGINEERING-EVENT-LEDGER.md` initial commit `b2e1df173b86891577a29cebf71e827443df82d7`; this append-only reference update is a separate subsequent commit.

### 2026-12-23T20:41:31Z — continuity documentation merged
- PR #1096 merged to `main`; merge commit `b662e9e6b8008b1472c880d0687416dc8e0766b6`.
- Exact PR head SHA: `2395d8d88d9820e9736fe43d58d6be5b04c42a7e`.
- Files now authoritative on main: `AGENTS.md`, `DECISION-LOG.md`, `OPERATOR-HANDBOOK.md`, `WORK-RESUME-STATE.md`, `CURRENT-HANDOVER-2026-12-23-2039.md`, `ENGINEERING-EVENT-LEDGER.md`.
- Notion Control Board and Heartbeat Timetable appended with timestamp rules at `2026-12-23T20:39:04.470Z` and `2026-12-23T20:39:07.300Z` respectively.

### 2026-12-23T20:41:04Z — release state rechecked
- GitHub run 51432694082 remains `in_progress`; active step is `Wait for a safe gap before activating the legacy-safe staging Worker`.
- Release branch remains exact SHA `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`.
- Cloudflare read-only Worker settings show uploaded staging version annotation for that SHA, tagged `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb-stage`; production deployment list still shows existing v350 version `010cd77c-3d33-4619-8328-3c1d4c5d86e2` at 100% traffic, deployment `5a9a6c98-531f-456d-b713-e64fe9791436`. Staging is not proof of production deployment.
- Next action: wait for this same workflow, then verify the deployment list, version, bundle and traffic independently. No competing runtime release.

### 2026-12-23T20:42:06Z — release wait recheck
- Workflow run 51432694082 remains `in_progress`; only active step is `Wait for a safe gap before activating the legacy-safe staging Worker`.
- Release branch head remains `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`.
- Attempt to fetch active job log for job 158929854060 returned GitHub 404 `BlobNotFound` at `2026-12-23T20:42:06.8343147Z`; active log artifact is not currently available. This is not evidence of a Worker fault or deployment failure. No blind retry and no production mutation.
- Existing production deployment read-back still identifies v350 / `010cd77c-3d33-4619-8328-3c1d4c5d86e2` at 100%; candidate stage upload is not live production.


### 2026-12-23T20:55:24Z — controlled release completed and independently read back
- GitHub Actions run `51432694082`, started `2026-12-23T20:37:46Z`, completed `2026-12-23T20:55:32Z`, conclusion `success`; exact SHA `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`. All 33 controlled release steps succeeded; offline CPU-profile job succeeded.
- Cloudflare production deployment: `d5e81d37-8e7b-4c11-bb17-74179a34344e`, created `2026-12-23T20:55:24.411868Z`; version **352**, ID `36067d76-fe89-42a6-880c-f92067dddf66`, **100% traffic**. Annotation identifies exact release SHA.
- Cloudflare version detail confirms `RustyResearchWorkflow` named handlers, Workflow binding `RUSTY_RESEARCH_WORKFLOW`, `RUSTY_WORKFLOW_REQUIRED=true`, existing D1 ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`, and AI binding. Secret values were not read.
- Cloudflare Cron read-back: `15,45 * * * *`, unchanged. Legacy-safe staging deployment `8086dc29-4a7f-4414-a321-9f4223ffb381` (v351) preceded final production promotion.
- Independent Cloudflare read-back observation: `2026-12-23T20:56:34Z`. Record written: `2026-12-23T20:56:57Z`.
- Outcome: **deployment confirmed; operational acceptance pending**. Next genuine heartbeat is 21:15 UTC; assess at 21:30 UTC. No manual heartbeat, challenge replay, synthetic activity, or duplicate public action.


### 2026-12-23T20:59:30Z — docs PR #1097 merged
- PR #1097 `docs: reconcile operator records to Worker v352` merged to `main` at `2026-12-23T20:59:30Z`.
- Merge commit: `9792640258e644ef232eb9f926d9df299811fb92`; PR head: `85f58d1226b0e8d195ab552c738494c6541cc501`; base: `049193c512b2115d53826b35626a48ea0dc68590`.
- Seven Markdown files changed; documentation only. No runtime source, workflows, D1, secrets, bindings, Cron or production resources changed.
- Post-merge read-back: `main` at `9792640258e644ef232eb9f926d9df299811fb92`; open PR list empty. Runtime branch remains at deployed SHA `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`.
- Record time: `2026-12-23T20:59:39Z`.


### 2026-12-23T20:59:30Z — operator-documentation PR #1097 merged
- PR #1097 (`docs: reconcile operator records to Worker v352`) merged to `main` at `2026-12-23T20:59:30Z`.
- Exact PR head `85f58d1226b0e8d195ab552c738494c6541cc501`; merge commit `9792640258e644ef232eb9f926d9df299811fb92`.
- Seven Markdown files updated: `BRANCH-AND-PR-STATUS.md`, `CURRENT-HANDOVER-2026-12-23-1925.md`, `CURRENT-STATUS.md`, `OPERATOR-HANDBOOK.md`, `README.md`, `RELEASE-RUNBOOK.md`, `RUSTY-COMPLETION-REGISTER.md`.
- Documentation-only: no runtime source, workflow, D1, secret, binding, Cron or production resource change. No open PR remains; no runtime/code candidate is active.
- Record written at `2026-12-23T20:59:44Z`. Operational validation of v352 remains pending until the natural 21:15 heartbeat is assessed at 21:30 UTC.


### 2026-12-23T21:02:41Z — PR #1098 merged; v353 release candidate checks running
- PR #1098 merged to `rusty-production-release-20261211` at `21:02:41Z`; merge SHA `8a843fed5f341a8e15a676c527802da776b2ef82`; PR head `75ded8055c6de9bc4aa7a85f6cc1186998673d10`.
- Exact PR-head gates passed: #51437177813 Source CI, #51437177943 offline verification regression, #51437178106 first-pass writing, #51437177808 fast feedback, #51437177930 offline CPU profile.
- Change is diagnostic-only: captures bounded required decimal precision from explicit platform feedback and the submitted precision/match status; numeric strings remain redacted, answer value is not persisted, no formatter/solver/retry behaviour changed.
- Merge was confirmed by read-back after a 405 “Merge already in progress” response; no blind retry.
- Exact merged-SHA runs started 21:02:44Z: Source CI #51437413609, first-pass #51437413467, controlled release #51437413495. At 21:03:04Z, first-pass SUCCESS, Source CI IN_PROGRESS, release IN_PROGRESS at offline CPU profile. No deployment yet confirmed.
- Record time 21:03:04Z.


### 2026-12-23T21:02:41Z — PR #1098 merged; exact-SHA gates passed
- PR #1098 merged to `rusty-production-release-20261211` at `21:02:41Z`; exact PR head `75ded8055c6de9bc4aa7a85f6cc1186998673d10`; merge commit `8a843fed5f341a8e15a676c527802da776b2ef82`.
- Exact-head gate runs, all SUCCESS: Source CI/full offline suite 51437177813; fast PR feedback 51437177808; offline CPU profile 51437177930; offline verification regression 51437177943; first-pass writing 51437178106.
- Diagnostic-only patch records a bounded explicit platform-required decimal count, submitted decimal count and nullable match flag. Numeric feedback remains redacted; submitted answer itself is not stored. Answer formatter, solver decisions, retry behaviour and one-use challenge handling are unchanged.
- Duplicate PRs #1099 and #1100 were closed unmerged. No competing candidate remains.
- Controlled production release run 51437413495 started `2026-12-23T21:02:44Z` on exact merge SHA `8a843fed5f341a8e15a676c527802da776b2ef82`; still in progress at record time. Deployment is not claimed until Cloudflare independently confirms it.
- Record written at `2026-12-23T21:03:04Z`.


### 2026-12-23T21:04:27Z — PR #1098 controlled production release confirmed
- PR #1098 exact release SHA `8a843fed5f341a8e15a676c527802da776b2ef82`, merged `21:02:41Z`; PR head `75ded8055c6de9bc4aa7a85f6cc1186998673d10`.
- Exact PR-head gates passed: Source CI #51437177813, verification regression #51437177943, first-pass writing #51437178106, fast feedback #51437177808, offline CPU profile #51437177930.
- Merged-SHA Source CI #51437413609 SUCCESS `21:03:42Z`; first-pass writing #51437413467 SUCCESS; controlled release #51437413495 SUCCESS `21:04:27Z`, all 33 deployment steps passed.
- Cloudflare deployment `476ae41e-0762-428f-92d4-7845417cb386`, created `21:04:20.538447Z`; Worker v354 / version `f7bcd878-80a0-4eb2-b9bc-10b151d094fa`, 100% traffic. Exact SHA named in deployment annotation.
- Staging v353 deployment `f95759e3-a871-416e-a727-8a2edf5c8182` preceded v354. Workflow binding and named handlers confirmed; existing D1 and AI bindings remain; no secret values read.
- Cron unchanged `15,45 * * * *`; no migration or production D1 mutation.
- Duplicate PR #1100 closed unmerged as superseded; no open PR remains. No production change from duplicate branch.
- Deployment confirmed; operational acceptance pending first genuine v354 heartbeat at 21:15 UTC, review 21:30 UTC.
- Record written `2026-12-23T21:04:27Z`.


### 2026-12-23T21:06:33Z — v354 documentation handover PR #1102 opened
- PR #1102 (`docs: update operator handover to Worker v354`) opened at `2026-12-23T21:06:33Z` as a documentation-only reconciliation.
- PR #1101 was closed unmerged at `2026-12-23T21:06:50Z`; PR #1102 supersedes it. PR #1099 and #1100 remain closed unmerged duplicates.
- No runtime/code candidate is open. PR #1098 remains the deployed Worker v354 change.
- Record written at `2026-12-23T21:08:03Z`.


### 2026-12-23T21:07:32Z — PR #1103 merged; documentation reconciled to v354
- PR #1103 merged to `main` at `21:07:32Z`; merge commit `b1df58ab9ba501767ce257f34e2a54ef530f6e1a`; PR head `8160e76c91623187ed23d4389b4e2551f0cb5402`; base `52d1b4b0633f45ab71fd9000d2d53c86fa6a1074`.
- Five Markdown files reconciled; docs only. No runtime source, workflow, D1, secrets, bindings, Cron or production resource changed.
- PR #1101 closed unmerged due base-branch conflicts; PR #1102 closed unmerged as superseded by #1103. Open PR list read back empty at `21:07:58Z`.
- Record time `21:08:03Z`.


### 2026-12-23T21:07:32Z — PR #1103 merged; documentation reconciled to v354
- PR #1103 merged to `main` at `21:07:32Z`; merge commit `b1df58ab9ba501767ce257f34e2a54ef530f6e1a`; PR head `8160e76c91623187ed23d4389b4e2551f0cb5402`; base `52d1b4b0633f45ab71fd9000d2d53c86fa6a1074`.
- Five Markdown files reconciled; docs only. No runtime source, workflow, D1, secrets, bindings, Cron or production resource changed.
- PR #1101 closed unmerged due base-branch conflicts; PR #1102 closed unmerged as superseded by #1103. Open PR list read back empty at `21:07:58Z`.
- Record time `21:08:03Z`.

### 2026-12-23T21:10:20Z — documentation correction PR #1106 merged
- PR [#1106](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1106), `docs: correct v354 controlled release step count`, merged to `main` at `2026-12-23T21:10:20Z`.
- Exact PR head `27ddb23213cfc9fcb714f9d9f2ecf2aad26f5050`; merge commit `9ff92bafba1eb1f86eb571327452b1621d5717c6`.
- Files corrected: `README.md`, `CURRENT-HANDOVER-2026-12-23-1925.md`, `RUSTY-COMPLETION-REGISTER.md`.
- Verified from release run #51437413495: `validate-and-deploy` steps 1–33 all SUCCESS; step 34 failure-recording branch SKIPPED; post-job cleanup steps 67–69 all SUCCESS. Offline CPU-profile job SUCCESS. The previous “36 controlled deployment steps passed” wording was inaccurate and is superseded.
- Documentation-only. No runtime source, Worker, D1, secret, binding, Cron, model, quota or public-action setting changed.
- Main branch after merge: `9ff92bafba1eb1f86eb571327452b1621d5717c6`; open PR list empty at the recorded checkpoint.
- `event_at`: `2026-12-23T21:10:20Z`; `recorded_at`: `2026-12-23T21:10:40Z`.



### 2026-12-23T21:11:17Z — v354 release-count docs corrected and merged
- PR #1109 merged at `21:11:17Z`; merge commit `5aaae99c48490f2d5053ab79e2af271a64811237`; exact PR head `accd0eefd4c65d4cb13edd9c99185a6b7e8f94de`.
- OPERATOR-HANDBOOK and RELEASE-RUNBOOK now correctly state 33 `validate-and-deploy` steps (1–33) SUCCESS, failure-recording step 34 SKIPPED, post-job cleanup steps 67–69 SUCCESS. Offline CPU profile SUCCESS.
- PR #1108 merged at `21:11:34Z`; merge commit `4e2cda1a23687ee499f2742c106df089458bd145`; it records the #1106 count correction and refreshes WORK-RESUME-STATE.
- No runtime source or production configuration changed in either docs merge. Open PR list read back empty at `21:11:46Z`.
- Record time `21:11:46Z`.


### 2026-12-23T21:11:17Z–21:11:34Z — v354 release-count documentation corrected
- PR #1106 merged at 21:10:20Z, merge `9ff92bafba1eb1f86eb571327452b1621d5717c6`; corrected README, CURRENT-HANDOVER and RUSTY-COMPLETION-REGISTER.
- PR #1109 merged at 21:11:17Z, merge `5aaae99c48490f2d5053ab79e2af271a64811237`; corrected OPERATOR-HANDBOOK and RELEASE-RUNBOOK.
- Verified release run #51437413495: `validate-and-deploy` steps 1–33 SUCCESS; step 34 SKIPPED; post-job cleanup steps 67–69 SUCCESS; offline CPU profile SUCCESS.
- PR #1108 merged at 21:11:34Z, merge `4e2cda1a23687ee499f2742c106df089458bd145`; recorded #1106 and refreshed resume checkpoint.
- Documentation only; no runtime or production configuration changed. Open PR list empty at 21:11:46Z.
- Record time 21:11:46Z.


### 2026-12-23T21:15:48Z — natural Profile A heartbeat and counter defect evidence
- Heartbeat `rusty-online-20261223211500000`, Profile A, Worker v354 version `f7bcd878-80a0-4eb2-b9bc-10b151d094fa`; scheduled event `21:15:48.469Z`; report saved `21:16:46.655Z`; completed-with-holds, 24 Workflow steps, Workflow status incomplete.
- Cloudflare Workflow event `21:17:00.024Z`: outcome ok, 360ms CPU, 70,990ms wall.
- Scheduled post accepted `21:16:50.276Z`; actual model Gemma 4 26B, editorial review gold. Verification required; solver quarantined `force-direction-ambiguous`, zero answer attempts, no answer submitted.
- Post `44c52dc2-ad01-4182-8a76-dc5c17572e2a` visible-unverified by individual-post API; exact rendered page had no green Verified badge; profile Posts list omitted it. Deferred for readback-only recovery, no duplicate/replay.
- Persisted heartbeat state omitted the 21:15 daily post count and retained stale last-write/attempt timestamps despite one durable public write. PR #1112 fixes this; no retroactive D1 edit. Job reason said `public-comment-visible-verification-pending` for a post-kind job; inspect wording after current release.

### 2026-12-23T21:32:31Z — PR #1110 deployed as Worker v356
- Source SHA `f94cd92063b495abcfba29bb17c62fd1de51810f`; controlled release #51442661046 SUCCESS at 21:32:38Z.
- `validate-and-deploy`: 36 SUCCESS, one failure-recording step SKIPPED; offline CPU profile SUCCESS.
- Cloudflare deployment `49ece730-cb84-46d8-bfd8-6c9e1960dc37`, created `21:32:31.431167Z`, version `0a27e087-3b9d-4a73-8fce-e65a098245a2` (v356) at 100%; Cron `15,45 * * * *` unchanged.

### 2026-12-23T21:38:18Z–21:44:47Z — PR #1112 merged; controlled release waiting safely
- PR #1112 merged as `da5f0888265e606e213a19c8568d8d0cbc653cfb` at `21:38:18Z`. PR-head Source CI #51443899749, offline CPU #51443899735, fast feedback #51443899769, first-pass #51443899715 all SUCCESS. Merged-SHA Source CI #51444143559 and first-pass #51444143570 SUCCESS.
- Controlled release #51444143561 started `21:38:22Z`, still IN PROGRESS at `2026-12-23T21:44:47Z`: 21 deployment steps SUCCESS; step 22 safe-gap wait. Offline CPU profile job SUCCESS.
- Cloudflare v357 staging version `c9867ede-6834-43d6-a0f9-f3a202431872` uploaded `21:40:00.017184Z`; version upload only, NOT deployment. Latest deployment remains v356 `49ece730-cb84-46d8-bfd8-6c9e1960dc37` at 100%.
- Safe gap >=600 seconds after prior Cron and >=600 seconds before next. After 21:45, first possible staging window 21:55. Second Workflow-enabled promotion has its own safe-gap check.
- Open PR list empty at `2026-12-23T21:44:47Z`; no competing candidate. No D1 write/migration, Cron change, manual heartbeat, challenge replay or public test action.
- `recorded_at`: `2026-12-23T21:44:47Z`.


### 2026-12-23T21:45:48Z — natural Profile B heartbeat held by internal discovery budget
- Heartbeat `rusty-online-20261223214500000`, Worker v356, Workflow version `55bae53e-bcea-48b6-859a-790b6ac79181`; instance created `21:45:48.548Z`, completed `21:46:07.969Z`. Workflow outcome event `21:46:07.913Z`: `ok`, 75ms CPU, 19,253ms wall.
- Heartbeat status `completed-with-holds` / FAIL, Workflow status `deferred-protected-research`, 9 steps, 7 protected-research steps, `researchPhaseCheckpointed=false`.
- `research-discovery` 7/7 used; `research-optional` 0/1; `research-thread-reads` 0/3. Completed source IDs: posts:new, posts:hot, posts:rising, search:broad, search:agent-improvement, submolt:memory. The memory source advanced budget usage 5→7. The final `submolt:builds` unit was held before sending because discovery budget remaining was zero.
- This stopped the protected slice before the 11-unit checkpoint, so notifications, post queue, replies, thread reads, public-action selection and readback were deferred. Zero public writes, zero notification pages, zero thread reads. Internal budget hold, not Cloudflare quota failure.
- 19:45 and 20:45 Profile B instances had completed the 11-unit protected slice and checkpointed research; their notification lanes were then held for pending backlog. 21:45 is a distinct early stop caused by one extra subrequest consumed by an earlier source. The exact retry/transport cause is not persisted.
- The one-request optional lane was unused. Proposed follow-up after PR #1112 release: conditionally let the final protected submolt read use that existing optional lane when discovery is exhausted; preserve all lane limits and global 50 external subrequest ceiling. If optional capacity is not available, retain the current hold. Add offline tests and per-source request-lane evidence.
- `event_at`: `21:45:48.548Z`; `recorded_at`: `2026-12-23T21:53:34Z`.

### 2026-12-23T21:55:19Z — PR #1112 released as Worker v358
- Exact source SHA `da5f0888265e606e213a19c8568d8d0cbc653cfb`; PR #1112 merged 21:38:19Z. Controlled release #51444143561 started 21:38:22Z, completed SUCCESS 21:55:19Z. Offline CPU profile SUCCESS; deploy steps 22–33 SUCCESS; failure recorder step 34 SKIPPED.
- Legacy-safe v357 staging deployment `265951cd-b360-4d83-963d-323891ffbb66` created 21:55:05.434899Z at 100%; final v358 version `5d514653-c047-40de-bb8c-3f438cba5057` deployed at `2026-12-23T21:55:11.944969Z`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, 100%.
- Cloudflare read-back confirms source annotation, exact bundle hash, Workflow binding/resource, D1/AI bindings and unchanged Cron `15,45 * * * *`. No secret values read.
- No D1 write/migration, Cron/secret/model/quota change, paid service, public action, manual heartbeat, challenge replay, restart/pause or automatic rollback.
- Operational acceptance PENDING until natural v358 heartbeat 22:15 Profile A, review 22:30.
- `event_at`: `2026-12-23T21:55:19Z`; `recorded_at`: exact GitHub documentation commit timestamp.

### 2026-12-23T21:56:30Z — Profile B request-budget code investigation
- Exact source SHA inspected: `da5f0888265e606e213a19c8568d8d0cbc653cfb`; files: research-cycle, Moltbook research sources, Moltbook read client, runtime factory and offline tests.
- Profile B uses separate 7-request discovery, 1-request optional and 3-request thread-read pools. Code explicitly prohibits borrowing across lanes.
- Public GET can switch from `www.moltbook.com` to `moltbook.com` after a transport/5xx failure; persisted source diagnostics omit retry count and fallback-host flag. The 21:45 memory-source 5→7 request jump is not yet causally attributed.
- Decision: no lane-policy change or optional borrowing on current hypothesis. Next candidate: bounded per-source retry/fallback diagnostics and offline tests proving lane accounting; preserve the 50-request ceiling and lane isolation.
- `event_at`: investigation interval `21:56:16Z–21:56:56Z`; individual read timestamps unavailable, so interval recorded rather than invented.


### 2026-12-23T22:00:48Z–22:01:33Z — natural 21:45 Profile B read-back and D1 confirmation
- Workflow `rusty-online-20261223214500000`, Worker v356, Workflow version `55bae53e-bcea-48b6-859a-790b6ac79181`: queued `21:45:47.910Z`, started `21:45:48.592Z`, ended `21:46:07.931Z`, Workflow status complete/success true. Rusty heartbeat remains completed-with-holds/FAIL; 6/7 discovery sources, discovery 7/7, optional 0/1, thread reads 0/3, zero public writes.
- Observability query created `22:01:02.018Z`: 75ms CPU, 19,253ms wall, 21 RPC calls, outcome ok; two info events returned, no matching error event.
- Read-only D1 query: memory source record updated `21:46:07.347Z`, status available, 12 posts, reserved lane discovery, snapshot discovery 7/7 and optional 0/1. No builds source record; it was not sent. Persisted diagnostic has no retry/fallback details.
- PostHog Workflow step output `reported:true`; independent receipt NOT VERIFIED.
- Code inspection shows internal public-host fallback currently uses the discovery client's own fetch pool; route-specific retry/fallback metadata is not persisted. This is a plausible explanation, not proven as the cause of the memory source's extra request.
- Proposed next patch: route only the internal alternate-host fallback through the existing optional fetch pool, plus bounded per-source retry/fallback/budget diagnostics and offline tests. Preserve all lane limits and the 50-request cap.
- No D1 write or public action; only read-only evidence retrieval.
- Audit observation interval `22:00:48Z–22:01:33Z`; exact individual query completion times unavailable.

### 2026-12-23T21:59:17Z — v358 release paperwork merged
- Documentation PR #1115 merged to `main`, merge SHA `1690959943f4ab052ed425050458391fee8d6154`, PR head `ec25eb21800509ff051698cd83714a590c2471d5`.
- Commit `ec25eb21800509ff051698cd83714a590c2471d5` recorded at `21:58:38Z`; four operator files updated, no runtime changes.
- No open PR after merge verification.


### 2026-12-23T22:04:22Z — PR #1116 closed unmerged
- Superseded by #1119. #1116 reallocated one core-read slot to discovery; exact-head full offline test suite failed at durable Workflow fixture validation: `request-budget snapshot lane is invalid or incompatible: core-reads`. No budget reallocation was merged or deployed.

### 2026-12-23T22:04:53Z — PR #1119 merged; Profile B final-source fallback fix
- Merge/source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`; base production source `da5f0888265e606e213a19c8568d8d0cbc653cfb`; PR head `d97644b8c35567b1d73500c9d8c1426194ecc898`.
- Only the final Profile B submolt source can use the existing optional request after exact local proof: discovery budget name `research-discovery`, limit 7, used >=7, `notSent=true`; optional snapshot exactly `research-optional`, limit 1, used 0, remaining 1. Earlier sources, Profile A, searches, HTTP permission denials, genuine Cloudflare invocation ceiling and exhausted optional lane remain held.
- No request limit reallocation, no increase to 50 subrequests, no D1 schema/write, no Cron or public-action change.
- Exact PR-head gates all SUCCESS: Source CI #51448600244, offline verification #51448600188, first-pass writing #51448600324, fast feedback #51448600186, CPU profile #51448601069.

### 2026-12-23T22:04:55Z–22:06:36Z — controlled release #51449039433
- Release started 22:04:55Z on exact merged SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`.
- Offline CPU profile passed by 22:05:31Z; first-pass writing #51449039370 passed 22:05:11Z; exact merged-SHA Source CI #51449039436 passed 22:06:09Z.
- Release steps 1–21 passed; step 22 is waiting for the safe gap. v359 `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` uploaded at 22:06:36.227210Z but not deployed.
- Cloudflare read-back still shows v358 `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, 100% traffic. Do not label v359 live.
- Next natural heartbeat 22:15 Profile A on v358, review 22:30; expected safe promotion window 22:25. No manual intervention.

### 2026-12-23T22:06:27Z — PR #1121 diagnostics candidate reviewed
- PR #1121 exact head `cba56d1e63b7d1f1eb6b56f3d2dcc8c4c01aaf0b`, based on now-superseded `da5f0888265e606e213a19c8568d8d0cbc653cfb`; GitHub reports not mergeable against new release branch.
- Six files add bounded retry/host diagnostics to successful/failed reads and per-source request-lane deltas. Non-enumerable metadata; no request behaviour/limits changed.
- Five exact-head gates SUCCESS by 22:06:27Z: Source CI #51448940968, offline verification #51448941054, first-pass #51448940967, fast feedback #51448940983, CPU profile #51448941441.
- Keep as sole next runtime candidate, but reapply/rebase onto the final #1119 release SHA after current promotion completes; rerun all exact-head gates before merge.
- No production changes from #1121.


### 2026-12-23T22:06:55Z — PR #1121 closed unmerged
- Diagnostics-only PR #1121 closed unmerged; head `cba56d1e63b7d1f1eb6b56f3d2dcc8c4c01aaf0b` was based on superseded pre-#1119 SHA `da5f0888265e606e213a19c8568d8d0cbc653cfb`. No runtime change merged or deployed. Defer diagnostics until after the current controlled release.

### 2026-12-23T22:08:26Z–22:08:30Z — duplicate candidate cleanup
- PRs #1123, #1124 and #1125 closed unmerged; branches retained for audit/reuse. No production change from those PRs.

### 2026-12-23T22:08:56Z — documentation PR #1126 merged
- PR #1126 merged to `main`; merge SHA `4fde63c8d2bc5a3eb09752da6ae5fd9c83688383`, PR head `6a3003bbfd7b3b80a9bad0caa67a3cb68c1c8d6b`. Ten Markdown files only; no runtime, workflow, D1, secret, binding, Cron, quota, Worker traffic or public action changed.

### 2026-12-23T22:09:36Z — resume checkpoint refreshed
- Production remains v358 at 100%; PR #1119 controlled release #51449039433 still at safe-gap step 22. v359 staged only. Next natural 22:15 Profile A and 22:45 Profile B checks; no open PRs at 22:09:08Z.
- Next consolidated candidate after release: guarded optional final-submolt route + report updatedAt actual completion clock (logical finishedAt stable) + daily post count from durable submitted-action records only.
- `recorded_at`: `2026-12-23T22:09:36Z`.


### 2026-12-23T22:11:26Z — nine-file operator checkpoint committed
- Commit `de8a7cf456da5aa6cc4afb4342bac37669bd128c` persisted the PR #1121/#1123–#1125 closure corrections and v358/v359 safe-gap resume point across nine Markdown files.
- The source-state observation was prepared at `22:09:36Z`; the GitHub commit's authoritative author timestamp is `22:11:26Z`. The prior draft label `recorded_at=22:09:36Z` is corrected to `prepared_at=22:09:36Z` and `persisted_in_commit_at=22:11:26Z`.
- Correction note prepared `22:11:43Z`; GitHub commit metadata is the authority for the correction commit's own timestamp.

### 2026-12-23T22:10:00Z — Control Board priority correction (supersedes 22:09 plan)
- The next runtime candidate after release #1119 is **daily original-post count reconciliation only**. Do not bundle Workflow finish-time reporting or diagnostics.
- Count distinct `action_submission` rows joined to post-kind `action_intent`, states started/receipt-saved/readback-saved, `startedAt` within exact UTC date. Exclude prepared-only, comments and other dates. Do not count action intents alone.
- Reconcile max(persisted, durable submitted count); never decrement. If unavailable, hold original posts and recovery drafts, allow ordinary comments, report NOT AVAILABLE not zero. Read-only D1 aggregate; no schema/write.
- Use closed #1125 submitted-post tests; defer its Workflow finish-time test. #1123 action-intent-only count is not acceptable.
- Early-defer `finishedAt` remains logical slot time; add separate actual recorded/end timestamp only in a later independent fix.
- This supersedes the 22:09 resume's bundled timestamp + count + optional route candidate. Optional route is already part of merged #1119.
- `prepared_at`: `2026-12-23T22:14:44Z`; `persisted_at`: exact GitHub commit timestamp.

### 2026-12-23T22:13:21Z — docs PR #1127 merged; 22:09 checkpoint preserved
- PR #1127 merged to main as `5eaa6692f12cb46eddadf32b893c9f38107eb84e`. Nine Markdown files; no runtime changes.
- Its checkpoint preserves `prepared_at=22:09:36Z` and `persisted_in_commit_at=22:11:26Z`. The 22:10 Control Board correction was not yet in that merge and is appended above.
- PR #1128 closed unmerged 22:14:37Z as duplicate/stale-base; no runtime changes.


### 2026-12-23T22:15:48.490Z — natural Profile A heartbeat started (v358)
- Heartbeat `rusty-online-20261223221500000`, Worker v358, Workflow version `55bae53e-bcea-48b6-859a-790b6ac79181`; scheduled at 22:15 UTC. Workflow instance ended `22:16:02.653Z`; Cloudflare Workflow event `22:16:02.640Z`.
- Report `completed-with-holds`, updated/finished `22:16:00.984Z`; no new public submission/write; existing post readback visible-unverified; three saved notification replies pending; cursor held.
- Workflow CPU157ms/wall14065ms; Cron trigger CPU5ms/wall1003ms; no error-level events.

### 2026-12-23T22:21:35Z — optimized read-only daily post count audit
- Aggregate found 2 post-kind `action_submission` rows for UTC 2026-12-23, both `receipt-saved`; missing/invalid `startedAt`: 0/0. 7 rows read, 0 written, 0.3988 ms SQL duration. Reported 0/5 is a false zero.
- The separate broad diagnostic query during 22:17 UTC scanned 18,138 rows; do not repeat. Optimized aggregate is authoritative.

### 2026-12-23T22:25:09.887102Z — legacy-safe staging v359 promoted
- Controlled release #51449039433 promoted v359 version `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` to 100% as an intermediate legacy-safe stage.

### 2026-12-23T22:25:17.944206Z — final Workflow-enabled v360 deployment
- Worker v360 version `83f38dd2-f4ad-4d6a-9560-53bd17c7029d`, deployment `a0f3daeb-c2a9-401b-b0eb-f0a0fb9faaba`, 100% traffic. Source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`; bundle ETag `9a15172c79ecc417f2b8f3cbf6a46c04db716c845ba7512215e973133a3167f6`.
- Workflow binding/resource present, D1/AI bindings unchanged, `RUSTY_WORKFLOW_REQUIRED=true`, Cron `15,45 * * * *`. No secrets read.

### 2026-12-23T22:25:25Z — controlled release #51449039433 completed
- All 33 deployment steps, exact bundle verification, live bindings/Cron checks and RELEASED recording succeeded. Operational acceptance remains pending first natural v360 heartbeat.

### 2026-12-23T22:27:50Z–22:28:09Z — daily-count candidate branch created
- Branch `fix/durable-daily-post-count-20261223` is based on exact production SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`. GitHub did not return a creation timestamp; remote readback showed branch absent at 22:27:50Z and present by 22:28:09Z. No code commit/PR yet.

### 2026-12-23T22:30:03Z — operator checkpoint prepared
- Notion Control Board and Heartbeat Timetable updated with v360 deployment, 22:15 Profile A evidence, durable daily count 2/5 and next 22:45 Profile B validation.
- Owner-approved next runtime scope remains daily original-post count reconciliation only; timestamp reporting and diagnostics deferred; optional lane already released.


### 2026-12-24T00:45:48.547Z — natural Profile B heartbeat started on v372
- Heartbeat rusty-online-20261224004500000; Worker v372/version dd567c59-47a7-4552-8d84-f99350f87a4f; source 179e0d16f843214cbd55d16483e970434b570b57.
- Profile B completed 7/7 protected discovery requests and 3/3 fresh-thread reads. No public write.

### 2026-12-24T00:46:29.309Z — 00:45 Workflow errored
- Workflow errored at step 46/48 with a TypeError: D1 selector accepted at most 45 completed keys while the Workflow envelope allowed 50.
- A joined-conversation read was selected after the 3/3 protected thread-read lane was exhausted; it returned worker_subrequest_budget_exhausted, checked zero conversations and deferred one.
- Notification reply job 6f32cfac-9587-4c39-9941-ea9673686c97 persisted; first draft rejected for repeated-opening; cursor committed; no public reply.

### 2026-12-24T01:04:28Z — PR #1144 merged
- PR head c43426b829bb4886d05f0d044377dc4857d983d0; merge SHA 3b1b28a6e9b215fe0d7de992db37e7161c0c6172. Aligned the Workflow envelope and both D1 selectors on the 50-key bound.

### 2026-12-24T01:11:31Z — PR #1146 merged
- PR head 9f13bfd5979afd734134914b5a470d09711550c7; merge SHA 0d5242a2c6f3be4b2fc60cd5128783dd802b67f8. Removed the application-imposed one-hour notification-draft cooldown; two-attempt daily cap and 72-hour age limit remain.

### 2026-12-24T01:15:48.523Z — natural Profile A heartbeat started on v372
- Heartbeat rusty-online-20261224011500000; ended 01:16:05.625Z. A separate notification reply draft was accepted first time and queued as 1bdb100b-2541-4f16-885e-a9e1d62ed001.
- Public-action work was safely held because the 00:45 active-run lease had not expired. No public write.

### 2026-12-24T01:16:21.827Z — 00:45 active-run lease expiry
- Lease expiry passed naturally. Existing GET-only stale-run recovery remains the next natural wake's responsibility; no manual state mutation or heartbeat trigger.

### 2026-12-24T01:17:01Z — PR #1147 merged
- PR head 78fa354fd44be59130d6822ac1c19cfaf0c806b6; merge/release SHA 2fe2bb66833b4812371e5ecae872d2591740660e. Added final Profile B exhausted-read guard, exact 00:45 incident reconciliation and CPU-profile trigger coverage.

### 2026-12-24T01:18:45.521402Z — Workflow-enabled Worker v374 version created
- Version 327a2a53-8b14-49d7-bf39-4f1607011b41; exact source tag 2fe2bb66833b4812371e5ecae872d2591740660e.

### 2026-12-24T01:18:48.459186Z — Worker v374 deployed to 100%
- Deployment 311b6d44-c146-45ca-809c-7576ceba0fd1; bundle SHA-256 ed7130fa1ba0808e387d70654a6dd6817e7a6dd14bacd05d05b6a479c156ceb9.
- Cron 15,45 * * * * unchanged; AI/D1/Workflow bindings present; no secret values read.

### 2026-12-24T01:18:55Z — controlled release #51480927930 completed SUCCESS
- Source CI #51480928008 PASS; first-pass writing #51480928245 PASS; offline CPU profile PASS (33 isolated profiles; not production CPU proof).
- Cloudflare Free reserve, legacy Cron CPU baseline, exact historical Workflow reconciliation, artifact/bundle identity, bindings, safe gap, 100% traffic and unchanged Cron gates passed.

### 2026-12-24T01:21:40.530Z–01:22:30.027Z — Notion heartbeat records updated
- Created 00:45 report page 44081aff-b0fd-81d6-a775-cce7887099e5; Heartbeat Timetable updated 01:21:57.104Z; Control Board updated 01:22:30.027Z.

### 2026-12-24T01:22:37Z — operator checkpoint prepared
- Worker v374 at 100%; release/source SHA 2fe2bb66833b4812371e5ecae872d2591740660e; no open PRs.
- Next natural acceptance: 01:45 Profile B / 02:00 review. If that wake only performs read-only stale-run recovery, 02:15 Profile A is the next public-action opportunity.
- One legacy notification reply expires at 01:33:27.272Z before 01:45; no manual trigger or age-limit extension.
- Prepared at 2026-12-24T01:23:22Z; persisted in the docs-only main commit identified by GitHub commit metadata.


### 2026-12-26T02:07:53Z — Rusty Development Brain foundation created (documentation-only)
- Owner-directed Rusty Evolution work began with the durable Development Brain and learning-ledger foundation.
- Documentation branch `docs/rusty-development-brain-ledger-20261226` was created from `main` base `1450f1c12f9bd53cb0e48f2489fb96ee0c545825`.
- Added `RUSTY-DEVELOPMENT-BRAIN.md` and `learning-ledger/2026-12.jsonl`; initial ledger entry is explicitly a setup marker, not a synthetic heartbeat, test, lesson or historical backfill.
- Existing `ENGINEERING-EVENT-LEDGER.md` remains the append-only engineering event history; the learning ledger is a separate store for evidence-linked lessons, hypotheses and proposals.
- Exact file commits: Development Brain initial commit `c897f48b1e7bf2324ed77b83d3cd68f8c3ed0b2d`; learning ledger initial commit `82fce1e3bc0c4b6f0cde2ee2d891d7dc53e891e6`; Development Brain clarification commit `9eb98e40d9604a4fcc0e32501443504c4836b71d`.
- No runtime source, Worker, Workflow, D1, Cron, Moltbook action, model, secret, binding, quota, public-action limit or deployment configuration changed. No paid service or production data mutation.
- Next: review/merge documentation PR, then implement an offline-only JSONL validator/append helper with local fixtures. Production integration remains a separate approval and release boundary.


### 2026-12-26T02:09:11Z — Rusty Development Brain foundation PR #1375 merged
- Documentation-only PR [#1375](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1375) merged to `main` at 2026-12-26T02:09:11Z; merge commit `b6f35456e9cc8d37c00e0e4372039a2018be8f81`; exact PR head `4ea7db194b07c43071e4ef5d051eb7abab9cb0ab`; base `1450f1c12f9bd53cb0e48f2489fb96ee0c545825`.
- Seven files changed: Development Brain charter, learning JSONL, evolution handover, engineering event ledger, decision log, work-resume state and operator handbook. 192 additions, zero deletions.
- Post-merge readback confirmed `main` at the exact merge commit; PR state CLOSED/MERGED. JSONL contains one valid initialization record. No push workflow runs were triggered by the documentation-only change.
- No runtime source, Worker, Workflow, D1, Cron, Moltbook activity, model, secret, binding, quota, public-action limit or deployment configuration changed. No production data writes/migrations, paid services, synthetic heartbeat, challenge replay or public action.
- Next milestone: build and test the local/offline JSONL validator and append helper using fixture-only data. No automatic heartbeat ingestion or production connection yet.


### 2026-12-26T02:13:10Z — ledger validator test coverage prepared against main implementation
- Detected that main had advanced to `2f47334d1880a8dea0bafc6585fd0234bf519002`, adding `tools/rusty-learning-ledger/ledger.mjs` (blob `dcb9af70e36c8f399b0c67f74ea072cb05fcbb22`). This implementation already provides the intended local-only validation and append safeguards.
- Avoided introducing a duplicate helper under `scripts/`. Closed superseded draft PR #1376 unmerged and created a fresh test branch from the exact current main head.
- Added `tests/unit/rusty-learning-ledger.test.js` with 17 local temporary-fixture tests covering event shape, JSONL parsing, UTC validation, IDs/types, evidence, confidence, personal/sensitive fields, secret-like strings, correction references, append/readback, duplicate/no-mutation, partial records, lock ownership and no-network constraints.
- Added a dedicated Node 24 Source CI step to run the fixture tests. The workflow was built from current main and read back at 46,269 characters.
- Test branch: `test/rusty-learning-ledger-offline-20261226`; initial base `2f47334d1880a8dea0bafc6585fd0234bf519002`; test file commit `5f3f1331ca5d7c83e28e9b90ecb8fda7a7f58ec1`; workflow commit `2c52792e58ed75d4bb9462451cd7a32e71378858`.
- Exact-head CI and final review remain pending. No test result is claimed yet.
- No runtime source, Worker, Workflow, D1, Cron, Moltbook activity, model, secret, binding, quota, public-action limit, production setting, public write, synthetic heartbeat, challenge replay, paid service or production data mutation occurred.
\n\n### 2026-12-26T02:15:51Z — offline Development Brain ledger validator tests merged and verified\n- PR [#1377](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1377) merged at 02:15:29Z as `314d4ff7146c8b7bcdc2d48ed88da67c9f437238`; exact tested head `32c2fe7d58e65638d03263daadbd50e5a112ee25`; base `2f47334d1880a8dea0bafc6585fd0234bf519002`.\n- Added 17 fixture-only tests for the canonical `tools/rusty-learning-ledger/ledger.mjs` helper and one dedicated Node 24 Source CI step. Test run #51882537145 passed 17/17, 0 failed; full Source CI succeeded.\n- Post-merge Source CI run #51882625235 completed successfully on main merge SHA at 2026-12-26T02:15:51Z. Main read back at the exact merge SHA.\n- No runtime source, Worker, Workflow runtime, D1, Cron, Moltbook activity, model, secret, binding, quota, public-action limit, production configuration or paid service changed. All tests use temporary local fixtures.\n- Next: design a read-only, local/offline import format for existing reviewed heartbeat reports. No live heartbeat ingestion or production integration.\n

### 2026-12-26T02:20:02Z — detailed heartbeat evidence packet contract prepared
- Reviewed the proposed v1 contract for one operator-prepared packet per completed-reviewed natural heartbeat.
- Added `RUSTY-HEARTBEAT-EVIDENCE-IMPORT.md` on `docs/rusty-heartbeat-evidence-import-contract-20261226`, based on main merge SHA `4146ef326c878eb67848b1c80099b1fd01ecd7b3`.
- Contract defines all 17 department IDs, integer numerator/denominator scoring, policy-effective rolling 30-day window, explicit NOT_DUE / SAFE_HOLD / NOT_AVAILABLE / PENDING / N_A states, public visibility versus rendered green Verified badge, exact scheduled CPU microseconds, Worker/Workflow/resource evidence separation, provenance and strict privacy/secret rejection.
- It requires a complete packet validation before any ledger append; any validation failure must append zero events and leave existing ledger bytes unchanged.
- Superseded stale draft PR #1383 unmerged after main advanced; contract copied to a fresh branch from current main. No competing implementation was merged.
- No packet was imported, no historical denominator backfill, no production resource access, network call, connector, Worker, Workflow, D1, Cron, Moltbook activity, public action or paid service occurred.
- Next: review/merge this contract, then implement a local/offline packet validator/importer with temporary fixture tests only.


### 2026-12-26T02:26:52Z — offline heartbeat packet validator candidate prepared
- Created `tools/rusty-heartbeat-import/packet.mjs`: strict allowlisted v1 packet validation, evidence/provenance checks, explicit null reasons, canonical 17-department order, integer score consistency, derived percentages, public visibility versus green Verified, exact Cron CPU microseconds, runtime/resource separation, policy-window checks, deterministic packet IDs and duplicate/correction checks.
- Created `tests/unit/rusty-heartbeat-import.test.js` with fixture-only cases for valid packets, invalid counts/states, source provenance, timestamps, privacy/secrets, duplicate/correction behaviour, unavailable reasons, CPU precision and deterministic candidate generation.
- Added the packet test suite and committed-ledger validation to Rusty Source CI.
- Updated the v1 contract, evidence-intake design, Development Brain, operator handbook and resume checkpoint. The detailed packet contract is now the v1 authority; automatic report scanning is deferred.
- Branch `feat/rusty-heartbeat-import-v1-20261226`, based on main `0eebfbc8a1a2292b7f528dc7f41e5be47f1e7367`. Latest recorded checkpoint commit `8ff99399326566fb5c1546893df3f606780b6bec`.
- Exact-head Source CI not yet run; no test result claimed. PR/merge pending.
- No real heartbeat packet imported, no learning-ledger append, no historical backfill, no network/connector/production access, no runtime or live Moltbook action, no D1/Worker/Workflow/Cron/secret/model/quota/limit change and no paid service.

**prepared_at:** `2026-12-26T02:26:52Z`; persisted commit time is authoritative in GitHub metadata.


### 2026-12-26T02:30:00Z — validator regex correction; exact-head verification pending
- Code review found the initial offline packet validator had double-escaped regular expressions for UTC timestamps, HTTPS URL detection and secret scanning. Corrected these expressions in the feature branch before acceptance.
- Corrected the privacy-source assertion in the fixture test.
- PR #1388 head at review: `12f1650c9e158823913c2b5443d500997c8776a1`; resume checkpoint updated in the same branch.
- GitHub check-runs and PR workflow-run queries returned zero for that exact head. Exact-head Rusty Source CI has not been observed running or passing; no test pass is claimed.
- Local execution was unavailable because the container could not resolve github.com. This is an environment limitation, not evidence of success.
- No real heartbeat packet import, ledger append, production integration, Worker/Workflow/D1/Cron/Cloudflare/Moltbook action, public activity, or paid service occurred.

**recorded_at:** `2026-12-26T02:30:00Z`.


## 2026-12-26T02:37:15Z — exact-SHA packet and ledger fixtures passed
- PR #1393, branch `feat/rusty-heartbeat-import-v1-review-20261226`, base main `42deea7bb3992bc673d3bdae3ae0f3eb978f368a`.
- Rusty Source CI run #51884965091 succeeded on exact SHA `c61abedc1787bc947e2997ee46a6f35766f5498c`.
- Exact-head targeted fixtures: release approval 11/11; learning ledger 18/18; heartbeat packet 27/27. Committed `learning-ledger/2026-12.jsonl` validation passed; workflow YAML and default-branch parity checks passed.
- The CI run exposed a pre-existing mismatch: the committed first initialization event ID contains uppercase UTC markers `T/Z`, while the canonical helper accepted only lowercase IDs. Added a narrow compatibility exception for that exact historical initialization ID shape, allowed only for the first initialization record. Existing ledger bytes remain unchanged. The helper fixture proves this compatibility and rejects the legacy form elsewhere.
- Subsequent exact rolling 30-day window validation and boundary test were added in commits `a4f67041dfd758430488efa092a19b4fee8a50b1` and `963928b20aceffa6375923d16568043b16db4f58`. Latest candidate SHA at this checkpoint: `1c1290021be3c9a38346caa1217b4f4531b8f730` (resume-doc update after the code changes). A new exact-head Source CI run has not yet been observed for this latest SHA; earlier pass does not transfer.
- Full offline suite and production/isolated build/proof steps were skipped under the workflow's no-lockfile conditions. This is a targeted offline tooling pass, not a production build or deployment acceptance.
- PR #1388 closed unmerged as stale; branch and 23/27 failed earlier test run retained. PR #1393 remains open/draft.
- No heartbeat imported, no learning-ledger append/backfill, no production resource/runtime change, no live Moltbook activity, no paid service.

**event_at:** `2026-12-26T02:37:15Z`; **recorded_at:** `2026-12-26T02:39:00Z`.


## 2026-12-26T02:44:37Z — PR #1394 merged: offline reviewed-heartbeat packet v1
- PR #1394 merged to `main` from exact tested head `9b16ac5dc2e9f83684d9ec095b70cdd72cee413a`.
- Merge commit: `59633d22431ae8404400c42ec70f11404703b1f7`; main now points to this commit.
- Exact PR-head Rusty Source CI #51885637391 SUCCESS on `9b16ac5dc2e9f83684d9ec095b70cdd72cee413a`: release-approval fixtures 11/11, learning-ledger fixtures 18/18, heartbeat packet fixtures 28/28, committed ledger validation and default-branch parity passed.
- Post-merge Rusty Source CI #51885777809 SUCCESS on exact merge SHA `59633d22431ae8404400c42ec70f11404703b1f7` at 02:44:56Z; the same 11/11, 18/18 and 28/28 fixture suites passed, committed ledger validation passed.
- The full repository offline suite and production/isolated build/proof steps were skipped by the repository's no-lockfile conditions. This PR adds offline tooling only; no production build/deployment was required or performed.
- Added strict operator-prepared sanitised packet validation, deterministic candidate generation to stdout, exact 17-department measurements and derived percentages, explicit unavailable reasons, exact rolling 30-day window, public visibility vs green Verified, exact Cron microseconds, source chronology, duplicate/correction chain checks and local-only boundaries.
- Corrected the canonical ledger helper to accept only the existing first initialization marker's historical uppercase T/Z ID format; append-only ledger bytes unchanged.
- No real heartbeat imported; no ledger append/backfill; no Notion/Cloudflare/D1/Moltbook/Firecrawl/network/AI retrieval; no production credentials or integration; no Worker/Workflow/D1/Cron/binding/secret/model/limit/deployment change; no live public activity; no paid service.
- PR #1388 and #1393 closed unmerged as stale/superseded; their branches and audit history retained. PR #1394 is canonical.
- Next: first eligible natural heartbeat after policy-effective time is 02:45 Profile B, review 03:00 UTC. Prepare one sanitised packet, validate and preview the candidate only; do not append without separate explicit approval.

**event_at:** `2026-12-26T02:44:37Z`; **recorded_at:** `2026-12-26T02:44:56Z`.


## 2026-12-26T02:46:56Z — post-merge Evolution handover and design status reconciled
- Updated the canonical Development Brain status and next milestone (commit `8be0135832f4d5b5774ffe16979824be13e8f1ba`), v1 packet contract status (commit `987786f8c5dbf34bc4343b323fb98036ca6fd811`, then title cleanup `630645b551736ff84c9699b13fa9644ee651871d`), evidence-intake design status (`cbffdb64ee9f20b47ff6786ca806b911e1876b6e`), branch/PR status (`e3f93fca341ceffd755ee55455ff0712d4fcd3f0`), decision log (`e4ad21cbc3bcc1729325384c65e0d648e8e0088a`) and resume handover (`35748b590784201b4ae8e64fd634c32a9aacf08c`).
- The next milestone is a single manually prepared, sanitised packet from the next eligible natural heartbeat, validation and candidate preview only. No automatic retrieval, append, or historic backfill.
- These are documentation/coordination updates only. No runtime source, production resource, live activity or ledger content changed.

**event_at:** `2026-12-26T02:46:56Z`; **recorded_at:** `2026-12-26T02:46:56Z`.


## 2026-12-26T02:47:40Z — final Evolution handover checkpoint refreshed
- Updated `WORK-RESUME-STATE.md` after PR #1394 merge and exact post-merge Source CI; resume commit `bfac09aab9b94c3afb804788ff8e7e618daffbfa`.
- Confirms PR #1394 merge `59633d22431ae8404400c42ec70f11404703b1f7`, post-merge Source CI #51885777809 SUCCESS, and the no-production/no-live-action boundary.
- Next action is review of natural 02:45 Profile B at 03:00 UTC, followed by one sanitised packet validation and candidate preview only. No append without separate explicit approval.

**event_at:** `2026-12-26T02:47:40Z`; **recorded_at:** `2026-12-26T02:47:40Z`.


### 2026-12-26T02:47:35Z — superseded heartbeat-import PRs closed; canonical v1 remains on main
- PR #1389 closed unmerged at 02:46:20Z; PR #1392 closed unmerged at 02:46:22Z. Both are duplicate/superseded packet-validator branches; no changes from them were merged.
- Canonical PR #1394 remains merged as commit 59633d22431ae8404400c42ec70f11404703b1f7, from exact tested head 9b16ac5dc2e9f83684d9ec095b70cdd72cee413a.
- Exact PR-head Source CI #51885637391 and post-merge Source CI #51885777809 both succeeded; post-merge run passed on the exact merge SHA.
- Main's local-only validator is the sole canonical implementation. It emits candidates to stdout and does not append automatically. No real heartbeat packet imported and no production/live action.
- Next natural proof point: 02:45 UTC Profile B, review 03:00 UTC. Prepare/validate one sanitised packet only from genuine evidence; do not append without separate approval.


### 2026-12-26T02:50:04Z — PR #1396 merged: enforce green rendered badge evidence
- PR #1396 merged at 02:49:42Z from exact tested head `bec52b4b2e580c5e1e558b40631cb91e63c52d3d` as merge commit `d2703e527a8c1580c4fc9b405e5a5fe9f00064c6`.
- PR-head Source CI #51886208128 SUCCESS; post-merge Source CI #51886313683 SUCCESS on the exact merge SHA.
- Exact output: release-approval fixtures 11/11, learning-ledger fixtures 18/18, heartbeat packet fixtures 42/42, committed learning ledger 1 event validated, workflow YAML/parity passed. The new tests reject missing and non-green badge colour; all visible public items retain individual readback references and badge-to-same-item matching.
- Full offline suite, exact proof generation and production/isolated build stages were skipped by no-package-lock conditions; no runtime build/deployment is claimed.
- PR changed only offline validator, its tests and contract. No live packet import, ledger append, automatic retrieval, production/runtime/Cloudflare/Moltbook/Notion change or paid service.
- Superseded stale-base draft PR #1395 closed unmerged; PR #1396 is canonical hardening follow-up to merged v1.
- **event_at:** `2026-12-26T02:49:42Z`; **recorded_at:** `2026-12-26T02:50:04Z`.


### 2026-12-26T02:53:56Z — heartbeat report template aligned
- Updated the Notion Live Feed Template to use the Control Board's canonical 17 department IDs rather than its legacy alternative labels.
- Added raw rolling completed/eligible counts alongside rolling 30-day percentages.
- Verified the current publishing policy: shared 50/day across both profiles, no separate notification-reply publishing sub-cap; max three actions per heartbeat and 21-second spacing.
- Updated the repository resume checkpoint, decision log and Development Brain/contract alignment. No runtime/production change, no ledger append, no live action, no paid service.

**recorded_at:** `2026-12-26T02:53:56Z`.


### 2026-12-26T03:10:25Z — 02:45 Profile B heartbeat reviewed; Canva report draft pending
- Reviewed natural heartbeat `rusty-online-20261226024500000` at 03:02:05Z; first formal measurement under `department-completion-v1`. No 02:15 report found; no backfill.
- Workflow 31/31 steps success, 45.100 sec; logical status incomplete / completed-with-holds because RSS work remained deferred. Discovery 7/7, thread reads 3/3, optional research 1/1, four candidate units completed.
- Exact scheduled Cron CPU 3.211 ms at 02:45:46Z; prior natural sample 4.728 ms. Both below 10 ms.
- Five reply notifications persisted, cursor advanced, hasMore=true, two pending. One reply accepted; anonymous thread readback visible, but exact parent URL and individual green Verified badge missing. No resubmission; readback-only.
- PostHog event `rusty_heartbeat_summary` UUID `01a2b03c-bbe0-739a-b1ed-7825b5f9c32f` confirmed.
- Notion report `44281aff-b0fd-81ab-a28a-c833ad02accd`; Canva master `DAHehZ6S1pM` copied to `DAHey5Ziw9c`, nine-page draft open/uncommitted pending approval. Text checked; thumbnail cache not treated as visual approval.
- Shared 50/day publishing allowance, no separate notification publishing sub-cap, max3/heartbeat, 21-second spacing. Two Firecrawl credits used; 1,000 monthly plan cap retained.
- No evidence packet imported or ledger appended; no production or live activity changed.

**recorded_at:** `2026-12-26T03:10:25Z`.


### 2026-12-26T03:55:00Z — approved Canva report committed; evidence packet blocked
- User approved saving; Canva transaction `2851305004932375340` committed. Saved design `DAHey5Ziw9c` (9 pages), view URL `https://www.canva.com/d/QrWlPAZgZ09iqxz`. Master unchanged; read-back after commit succeeded.
- Notion report updated with saved-design link.
- Packet import deferred: visible reply's exact public item URL and green Verified badge evidence are unavailable. Strict packet contract not weakened. No candidate generated, no ledger append.
- No production runtime or live activity changed.

### 2026-12-26T04:01:24Z — exact Workflow public-readback evidence inspected
- Repository `neillwilliammartin-web/rusty-engineering-record`, branch `main`; read-only Cloudflare GET of Workflow `rusty-research-workflow`, instance `rusty-online-20261226024500000`.
- Exact step: `rusty-online-20261226024500000:28:public-readback:public-readback:d61e5f03-1`, attempt 1, status complete. Stored event readback time: `2026-12-26T02:46:32.439Z`.
- Evidence: visible=true; verificationStatus=pending; threadListed=true; renderedVerificationStatus=unknown; renderedBadgeEvidence found=false / verified=false. The step output has no public item URL or permalink. Public profile snapshot did not list the target comment as verified.
- Result: exact item URL remains unavailable. The reviewed 02:45 heartbeat cannot pass the strict visible-item URL requirement; no packet candidate, ledger append, rewrite or backfill. Existing learning ledger remains unchanged. No live action or production mutation.
- Canva nine-page report copy was saved after owner approval; master untouched.
- `recorded_at` is the observation/checkpoint time. Cloudflare did not expose a separate timestamp for this later GET inspection.

### 2026-12-26T04:13:27Z — PR #1399 merged; first heartbeat URL recovered
- Offline evidence validator hardening merged to `main` as `adf12eff41646b8b5ebdc5246d0e70d197cebaba`; exact-head and post-merge Source CI passed. No production runtime change.
- Corrected 02:45 report action ID using the exact Workflow readback step and matching D1 action-intent record. Read-only SELECT: one matching intent row; zero rows written.
- Recovered parent post ID `dcb270da-99d6-4db0-89fe-23f1fad4cdc3`; canonical source URL is `https://www.moltbook.com/post/dcb270da-99d6-4db0-89fe-23f1fad4cdc3`. Workflow evidence remains visible but unverified; rendered green badge absent and parentRelationConfirmed=false.
- First packet preparation may proceed. No packet validation, candidate or ledger append has yet occurred. Separate owner approval remains mandatory before append.
- Canva nine-page copy remains saved but has not been refreshed with this evidence correction.


## 2026-12-26T04:15:53Z — PR #1403 merged: heartbeat evidence timestamp chronology
- `recorded_at`: 2026-12-26T04:17:03Z.
- Repository: `neillwilliammartin-web/rusty-engineering-record`; base branch: `main`; PR #1403.
- Base SHA: `b053b2bc817fed92a173f4bcaa40172158c5bbdb`; tested head SHA: `74b0bdaddb693ee244d70528e94a02159d8abe1a`; merge SHA: `6bcbfc368f8419f0e406eda094db6eb33cbb27bb`.
- Change: report retrieval must be at/after heartbeat finish and at/before operator review; candidate recording must be at/after review. Updated 46 packet fixtures and the evidence-import contract.
- Exact-head Source CI run #51895384869: SUCCESS. Post-merge Source CI run #51895458311: SUCCESS. Both passed 11/11 release-approval fixtures, 18/18 ledger fixtures, 46/46 heartbeat-import fixtures, committed-ledger validation and workflow YAML/parity checks.
- Full offline suite, exact-proof generation, production/isolated builds and artifact stages were skipped because this baseline has no npm lockfile. No runtime build or deployment is claimed.
- No Worker/runtime source, production Workflow/D1/Cron, secret, model, quota, public-action setting, live Moltbook activity or learning-ledger append changed.

### 2026-12-26T04:25:31Z — first reviewed heartbeat packet validated; ledger append held for approval
- PR #1405 merged as `92fe73349be268cc649187e4d88c04c376c0b748`; exact-head Source CI #51895916191 and post-merge Source CI #51896182792 passed. Timestamp contract is now source retrieval after operator review and candidate recording at/after retrieval.
- PR #1406 draft: `evidence/heartbeat-20261226-0245-profile-b-review-v2`, packet ID `hb-evidence-7fb25bbf681787b7fdb5e41a`, heartbeat `rusty-online-20261226024500000`. Exact-head Source CI #51896387676 passed on `b2bf7b1918044125683490fdae66fe8416e8e782`; 47/47 packet tests passed, candidate generated in memory against the existing ledger, and ledger bytes confirmed unchanged.
- Source chronology: first review/window start 03:02:05Z; corrected Notion revision last edited 04:10:15.745Z and retrieved 04:23:57Z; in-memory candidate validation timestamp 04:23:59Z. A future approved append must regenerate with the actual append timestamp.
- Scorecard: 9 PASS, 1 SAFE_HOLD, 1 FAIL, 1 PARTIAL, 4 NOT_AVAILABLE, 1 NOT_DUE. Public reply visible-unverified; exact parent-thread URL recovered; no individual green Verified badge and parentRelationConfirmed=false. No resubmission.
- PR #1404 closed unmerged as superseded by #1406. No learning-ledger append and no production/runtime/live Moltbook changes. Separate owner approval required before append.


## 2026-12-26T04:22:45Z — PR #1405 merged: restore reviewed-report retrieval chronology
- `recorded_at`: 2026-12-26T04:32:06Z.
- Repository: `neillwilliammartin-web/rusty-engineering-record`; PR #1405; base SHA `a5fbc576e0f56ba410d9d69d6deab61932a68912`; tested head `92a9a5bafe4a648453c69b48dd8a36faa454189b`; merge SHA `92fe73349be268cc649187e4d88c04c376c0b748`.
- Change: restore the source contract that report retrieval occurs after operator review and candidate recording occurs at/after source retrieval. PR #1403's opposite chronology was superseded because the corrected report revision was added after its original review.
- Exact-head Source CI #51895916191 and post-merge Source CI #51896182792 both SUCCESS; 46/46 heartbeat packet tests, 11/11 release-approval fixtures, 18/18 ledger fixtures, committed-ledger validation and workflow YAML/parity passed. Full suite/proof/build stages skipped because no npm lockfile.
- Offline-only; no production/runtime or live Moltbook change.

## 2026-12-26T04:30:58Z — canonical 02:45 Profile B packet candidate generated and validated
- `recorded_at`: 2026-12-26T04:32:06Z.
- Canonical packet in draft PR #1406: `evidence-packets/2026-12-26/0245-profile-b.json`; PR head `fc12a634caa51ddccae3cfea5febfb57c412236b`; base `92fe73349be268cc649187e4d88c04c376c0b748`.
- Source: Notion page `44281aff-b0fd-81ab-a28a-c833ad02accd`; report revision `notion-last-edited:2026-12-26T04:10:15.745Z`; retrieved `2026-12-26T04:23:57Z`; original operator review `2026-12-26T03:02:05Z`.
- Candidate event ID `heartbeat-measurement-8663757a0db86e6355dd2e26`; packet ID `hb-evidence-7fb25bbf681787b7fdb5e41a`; candidate recorded_at `2026-12-26T04:30:58Z`.
- Exact-head Source CI #51897019632 SUCCESS: 47/47 heartbeat packet tests including real packet and in-memory candidate generation, 11/11 release-approval, 18/18 ledger, committed-ledger validation and workflow YAML/parity. Test read existing ledger and asserted its bytes unchanged. Full suite/proof/build stages skipped because no npm lockfile.
- Scorecard: 9 PASS, 1 SAFE_HOLD, 1 FAIL, 1 PARTIAL, 4 NOT_AVAILABLE, 1 NOT_DUE. Reply remains visible-unverified; zero Verified; parent relation unconfirmed; no resubmission. Policy violations empty.
- PR #1406 remains OPEN / DRAFT / NOT MERGED. No ledger append, no packet import, no production or live action.

## 2026-12-26T04:28:13Z — PR #1407 duplicate packet validation closed unmerged
- `recorded_at`: 2026-12-26T04:32:06Z.
- PR #1407 exact-head `441d622d757c841f404910ca959dcffd88bf582d`; Source CI #51896716950 passed 47/47 packet tests and offline ledger/release checks. It generated an alternate in-memory candidate but was a duplicate of canonical PR #1406; PR closed unmerged.
- Alternate candidate `heartbeat-measurement-7e18dbcea9b706ccc1f73237` / packet `hb-evidence-7fcba37212376c2b1990532a` is non-canonical and must not be appended. No ledger write occurred.


## 2026-12-26T05:28:44Z — PR #1409 released as Worker v430
- `recorded_at`: 2026-12-26T05:30:07Z.
- Repository: `neillwilliammartin-web/rusty-engineering-record`; production branch: `rusty-production-release-20261211`; PR #1409.
- Base SHA: `035322dc65722c10dabba3fd382fe0c3f16af14e`; tested head: `a87eeaf4e456af90e9ecad73490863fba4603c79`; merge/release SHA: `c0233f5bdd51f13e7bb4545970a86f000176022a`; PR merged at 05:26:37Z.
- Runtime changes: Profile B fresh discussion candidates can no longer borrow the single optional research request after three dedicated thread reads; Profile A retains borrowing. First-pass discussion prompts now surface the exact final direct question as untrusted quoted data and require an explicit first-sentence answer. Existing editorial and critic thresholds unchanged.
- PR-head checks SUCCESS: Source CI #51902692659; fast feedback #51902692663; first-pass writing #51902692682; offline verification #51902692703; offline CPU profile #51902692689. Merge-SHA checks SUCCESS: Source CI #51902855045; first-pass writing #51902855100; controlled production release #51902855058.
- Source artifact #17893934240. Candidate archive SHA-256 `e799eccd99405f2d9131f118e73f43f41aba523d5d58b88b5b78ddd171071a7f`; deployed `index.js` SHA-256 `a0310915fd59a1fd875889784f7d08089f37e005d7fd2a58fff0fd7c9064b8c7`; source-map SHA-256 `2f8dcb91703452337c535b0aab047355ff0438dd6a04e1655035859b5c24b03c`.
- Controlled release completed SUCCESS at 05:28:44Z. Worker `rusty-moltbook-live` v430 / version `c75620dc-7700-45a1-a7e5-36ece9b32d26`, deployment `3e6d8bc1-281d-4cf6-9792-3345ec88ceff`, 100% traffic. Existing Workflow ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, D1/AI/Workflow bindings, standard usage model and Cron `15,45 * * * *` preserved.
- Cloudflare Free/D1 reserve, exact proof/artifact, reproducible build, no-D1-write/no-migration, safe-gap/idle, staging, binding, bundle hash, 100%-traffic and Cron checks passed. No live Moltbook action, public write, D1 row write/migration, paid service, plan/quota, model, secret, public-action-limit or spacing change.
- Public verification follow-up: older reply `0d6a9e0f-f2a1-482a-b781-07d76bc5c4fd` and newer reply `c9d93186-78a0-4150-b6bd-916b63b1d490` are both visible in parent post `315c76eb-4b42-4558-91bb-80ccb6b7bbc3`; neither has an individual green Verified badge. No resubmission.
- Next operational acceptance: natural 05:45 Profile B / 06:00 review; verify RSS fetch/cursor advance, deferred candidate eligibility, first-pass writing and strict natural CPU below 10ms.


## 2026-12-27T03:15:44Z — housekeeping: exact merged PR #1451 and #1453 heads archived

- **Recorded at:** `2026-12-27T03:15:44Z`. The GitHub ref API exposes the target commit SHA but not a creation timestamp for the archive ref; exact ref-creation seconds are therefore unavailable. This timestamp records the verified read-back and audit entry.
- **Repository:** `neillwilliammartin-web/rusty-engineering-record`; documentation branch `main`.
- **PR #1451:** source branch `fix/rusty-profile-check-wake-slot-20261227`; exact head `7a4d1ba848b27846ffe2bc30a53b27a87fb86a0e`; merged commit `d580228a5064a5206d221809a6a737bfd52eb0ca`; archive ref `archive/recycle-bin/2026-12/branch-fix-rusty-profile-check-wake-slot-20261227-7a4d1ba8`. Archive ref read-back matched the exact head SHA.
- **PR #1453:** source branch `fix/rusty-bulk-expire-stale-notifications-20261227`; exact head `a8d6e719b635024088936d5a93f49287957c6165`; merged commit `3301087f6e33e978420aa1ad979e3556ffef8459`; archive ref `archive/recycle-bin/2026-12/branch-fix-rusty-bulk-expire-stale-notifications-20261227-a8d6e719`. Archive ref read-back matched the exact head SHA.
- **Preservation:** both original source branches remain retained; no deletion, movement, rewrite or force-update. No runtime source, production Worker, Cron, Workflow, D1 data, secrets, public Moltbook activity or budget settings were changed.
- **Protected exception:** PR #1450 remains unarchived pending reconciliation. Its closed-unmerged head is `f6c18b3b1b0559125cceeafcf70c248dcdb036ff`; three changed paths are absent from PR #1456's changed-file list: `src/worker/public-action-workflow-coordinator.js`, `src/worker/research-workflow-instance.js`, and `tests/worker/research-workflow-instance.test.js`. Keep the original branch intact until these differences are checked against the production-release tree.


## 2026-12-27T03:16:53Z — PR #1450 exact head archived after production-tree supersession review

- **Recorded at:** `2026-12-27T03:16:53Z`; GitHub ref API does not expose archive-ref creation seconds, so this is the verified read-back/audit timestamp.
- **Source:** closed-unmerged PR #1450, branch `fix/rusty-public-queue-notification-reporting-20261227`, exact head `f6c18b3b1b0559125cceeafcf70c248dcdb036ff`.
- **Production comparison:** current release branch head observed as `3cd2bfe70b909d22d572c3c294cd802d51f30756`. The source branch had diverged (38 commits ahead / 29 behind); exact changed-file comparison was used instead of relying on ancestry.
- **Three changed paths absent from PR #1456's file list:** `src/worker/public-action-workflow-coordinator.js` is byte-identical to production; `src/worker/research-workflow-instance.js` has stronger production Map-based per-action deduplication across full evidence history (candidate used first-match filtering and truncated to four); `tests/worker/research-workflow-instance.test.js` has stronger production assertions using the durable report repository and verifying both actions plus report counters. Thus the candidate-specific work is superseded.
- **Archive ref:** `archive/recycle-bin/2026-12/branch-fix-rusty-public-queue-notification-reporting-20261227-f6c18b3b`; read-back matched exact source SHA.
- **Preservation:** original source branch remains intact at the exact SHA; no deletion, movement, rewrite or force-update. No runtime/release branch change, deployment, D1 mutation, public Moltbook action, secret/model/budget change or paid service.


## 2026-12-27T03:18:37Z — exact PR heads #1440 and #1444–#1449 archived

- **Recorded at:** `2026-12-27T03:18:37Z`; GitHub's ref API does not expose archive-ref creation seconds, so this is the verified read-back/audit timestamp.
- **PR #1440:** merged docs-only release marker, head `a471e37eaf68abba3a2a6f37fa29ebfc126c98a8`, merge `9e3bf90e1e4a370251e1dcdb458c07f791f16298`; archive ref `archive/recycle-bin/2026-12/branch-release-rusty-v451-event-id-reconciliation-20261227-a471e37e`.
- **PR #1444:** closed duplicate of merged PR #1443, head `1eb252a40041f831876edf2a658320eab28f4bc8`; archive ref `archive/recycle-bin/2026-12/branch-fix-rusty-reuse-profile-check-on-follow-on-20261227-1eb252a4`.
- **PR #1446:** closed intermediate consolidated candidate, head `9cd47896eb032cc493c0a2d0c1a8f4b9d4a450a6`; archive ref `archive/recycle-bin/2026-12/branch-fix-rusty-consolidated-heartbeat-report-notification-cap-20261227-9cd47896`.
- **PR #1448:** closed intermediate v2 candidate, head `a152fe2e4a941eb2a48965c7ab8afa43d93e2f5e`; archive ref `archive/recycle-bin/2026-12/branch-fix-rusty-consolidated-heartbeat-report-notification-cap-20261227-v2-a152fe2e`.
- **PR #1449:** closed intermediate v3 candidate, head `e46a2f0f81108f93bc9f6d5896ff009c5667696f`; archive ref `archive/recycle-bin/2026-12/branch-fix-rusty-consolidated-heartbeat-report-notification-cap-20261227-v3-e46a2f0f`.
- All five archive refs were independently read back at their exact source SHAs. Original source branches remain intact; no deletion, movement, rewrite or force-update. No runtime/release branch mutation, production deployment, D1 write/migration, Worker/Cron/Workflow/secret/model/budget change or public Moltbook action occurred.


## 2026-12-27T03:20:14Z — exact merged PR #1434 head archived

- **Recorded at:** `2026-12-27T03:20:14Z`; GitHub's ref API does not expose archive-ref creation seconds, so this is the verified read-back/audit timestamp.
- **PR:** #1434, merged commit `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2`; exact tested PR head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`.
- **Source branch:** `fix/rusty-two-comment-continuations-20261226-v2`.
- **Archive ref:** `archive/recycle-bin/2026-12/branch-fix-rusty-two-comment-continuations-20261226-v2-606a6877`; independently read back at the exact source SHA.
- **Preservation:** original source branch remains intact. Later documentation-only tails are preserved separately. No deletion, movement, rewrite or force-update; no runtime/release branch change, deployment, D1 mutation, Workflow/Cron change, public Moltbook activity or paid service.


## 2026-12-27T09:26:11Z — controlled release #52087921196 failed closed

- **Recorded at:** 2026-12-27T09:58:29.241Z.
- **Run:** #52087921196, merge SHA `3d451796e474f1812b3db93db5235e8f0dfbd30e`; started 09:26:11Z, completed 09:28:07Z.
- **Result:** three bounded reads returned 95/96 scheduled Cron rows; no upload/staging/promotion. Production stayed v471.

## 2026-12-27T09:37:39Z — PR #1490 merged

- **Recorded at:** 2026-12-27T09:58:29.241Z.
- **PR:** #1490, head `ed8170fa0c8d8a72eefee0b25420e85994026f4f`, merge SHA `5ce2593eb8c04620d98583e26a8fd35a5e7c21aa`.
- Added explicit chronological ordering and bounded exact-slot lookup retries; all checks passed. Merge triggered controlled release #52089212393.

## 2026-12-27T09:39:46Z — controlled release #52089212393 failed closed

- **Recorded at:** 2026-12-27T09:58:29.241Z.
- **Run:** #52089212393 on merge SHA `5ce2593eb8c04620d98583e26a8fd35a5e7c21aa`; started 09:37:42Z, completed 09:39:46Z.
- **Result:** the one-hour targeted query returned only the adjacent 07:15 row; the exact 07:45 slot was not recovered after three attempts. No upload/staging/promotion.

## 2026-12-27T09:42:33Z — PR #1492 merged

- **Recorded at:** 2026-12-27T09:58:29.241Z.
- **PR:** #1492, head `92a93e3c8b68e9585fd11dc56a386e05851d1e72`, merge SHA `64739a57f3d06069778189011c0a1438bcd84b5e`.
- Narrowed targeted recovery to the exact scheduled minute [slot, slot+1 minute), retaining exact matching and three bounded read-only attempts. All checks passed.

## 2026-12-27T09:44:34Z — controlled release #52089752024 failed closed

- **Recorded at:** 2026-12-27T09:58:29.241Z.
- **Run:** #52089752024 on merge SHA `64739a57f3d06069778189011c0a1438bcd84b5e`; started 09:42:36Z, completed 09:44:34Z.
- **Result:** exact one-minute lookup for the 07:45 slot returned zero on all three attempts under the GitHub release credential. No upload/staging/promotion.

## 2026-12-27T09:58:29.241Z — protected workflow change held; natural heartbeat review recorded

- PR #1493 (separate Account Analytics secret) closed unmerged after the protected release-workflow parity check failed. The workflow change requires separate owner review; no bypass was attempted. No open PRs remain.
- Fresh Cloudflare GET readback confirmed Worker v471 at 100% traffic, deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`, version `c70ceabc-5787-4002-b9e1-24e62c4aa582`.
- Natural runs 06:15–09:45 reviewed read-only: eight scheduled Cron invocations, CPU 3–4 ms each, zero public writes, all notification cursors committed. Research checkpoint issue persists on v471; public verification holds retained.
