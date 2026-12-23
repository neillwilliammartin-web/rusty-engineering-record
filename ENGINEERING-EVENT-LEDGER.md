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


### 2026-12-23T21:30:28Z — PR #1110 merged; follower and durable-finish repair
- PR [#1110](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1110) merged to `rusty-production-release-20261211` at `2026-12-23T21:30:28Z`; exact PR head `687dc837840679ab048a9d7878d54607c2a1a316`; merge/source SHA `f94cd92063b495abcfba29bb17c62fd1de51810f`.
- Exact PR-head gates: Source CI #51442333331 SUCCESS; first-pass writing #51442333253 SUCCESS; fast PR feedback #51442333254 SUCCESS; offline CPU profile #51442333298 SUCCESS. Exact merged-SHA Source CI #51442660886 and first-pass writing #51442660826 SUCCESS.
- Change: classify only exact observed `new_follower` as follower/no-reply; durably retire compatible existing follower rows before inbox cursor advancement; keep conflicting, unknown and private events held; persist actual durable Workflow completion time; mark public actions as requiring rendered verification even before challenge metadata. No schema migration, manual D1 write, follow-back, public reply or public test.

### 2026-12-23T21:32:31Z — PR #1110 controlled release confirmed
- Controlled release [#51442661046](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51442661046) completed SUCCESS at `2026-12-23T21:32:38Z`; `validate-and-deploy` succeeded (36 successful steps; failure-recording step 34 skipped); offline CPU-profile job SUCCESS.
- Cloudflare read-back: deployment `49ece730-cb84-46d8-bfd8-6c9e1960dc37` created `2026-12-23T21:32:31.431167Z`; Worker version `0a27e087-3b9d-4a73-8fce-e65a098245a2` (**v356**) receives 100% traffic. Version created `2026-12-23T21:32:28.403870Z`; annotation names exact SHA `f94cd92063b495abcfba29bb17c62fd1de51810f`.
- Legacy-safe v355 staging: deployment `c70ec02e-9c8d-4441-a373-3eed02fe7bb3`, version `f8cacd79-e039-4a41-8c18-68aa19e7db27`, created `2026-12-23T21:32:22.629372Z`. Cron GET read-back remains exactly `15,45 * * * *`; existing D1/AI/Workflow bindings are present. No secret values read, no migration/write or Cron change.

### 2026-12-23T21:15:00Z — natural v354 heartbeat evidence reviewed at 21:35 UTC
- Exact heartbeat `rusty-online-20261223211500000`, Profile A, Worker v354 version `f7bcd878-80a0-4eb2-b9bc-10b151d094fa`; it predates v356 and is not post-v356 acceptance.
- Cron invocation at `21:15:48.469Z`: outcome ok, 5 ms CPU, 1,289 ms wall. Workflow request `e85dc3de8b1a4fcbb7c98a165b29d8b9` completed at `21:17:00.024Z`: outcome ok, 360 ms CPU, 70,990 ms wall, 51 RPC calls; no error-level events in the exact window.
- D1 report: completed-with-holds, 24 Workflow steps, `workflowStatus=incomplete`, one public write. D1 `finishedAt=21:16:46.655Z` is 13.369 seconds earlier than the Cloudflare Workflow completion event; PR #1110 is intended to correct this on future natural runs.
- Public post `44c52dc2-ad01-4182-8a76-dc5c17572e2a` was visible-unverified, challenge `force-direction-ambiguous`, zero answer attempts, no rendered green Verified badge confirmed. Existing comment `747c82fd-7940-48e3-bb4d-85f1aee22664` remains held. No retry or duplicate.
- D1 read-only check confirms two pending `new_follower` rows `162dc4f8-0396-4b90-a2a4-7727851f3d6c` and `5788a555-7069-4975-8dd9-e47fd44ae01b`, both category `unclassified`, no acknowledgement or reply job. However, both 20:45 and 21:15 saved reports say `socialPulse=not-checked` and `inboxChecks=0`; do not attribute a cursor hold to those reports. Verify retirement only after the next natural inbox scan.
- First qualifying v356 heartbeat: 21:45 Profile B; review 22:00 UTC. Rendered public badge evidence, PostHog receipt and current Firecrawl balance were not verified in this check; last Firecrawl balance remains 443/1,000 at 20:00 UTC.
- Evidence reviewed at `2026-12-23T21:35:41Z`.
