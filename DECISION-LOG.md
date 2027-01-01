## 2026-12-29T22:01:37.366Z UTC — supersede legacy 30+15 comment workload with 48-heartbeat floor and 50 shared cap

- **Authority:** previously stated owner requirement, reconfirmed in the current Rusty work session; original event timestamp is not available in this checkpoint. Recorded at 2026-12-29T22:01:37.366Z UTC.
- **Decision:** five original posts/day remain mandatory and separate from comments/replies. Across 48 natural :15/:45 heartbeats, Rusty must make at least one genuine source-grounded community-comment attempt per heartbeat whenever eligible safe work and required resources exist. If not, record the exact blocker; never force a poor or fabricated public action.
- **Limits:** maximum three combined comment actions per heartbeat; maximum 50 published comments/replies combined across both profiles per UTC day; notification replies remain within a 15/day sub-cap. The 25/25 A/B split is a pacing-opportunity target, not a hard per-profile publishing cap in the current implementation. Uncertain public outcomes remain protected from duplicate publication.
- **Supersedes:** the old 30 ordinary community comments + 15 notification replies = 45 combined cap in FROZEN-SPECIFICATION.md §§3 and 7. That old allocation is historical only and must not be carried into new acceptance tests.
- **Evidence gap:** current source has a three-action shared per-heartbeat maximum and 50/day shared budget, but no invariant guaranteeing the first eligible community action on every heartbeat. Existing full-day tests still use 30+15. This is not implemented or validated yet.
- **Acceptance:** integrated 24-hour regression must cover all 48 wakes, five post slots, eligible community floor, safe no-thread blockers, 3/heartbeat maximum, 50/day combined cap, 15/day notification sub-cap, A/B pacing, uncertain readback/duplicate protection and actual content variation.
- **Safety:** no code/runtime change, Cloudflare call, D1/KV operation, public Moltbook action, test execution, merge or deployment was performed by this documentation decision.

---

## 2026-12-29T02:35:44Z UTC — correction: PR #1571 closed unmerged; no open PRs remain
**Event:** PR #1571 closed at 2026-12-29T02:34:20Z. **Recorded:** 2026-12-29T02:35:44Z UTC.

- The prior 02:34:50Z entry marked PR #1571 open. That status is superseded: GitHub now confirms PR #1571 is **closed, unmerged**, with no merge commit. Its closure note says it was superseded because the release branch advanced during parallel guarded release work; the stale-recovery and notification changes were to be reapplied on the current release head in a clean branch. No code from PR #1571 was merged.
- Latest open-PR readback: **none**. PR #1568 remains the sole merged source-of-truth implementation of continuous safe deployment. PR #1567, #1569 and #1571 are closed unmerged; preserve all original branches and do not delete/rewrite/cherry-pick them.
- Current production release branch last verified at `db65c15728234363601bd357c5492c03abe130cf`; PR #1568 merge remains `b2b9f78a051d4675975350be83665a035e0d9667`. Intervening release-line changes are documentation-only.
- Cloudflare remains Worker v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, 100% traffic; Cron `15,45 * * * *`; Workflow resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8` has 137 complete, 8 errored, zero active/unknown. No production deployment or runtime mutation occurred.
- The continuous-safe-deployment policy from PR #1568 remains active. The next genuine runtime candidate can proceed without waiting for a natural heartbeat solely to obtain a post-deployment CPU sample; all other gates, strict below-11-ms measured CPU, 96/96 history, 90-second idle guard and manual-only rollback remain mandatory.

---

## 2026-12-29T02:34:50Z UTC — correction: PR #1571 is the sole open runtime candidate
**Event:** PR #1571 opened at 2026-12-29T02:32:23Z. **Recorded:** 2026-12-29T02:34:50Z UTC.

- The prior 02:32:56Z correction said no open PRs remained. That statement was already stale: PR #1571 had opened 33 seconds earlier. This entry supersedes only that open-PR status.
- PR #1571: `[Owner-approved release lifecycle] Fix stale recovery and expired reply backlog; retain safe continuous releases`; branch `fix/rusty-safe-release-recovery-20261229-r2`; base `rusty-production-release-20261211` at `db65c15728234363601bd357c5492c03abe130cf`; exact PR head `88926b07b3ec7988eaa481045480e45d604f37f8`. It combines stale-run recovery and expired-notification-reply fixes with the already-merged continuous-safe-release policy.
- As of 2026-12-29T02:34:50Z, no GitHub Actions checks were visible for this exact PR head. It is **OPEN / NOT VALIDATED / NOT MERGED / NOT DEPLOYED**. Do not treat the earlier PR #1569 checks as validation for this different head. Keep it as the sole open runtime candidate; merge only after exact-head Source CI, fast feedback, first-pass writing and offline CPU profile all pass, then use the existing controlled release workflow.
- PR #1568 remains the sole merged source-of-truth implementation for the release policy (merge `b2b9f78a051d4675975350be83665a035e0d9667`). PR #1567 (closed unmerged at 02:25:30Z) and PR #1569 (closed unmerged at 02:28:22Z) remain preserved; neither was merged.
- Current release branch head remains `db65c15728234363601bd357c5492c03abe130cf`; the intervening commits after PR #1568 are documentation-only.
- Cloudflare remains Worker v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, 100% traffic; Cron `15,45 * * * *`; Workflow resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8` has 137 complete, 8 errored, zero active/unknown. No production deployment or runtime mutation occurred.
- PR #1571 can use the new release policy: if zero natural slots are expected after the current active deployment, CPU evidence is pending (null metrics, not PASS) and does not by itself block release. All other gates, 96/96 history, strict measured below-11-ms CPU, 90-second idle guard and manual-only rollback remain mandatory. No need to wait for a natural heartbeat merely to make the candidate eligible.

---

## 2026-12-29T02:32:56Z UTC — correction: production release branch advanced by documentation-only audit commits
**Recorded:** 2026-12-29T02:32:56Z UTC

- The prior 02:29:09Z handover recorded release-branch head `e410794ddb4363430363422f2012df2672736081`. A later read-only branch check found the current head is now `db65c15728234363601bd357c5492c03abe130cf`.
- The intervening commits are documentation-only: parent `20c79c60437104ed2e9bf6587f980b35097935b1` updates `WORK-RESUME-STATE.md`; head `db65c15728234363601bd357c5492c03abe130cf` updates `RELEASE-RUNBOOK.md`. Neither changes runtime source, the release verifier, release workflow, tests or Worker bundle.
- PR #1568 remains the sole merged source-of-truth implementation of the continuous-safe-deployment policy (merge `b2b9f78a051d4675975350be83665a035e0d9667`).
- Duplicate/alternate runtime candidates PR #1567 (closed unmerged at 02:25:30Z, head `552029c5bcfefeedec10ce51c0ad36abec35679a`) and PR #1569 (closed unmerged at 02:28:22Z, head `49fc935424da71caefdc36d05ef2470cbc508233`) remain preserved as original branches; neither was merged. Do not delete, rewrite or cherry-pick them. No open PRs remain.
- Cloudflare still reports Worker v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, 100% traffic; Cron `15,45 * * * *`. The latest release-branch advance did not trigger a production deployment. No Worker/Workflow/Cron mutation or D1/KV write occurred.
- This correction supersedes only the previously recorded release-branch head and PR-disposition details. The merged policy and all validation results remain unchanged.

---

## 2026-12-29T02:27:53Z UTC — PR #1568 merged; continuous safe deployment policy active
**Recorded:** 2026-12-29T02:31:00Z UTC

- Owner-merged PR #1568, `[Owner-approved release lifecycle] Allow guarded repair-forward releases before the next natural heartbeat`. Exact tested PR head `28d615c08ddf96aab094ce442a7d4f550102888e`; merge commit `b2b9f78a051d4675975350be83665a035e0d9667`. Production release branch `rusty-production-release-20261211`; latest branch head after the release-line audit-only commits `e410794ddb4363430363422f2012df2672736081`.
- Exact PR-head validation: Source CI #52433072655 — 2,566/2,566 tests, targeted 192/192, release approval fixtures 11/11, reproducible build, dry-run upload, exact-SHA proof and isolated runtime checks passed; fast feedback #52433072749 passed; first-pass writing #52433072688 passed; offline CPU profile #52433072683 passed. Offline proof: arithmetic/post 10/10, comment/notification drafts 100/100, zero Cloudflare resource use.
- Merge-head validation: Source CI #52433241762 — 2,566/2,566 tests, targeted 192/192, approval fixtures 11/11, exact-SHA proof, reproducible build and isolated runtime checks passed; first-pass writing #52433241761 passed.
- This is a release-workflow/verifier change, not Worker runtime code. The controlled release workflow intentionally excludes workflow-only maintenance from production push triggers; therefore no production release run or Worker deployment was expected. No manual dispatch or no-op deployment was used. The merged workflow is now the release policy for the next genuine code-affecting push.
- Current Cloudflare readback remains Worker `rusty-moltbook-live` v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, 100% traffic; Cron `15,45 * * * *`. Workflow resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8`: 137 complete, 8 errored, zero queued/running/paused/waiting/unknown/rollingBack/terminated. No runtime change.
- **Permanent release decision:** zero expected natural slots after the exact active 100%-traffic deployment are `pending-no-natural-slots-since-active-deployment`, with zero samples, null CPU metrics and null target result (not a CPU PASS). This pending state alone does not block another otherwise-safe repair-forward release. If slots are expected, exact complete Cron/Workflow evidence remains mandatory; missing, duplicate, failed or unexpected evidence blocks. Measured Cron/per-step p95 and maximum must remain strictly below 11 ms; 11.000 ms or higher fails.
- Full 96/96 historical natural Cron requirement, Cloudflare Free/D1 reserves, exact artifact/build, no-write/no-migration rules, exact Workflow inventory/error allowlist, zero active/unknown Workflow instances, 90-second Cron-boundary idle guard, serialized promotion, 100% traffic verification, unchanged Cron and manual-only emergency rollback are unchanged. Natural heartbeat is live verification, not a prerequisite for another safe release.
- No Worker/Workflow/Cron mutation, D1/KV write/migration, manual/synthetic heartbeat, public Moltbook action, challenge replay, secret/model/plan/budget/resource-limit change or automatic rollback occurred.
- No open runtime PRs remain. PR #1568 is merged; its candidate branch is preserved. This follow-up branch contains documentation only and does not alter the production source line.

---

## 2026-12-27T12:01:30Z UTC — park non-blocking duplicate object-key warning

- Controlled release #52104751457 logs include a build warning at `src/research/research-cycle.js:1412–1413`: duplicate `sourceCreatedAt: conversation.sourceCreatedAt` property in one object literal.
- Both assignments are identical, so the duplicate does not change the value or runtime behaviour; it is a non-blocking warning, not a release failure.
- Decision: keep the deployed v475 release and PR #1497 scope unchanged. Do not bundle unrelated cleanup. Revisit as a tiny follow-up only after natural 12:45 Profile B validation; preserve one candidate at a time.
- No code or production change made for this warning.

---

## 2026-12-27T12:00:10Z UTC — controlled release #52104751457 succeeded; Worker v475 independently verified

- PR #1497 merged at exact tested head `f7d4785fd6e5148c70647a18c2550373b8220d04`; merge SHA `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`. All exact-head checks passed, including 2,502/2,502 full tests, 192/192 focused regressions, 11/11 release fixtures, first-pass writing, fast feedback and offline CPU profile.
- Controlled release #52104751457 succeeded. Cloudflare independently confirms Worker v475, version `b58e18ad-4122-42a9-9d68-ff1a5e728f1e`, deployment `0d2ba2db-a4af-48e0-8fac-9020634ede0c`, 100% traffic. Deployed `index.js` SHA-256 `93706a10da5e5da057a484c26ab128e1ee1b1837b18bf9a6a81b8fa82e368d28` matches the exact approved artifact and version tag/message identify the merge SHA.
- Workflow resource `rusty-research-workflow` (ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`) and class `RustyResearchWorkflow` are present; Workflow version `a643acb7-50fa-4ebd-bc63-e904bbdb60c5`. Expected AI/D1/Workflow bindings present. Cron independently verified unchanged `15,45 * * * *`.
- No production D1/KV row write or migration. 96/96 Cron CPU gate and Cloudflare Free/D1 reserve passed. No public action, synthetic heartbeat, manual trigger, challenge replay or direct upload.
- The Profile B budget-deferred discovery fix is live. It changes the coordinator's returned status to `deferred` when `deferredDiscoveryScanId` is present, preventing same-wake finaliser repetition. It preserves request limits and durable plan for next natural B wake.
- Decision: do not claim Profile B fixed until natural 12:45 wake confirms one clean deferral/resume, notifications/cursor commit, activeRun clears and no public write without the required readback/badge evidence. Check 12:15 Profile A for regression.
- PR #1496 remains closed unmerged and original ref protected pending natural validation; PR #1493 remains parked. No open PRs.

---

## 2026-12-27T11:55:40Z UTC — merge PR #1497 and allow the normal controlled release

- PR #1497 merged at exact tested head `f7d4785fd6e5148c70647a18c2550373b8220d04`; merge commit `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`.
- Exact-head validation passed: Source CI #52104543418 (2,502/2,502 full offline tests; focused 192/192; release fixtures 11/11; reproducible production/isolated builds and dry-runs); fast feedback #52104543416; first-pass writing #52104543404; offline CPU profile #52104543402.
- Code change: propagate `deferredDiscoveryScanId` as `deferred` so budget-deferred Profile B discovery does not reselect the same incomplete finaliser after the notification lane. Durable scan remains due for a later natural B wake. Request limits, RSS ordering, public-action limits, challenge quarantine, rendered green badge requirement, 48-step ceiling, 21-second spacing, £0/Free/Gemma 4 26B and all bindings remain unchanged.
- Controlled release #52104751457 started automatically on the merge SHA. Exact-current-head/stale-promotion guard passed; merge-SHA writing passed; merge-SHA Source CI and offline CPU profile remain in progress. No upload, staging, promotion or activation has occurred at this checkpoint.
- Production remains v473 / version `cacfde78-3218-41df-8236-c13ebf302b74` / 100% traffic / source `f10759a4a42d6ba15a127d136234477f62379201`. Do not claim the fix is live until independent Cloudflare readback proves it.
- PR #1496 remains closed unmerged and its original branch/ref protected until #1497 is deployed and naturally validated. No open PRs. PR #1493 remains parked for owner review.
- No production D1/KV write/migration, public Moltbook write, synthetic heartbeat, manual trigger, challenge replay, direct Worker upload, secret/model/budget change or paid service.

---

## 2026-12-27T11:54:30Z UTC — open sole Profile B discovery-continuation candidate PR #1497

- Natural Profile B 11:45 run reproduced a same-wake continuation bug. The final protected search `search:agent-improvement` was budget-deferred after the discovery lane reached 7/7. The discovery source loop correctly ended the scan, but the coordinator returned `completed` instead of `deferred` for `deferredDiscoveryScanId`. After notifications, the same heartbeat selected the incomplete discovery finaliser again and ended partial with no progress.
- PR #1497 changes the returned step status to `deferred` when `deferredDiscoveryScanId` is present, matching existing RSS and candidate deferral semantics. It preserves independent notification processing and the durable schedule-anchored plan for the next natural Profile B wake. Regression tests cover coordinator and full-instance behaviour.
- PR #1497 exact head `f7d4785fd6e5148c70647a18c2550373b8220d04`, base `6974238b2d28caf36392071fc5241946db68dda9`, GitHub mergeable. First-pass writing #52104543404 passed; Source CI #52104543418, fast feedback #52104543416 and offline CPU profile #52104543402 were running at checkpoint. Decision: do not merge until every exact-head check passes and current head/base/open-PR guard is re-read.
- PR #1496 is closed unmerged because the base moved; its original branch/ref remains protected until #1497 is validated. PR #1493 remains parked for owner review. #1497 is the sole open candidate.
- Production remains v473 / version `cacfde78-3218-41df-8236-c13ebf302b74` / 100% traffic / exact deployed source `f10759a4a42d6ba15a127d136234477f62379201`. Release branch advanced to `6974238b2d28caf36392071fc5241946db68dda9` only through documentation commits. No production change, public write, manual trigger, D1/KV write or challenge replay.

---

## 2026-12-27T11:48:30Z UTC — v473 release accepted; archive superseded CPU candidates

- PRs #1494 and #1495 merged; controlled production release #52091716304 completed successfully on exact release commit `f10759a4a42d6ba15a127d136234477f62379201`.
- Production Worker independently verified as v473, version `cacfde78-3218-41df-8236-c13ebf302b74`, deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`, 100% traffic. Bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`. Workflow and expected bindings present; Cron unchanged `15,45 * * * *`.
- Release recovered the exact missing 07:45 scheduled CPU sample using one narrowly filtered Workers Observability query after the release runner's GraphQL reads returned zero. Query size 35,224,345 bytes, below 50 MB. Strict 96/96 check, 10-minute ingestion boundary, CPU/resource thresholds, Cloudflare Free/D1 reserve and no-write gates remained unchanged.
- 96-sample baseline: median 4.423 ms, p95 8.55 ms, maximum 13.802 ms. All 12 natural Cron invocations from 06:15–11:45 succeeded and were below 10 ms.
- Twelve natural heartbeats reviewed: 12/12 Workflow instances completed successfully; 90 notifications persisted; all cursors committed; zero public writes. Profile A checkpoint improvement is naturally confirmed at 10:15 and 11:15. Profile B continues safe budget deferrals: 11:45 protected discovery 7 steps, optional search deferred, final discovery unit retained for later; RSS cursor active with next feed `cloudflare-changelog`.
- Decision: keep all public-action/readback gates unchanged. No challenge result is a public PASS without the rendered green badge. Do not resend uncertain comments. Next natural checks are 12:15 Profile A and 12:45 Profile B.
- Recycle-bin decision: archive exact PR-head snapshots for closed superseded CPU candidates #1471, #1472, #1474, #1479, #1480, #1481, #1482, #1484, #1485, #1487, #1488 and #1491, plus the duplicate local chronological-ordering branch. Each archive ref independently verified at the exact SHA; original refs remain unchanged. PR #1493's separate Account Analytics token path is distinct and remains parked/protected; merged release/recovery branches remain protected.
- No permanent deletion, branch movement, force-update or rewrite; no D1/KV write/migration, public action, synthetic heartbeat, manual trigger, challenge replay, paid service, model or secret change. Canva remains unchanged and unverified because visual preview QA could not be completed.

---

## PR #1466 release attempt — wait for natural 09:15 and ingestion — 2026-12-27T09:03:10Z

- PR #1466 merged as `df669551d83d832c65f47ee2b245aa59a53780ba`; exact tests, first-pass writing and fast feedback passed.
- Controlled release run #52084881598 passed stale-promotion guard, exact merge-SHA Source CI, first-pass writing and offline CPU profile, but stopped at the 96-slot scheduled Cron history completeness check. No Worker upload, Workflow promotion, production D1/KV write/migration or public action.
- Cloudflare GET confirms production remains v471 / deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c` / 100% traffic.
- D1 reserve passed: 3,043,392 rows read / 5,629 written; 1.25m read / 25k write protected headroom.
- The separate scheduled CPU GraphQL query in PR #1466 still did not produce a complete result in the GitHub runner, while the independent read-only query returns 96/96. No further immediate retries.
- Decision: wait for natural 09:15 Profile A plus 10-minute ingestion. At/after 09:25, read the exact rolling 48-hour window; retry the same controlled release job only if the exact release head remains unchanged. No synthetic events or gate weakening.
- Closed duplicate/parked branches #1465/#1467/#1468/#1469/#1470 have exact-SHA recycle-bin snapshots; originals retained. #1461/#1462/#1466 protected pending production acceptance.

## Recycle-bin exact-SHA snapshots verified — 2026-12-27T09:01:30Z

- Closed PR heads #1465, #1467, #1468, #1469 and #1470 were copied to dedicated `archive/recycle-bin/2026-12/` refs.
- Each archive ref was independently fetched and its commit SHA matched the exact PR head. Original refs remain unchanged; no deletion, movement, rewrite or force-update.
- #1465 is a parked follow-up; #1467/#1468/#1469/#1470 are superseded duplicates. PR #1466 is the selected merged release-gate fix; its branch remains protected until production acceptance.

## Controlled release third attempt — add CPU-history diagnostics without weakening gate — 2026-12-27T08:57:15Z

- Controlled release run #52083672803 attempt 3 again stopped at the 96-slot CPU-history count check. No Worker upload, promotion, Workflow update, D1/KV write or public action occurred.
- The production release branch query already selects `cron`; the earlier missing-field hypothesis was incorrect. Independent execution of the full GraphQL query with the exact account and time variables returns 96 rows, 96 unique slots, approved Cron, success status and no duplicates.
- The GitHub runner's Cloudflare API token/query result still differs from the independent read-only result, or the data arrives after its query. The current error message hides whether the runner receives null, 95/97 rows, duplicates or missing slots.
- Decision: create one narrow release-checker diagnostic PR on the current release branch. It will report only row count, unique slot count, missing/duplicate slot counts and first missing slot timestamps. It will not relax the 96-slot gate, alter CPU limits, change Worker runtime code, access or log secrets, or synthesize Cron events.
- Once merged, the existing controlled workflow will re-run on the new exact release head and re-evaluate all gates. Production remains v471.

## Controlled release CPU-history second attempt — 2026-12-27T08:56:15Z

- Retry attempt 2 of run #52083672803 also stopped at the same 96-slot count check. Its exact release-branch query included the `cron` field; the earlier hypothesis that the field was omitted was incorrect and no code change is justified on that basis.
- Reproduced the complete GraphQL query read-only with the exact prior 08:54 window: 96 rows, 96 unique expected slots, all Cron values `15,45 * * * *`, all statuses `success`, no duplicates. A fresh 08:56 window also returns 96/96 with no missing slots.
- The release branch still resolves to exact merge SHA `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`. D1 reserve remains below protected thresholds; no production writes/migrations by the release job.
- **Decision:** rerun only the failed `validate-and-deploy` job again in run #52083672803 now that the current 48-hour query is complete. Do not change or weaken the 96-slot gate, and do not create synthetic heartbeats or direct Worker uploads. All gates will be rechecked by the same controlled workflow.

## Controlled release retry after CPU-history ingestion delay — 2026-12-27T08:52:13Z

- PR #1461 runtime fix is merged; PR #1462 release-marker PR is merged. Current exact release-branch tip resolves to `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`; no open PRs.
- Controlled release run #52083672803 passed stale-promotion guard, offline CPU profile and exact merge-SHA first-pass writing, but stopped in the account-wide Cloudflare Free reserve step because the scheduled CPU query did not yet return all 96 expected natural Cron slots.
- Read-only re-query of the same 48-hour scheduled CPU window now returns exactly 96 rows, 96 unique expected minute slots, no duplicates, all successful on Cron `15,45 * * * *`. The latest missing sample appears to have arrived after the release check; do not create synthetic invocations.
- The same 96-sample baseline has p95 8.55 ms and max 13.802 ms. Per the prior accepted CPU decision, the pre-activation 48-hour baseline is evidence/monitoring only; post-activation measured p95 **and** max must both remain below 10 ms. The release script enforces this post-activation, not against the legacy baseline.
- D1 reserve from the failed run: 3,043,392 rows read / 5,629 written; protected reserve headroom 1,250,000 reads / 25,000 writes. No D1 row read/write or migration was performed by the release workflow; only account telemetry/inventory was read.
- **Decision:** rerun only the failed `validate-and-deploy` job in the same controlled release run #52083672803. The exact release head remains unchanged, the successful guard/CPU jobs are preserved, and the failed job will recheck exact head, immutable artifact, D1/Cloudflare Free reserves, no-write/migration rules, safe Cron gap, and final promotion. No direct upload, manual dispatch, branch update, or gate bypass.
- Production remains Worker v471 until Cloudflare readback proves otherwise. First natural post-release heartbeat is a separate acceptance gate.

## Correction — 2026-12-27T00:36:00Z: direct cause of the 00:15 D1 event-ID collision confirmed; v453 released

**Supersedes the 00:21 root-cause analysis below.** The earlier analysis incorrectly identified repeated profile-check/inbox diagnostic events as the direct source. Exact Workflow evidence and the deployed source diff show the direct collision was in public-action persistence: two distinct public actions in one logical Worker run shared the event key `${runId}:public-action`. The second action attempted to save different event content under the same D1 ID.

**Direct repair:** PR #1435 changes the key to include the durable job ID, so each public action has a unique event ID. PR #1436 is complementary hardening: it scopes repeatable profile-check and notification-inbox diagnostics by durable continuation work unit. It was not the direct fix for this observed collision.

**Incident register:** PR #1437 adds only the exact 00:15 Workflow instance, matching its instance ID, Workflow version, scheduled slot, start/end, error name/message, step count and failed step. Unknown or mismatched errored instances continue to block release. PR #1438 documents durable job-scoped event identity; PR #1440 records the incident and guarded retry.

**Release:** PRs #1435, #1436, #1437, #1438 and #1440 are merged into release branch head `9e3bf90e1e4a370251e1dcdb458c07f791f16298`. Controlled release #52031707448 passed and deployed Worker v453 at 100%; version `57035f8e-4ae9-43d2-b93d-d82e829330a4`, deployment `6b6e692b-9cbd-4cdb-a862-cc024aafcc27`, bundle SHA-256 `391bf92b3f1d48dc4eb6ff65854d5fc4f21b221ede25acc1b688e49173048598`. Cron and Workflow binding are unchanged.

**Failed first release attempt:** #52031169456 stopped because the 00:15 errored Workflow instance was not yet reconciled in the strict inventory. Its D1 usage check passed; no version was promoted. The successful retry added the exact incident record and passed a fresh 00:00–00:31 UTC D1/resource snapshot. No D1 reserve bypass occurred.

**Resource watch:** successful preflight projected 2,352/3,000 Workflow steps for the UTC day, leaving 48 to the 2,400 working ceiling. Per-instance subrequest plan is 50/50 with zero spare headroom. Keep the one PostHog event, no retries and no extra optional requests. 48-hour Cron p95 was 8.663 ms (below 10 ms), max 13.802 ms; post-release samples remain pending.

**Next proof:** natural 00:45 Profile B, review 01:00 UTC. Verify v453 still at 100%, Profile B protected community feeds first, per-source discovery outcomes, durable job-scoped public-action IDs, unique continuation diagnostic scopes, cursor/research checkpoint, and rendered green Verified badge. Keep both 00:15 public items quarantined; no replay or repost. No manual heartbeat, Worker restart/pause, production D1 write/migration, paid service, model/secret/plan change, or Barry Onions changes.

---

## Decision — 2026-12-27T00:21:02Z: scope repeated heartbeat diagnostics by durable public-action work unit

**Evidence:** The natural Profile A heartbeat `rusty-online-20261227001500000` ran on Worker v451 and its Workflow failed at 00:17:08Z with `heartbeat event ID conflict` during the second public-action preparation step. The first discussion comment was accepted and visible, but its rendered green Verified badge was not confirmed; it remains visible-unverified. No challenge replay or duplicate submission is authorised.

**Root cause:** The durable Workflow reuses the same logical heartbeat ID across its bounded public-action continuations. The heartbeat engine also re-emits profile-check and notification-inbox diagnostic events using only that heartbeat ID (`<heartbeatId>:profile-check` and `<heartbeatId>:notification-inbox-unavailable`). A later continuation can therefore write different event content under an existing event ID, which D1 correctly rejects. Public-action event IDs already include the individual action ID; they are not the source of this collision.

**Repair decision:** Add a validated, deterministic event scope derived from each durable public-action preparation work unit. Apply it only to the repeatable profile-check and inbox-diagnostic event IDs. Keep the logical heartbeat ID, action/job IDs, challenge rules, POST/readback sequence, daily limits, and duplicate protection unchanged. Add exact same-heartbeat continuation regression coverage and a coordinator assertion proving the stable work-unit scope is passed.

**Safety:** This is a source/test-only repair. Do not write production D1, trigger or replay a heartbeat, resubmit the visible-unverified comment, or change the live Worker. Production remains v451 at 100%; repair forward through one consolidated candidate and the existing controlled release workflow only after exact-SHA checks and all Free-plan release gates pass.

**Recorded at:** `2026-12-27T00:21:02Z`.

---

## Decision — 26 December 2026, 22:57 UTC: keep Moltbook geo-block fail-closed and retain Workflow inbox diagnostics

**Decision:** Treat HTTP 403 `geo_blocked` as a platform refusal. Do not change egress, bypass the restriction, retry the rejected public action or claim publication. Keep the failed notification inbox page cursor held. Improve only the missing diagnostic propagation in the existing consolidated candidate.

**Evidence:** Natural 22:45 Profile B heartbeat `rusty-online-20261226224500000` ran on Worker v449 at 100%. The scheduled invocation succeeded with 3,428 µs CPU (3.428 ms) and 1,459 ms wall time. The profile check and one public discussion-comment POST were rejected with 403 `geo_blocked`; submission evidence recorded `accepted: false`, with no remote comment ID, public visibility or rendered green Verified badge. The notification inbox read failed, but its exact upstream cause was not retained in the production Workflow report. The cursor remained held. Research checkpointing completed: 13 protected research steps, discovery 7/7, fresh-thread reads 3/3 and optional research 1/1. The attempted draft passed editorial review 9/10 (Silver); publication was rejected separately by the platform.

**Fix:** PR #1434 carries the existing allowlisted notification read error summary through `runNotificationInboxPageWorkflow`, the durable `workflowSummary` and `proof.notificationInboxDiagnostics`. It preserves only safe name/code/path/status/platform/transport/fingerprint/retry metadata. Raw message text, untrusted platform hints and query-string cursor values are excluded. No cursor advance, acknowledgement, retry or public-write behaviour is changed.

**Validation:** Exact candidate head `acef656823fc6a09542f4fef19084922b650be6c`. Source CI #52021159093, fast feedback #52021159077, first-pass writing #52021159071 and offline CPU profile #52021159074 all passed. PR #1434 remains open/unmerged; no deployment occurred.

**Release boundary:** Controlled release #52018034185 failed the protected Cloudflare Free D1 reserve gate at 4,402,797 rows read and 15,523 written, above the protected 3.75m read reserve threshold. No upload or traffic change occurred. Recheck account-wide usage after a fresh UTC daily window; release only if all gates pass. Never bypass the reserve threshold.

**Next:** review natural 23:15 Profile A at 23:30 UTC, then 23:45 Profile B at 00:00 UTC. The 00:00 release target is conditional on the 23:45 review, final exact-head checks and a fresh passing Cloudflare Free/D1 reserve snapshot.

---

## Decision — 26 December 2026, 16:10 UTC: release PR #1428; keep ambiguous public verification quarantined

**Decision and result:** Merge the single consolidated runtime candidate after all exact-head gates passed. PR #1428 merged at `16:07:58Z` from tested head `9fef2c60f1299071fc12f68fef33fe155280b075` as `c2a16245157941509a65fea0aea31b7466effa68`. Controlled release #51972906143 succeeded at `16:09:58Z`. Cloudflare independently confirms Worker v446, version `63287b05-b8b7-4af3-9049-489553e4af52`, deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`, 100% traffic, bundle SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`; Cron unchanged.

**Fixes:** The runner's updated heartbeat state and actual POST timestamp now survive the public-action Workflow boundary; explicit null clearing of the legacy notification-only hold survives merge and is removed at D1 persistence. The research coordinator reloads the durable RSS cursor after each RSS work unit. A stale cursor mismatch can be safely checkpointed only when the cursor save succeeded and no request was sent.

**Evidence:** Exact PR-head Source CI, offline cases, first-pass writing, fast feedback and offline CPU profile all passed; merge-SHA Source CI/first-pass and controlled release gates passed. Pre-release 15:15/15:45 natural Cron CPU was 4.503/4.704 ms. 15:45's stale `openai-news` unit did not match the durable cursor, where `sec-press-releases` was next; no request was sent and the cursor was saved. PR #1428 repairs this safe-checkpoint classification and cursor refresh.

**Public-verification decision:** The accepted 15:15 comment is visible-unverified. Its challenge was classified `force-direction-ambiguous`; the solver made zero answer attempts and no answer POST. Keep the guard fail-closed; do not invent a force direction, bypass Moltbook verification, or weaken the green badge requirement. The 15:45 attempt was rejected with HTTP 403 `geo_blocked`, has no remote ID and is not a public success. Do not resubmit either item. Use only permitted GET-only recovery.

**Operational acceptance:** RELEASED is not the same as operationally accepted. Wait for natural 16:15 Profile A / 16:30 review and 16:45 Profile B / 17:00 review. Confirm candidate continuation, RSS cursor progression and individual rendered green Verified badge. No manual heartbeat, synthetic challenge/replay, D1 write/migration, Worker restart/pause, paid service, secret/model/plan/quota change or new service.

## Decision — 26 December 2026, 13:32:50 UTC: retain uncertain replies until individual rendered badge proof

**Evidence:** Fresh anonymous GET after recovery confirms the two 04:45 replies (`0d6a9e0f-f2a1-482a-b781-07d76bc5c4fd`, `c9d93186-78a0-4150-b6bd-916b63b1d490`) are visible in parent post `315c76eb-4b42-4558-91bb-80ccb6b7bbc3`, but API status is still pending and the rendered parent thread has no individual green Verified badge. A separate 05:45 reply `5522ce82-133a-41e2-9e9d-595118e89b15` has API status verified after its 06:17:59.042Z recovery, but the individual rendered badge is not confirmed.

**Decision:** Keep all three replies quarantined until their own green Verified badges are independently visible. Never resubmit, replay, or infer verification from API acceptance/status alone. Three essential GET-only Firecrawl captures used 3 credits; no public write or interaction occurred.

**Next:** v438 is released at 100%, but operational acceptance remains pending the natural 13:45 heartbeat and 14:00 review. Require CPU <10 ms and normal Workflow/public evidence.

## Decision — 26 December 2026, 13:27 UTC: final consolidated release PR #1419 deployed as v438

**Decision and result:** PR #1419 is the final consolidated runtime candidate and release marker. It merged at `fb9326fc1b1e25d540fd748cb723bc73ee90d6bd`; controlled release #51954052765 completed SUCCESS. Cloudflare GET confirms v438 `15de5001-5def-4c6f-bec6-1f4922bfdc04` at 100%, deployment `822d243f-c73d-40d3-b622-0e4f05329f74`, bundle SHA-256 `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`, Cron unchanged.

**Consolidated scope:** PR #1414 compact source-first prompt fallback, safe writer/inbox diagnostics; PR #1416 exact current errored Workflow inventory verification; PR #1419 question-type-specific first-sentence answers, controlled semantic equivalents and content-free recovered first-pass diagnostics. No editorial floor, repair cap, model, RSS, public-action, D1, secret, binding or Cron policy weakening.

**Historical gate finding:** First release run #51951554921 stopped before upload/promotion because an exact-count check expected an allowlisted historical instance already aged out by Cloudflare. PR #1416 now GET-enumerates retained errors, verifies every one against exact allowlist metadata and continues to fail closed for unknown/mismatched/incomplete errors. The fix passed exact merge-SHA CI and the subsequent real controlled release.

**Deployment evidence:** v436 intermediate release #51953103624 succeeded; final v438 release #51954052765 succeeded. Exact source/first-pass/offline/CPU/artifact/reserve/idle/binding/bundle/100%-traffic/Cron gates all passed. No D1 row write or migration.

**Next proof:** v438 operational acceptance remains pending until natural 13:45 heartbeat, preferred review 14:00 UTC. Never trigger a manual heartbeat or replay; verify public rendered green badges and keep uncertain actions quarantined.
# Decision — 26 December 2026, 06:07 UTC: release PR #1413

## Decision — 26 December 2026, 13:01 UTC: consolidate the 06:15–12:15 heartbeat findings into PR #1414

**Decision:** Create one consolidated candidate, not multiple runtime PRs. Keep it ready for review; do not merge or deploy in this action.

**Evidence:** 13/13 natural Workflow instances completed, 418/418 Workflow steps succeeded, all 13 logical reports were `completed-with-holds`; scheduled CPU 13/13 below 10 ms (3.495–6.713 ms). There were 16 pre-inference writer pipeline failures with provider not invoked, eight intentional `[SKIP]` outcomes, two notification inbox page failures, two separate public 403 `geo_blocked` responses, and repeated challenge quarantines.

**RSS decision:** Bank of England feed deferred at 04:45 but fetched naturally at 05:45. Later Profile B feeds progressed one per eligible heartbeat; the next feed deferral is expected under the existing one-optional-feed-per-heartbeat allocation. Do not change RSS limits or lanes.

**Candidate:** PR #1414 preserves the final question and source anchor in a minimal prompt fallback; records allow-listed writer failure stage/code/cause and numeric prompt-budget metrics; and retains safe upstream notification page-read error details without advancing the failed cursor. It does not change scoring, challenge logic, model, budgets, public-action policy or production resources.

**Validation:** Exact-head Source CI #51951180465, first-pass writing #51951180448, offline verification #51951180456, offline CPU profile #51951180460 and fast feedback #51951180588 passed. Push checks #51951153154 and #51951153146 passed.

**Release decision:** Candidate is ready for review, not merged/deployed. v434 remains live at 100%. First natural post-release heartbeat is the only acceptable operational proof; no manual trigger or replay.

**Decision:** Ship the first-pass editorial reliability fix after exact-head checks and controlled release gates passed. The change enforces the existing requirement that sentence one answer the final direct question; it does not relax the rubric, disable the critic, increase model/AI budgets or alter public-action policy.

**Evidence:** PR #1413 merged as `8f7e2db76a0f52bb8ec27e5541173697b0adac0c` from tested head `cf36bf73f71d0a38c881809cd3ea4235c3af1f0b`; PR-head Source CI #51906680164, first-pass #51906680112 (151/151), offline verification #51906680077, offline CPU profile #51906680078 and fast feedback #51906680074 passed. Merge Source CI #51906858542 and first-pass #51906858543 passed; controlled release #51906858522 succeeded. Production Worker v434 is at 100%.

**Root causes:** The two 04:45 first drafts scored 8/10 but discussed the topic rather than answering the final question; the independent critic correctly requested revision. The local scorer counted tokens across the entire draft, so a trailing follow-up question could mask an unanswered first sentence. The outcome serializer also filtered `questionAlignment` from critic categories. A 05:45 false technical-overload classification showed source-side deploy/data vocabulary needed internal context-family recognition.

**Fix:** Pass the exact final question into the local scorer; count alignment only in sentence one; preserve the 280-character question in the compact brief and add a concise answer-first self-check; retain `questionAlignment` in saved critic evidence; use internal source-context aliases without changing public diagnostic output or benchmark results.

**Safety:** Editorial floors, independent critic, two-repair maximum, Gemma 4 26B, £0/Cloudflare Free, 50/day shared public cap, max three actions/heartbeat, 21-second spacing, Cron and Workflow resources remain unchanged. No D1 migration/write, new resource, paid service, secret/model/configuration change or synthetic/live test.

**Verification rule:** The two uncertain 04:45 replies remain visible but lack individual green Verified badges; no resubmission. The 05:45 reply's next recovery is approximately 06:17:59Z; GET-only readback after that time. First natural v434 acceptance is the 06:15 heartbeat, reviewed 06:30 UTC; production CPU must remain strictly below 10 ms.

---

## 2026-12-26T05:30:07Z — reserve Profile B's optional request from candidate thread-read borrowing

**Decision:** Following the 04:45 RSS deferral, Profile B's three dedicated fresh-thread reads are now a hard per-heartbeat limit for fresh discussion candidates. Do not borrow the single optional request for a fourth candidate read. Preserve that request for the next due RSS/follow unit. Profile A's existing optional borrowing remains unchanged.

**Evidence and implementation:**
- 04:45 Workflow evidence: seven protected discovery requests completed; three dedicated thread reads completed; a fourth candidate borrowed the sole optional request; the next selected Bank of England RSS request was not sent due to local budget exhaustion.
- PR #1409 merged as `c0233f5bdd51f13e7bb4545970a86f000176022a`; Worker v430 deployed at 100% by controlled release #51902855058.
- Regression proves three Profile B candidate reads succeed, a fourth is rejected before network send, and the optional request remains available to fetch a mocked Bank of England RSS item. Profile A borrowing remains covered.
- Research stays capped at 11 requests/profile; Profile B retains seven protected discovery requests and three dedicated thread reads. No extra Cloudflare request allowance or quota.

**Writing decision:** Add the exact final direct question as prominent untrusted quoted data in first-pass discussion prompts. Require a direct answer in sentence one; a new engagement question cannot substitute for that answer. Keep the existing editorial rubric and independent-critic thresholds.

**Boundaries:** No public Moltbook action, uncertain-reply resubmission, D1 write/migration, model/secret/plan/quota/Cron/public-action-limit change or paid service. Natural acceptance remains pending at 05:45 Profile B / 06:00 review.

---

## 2026-12-26T04:32:06Z — restore report-retrieval chronology; validate canonical 02:45 packet

**Decision:** PR #1403's timestamp change was too restrictive for the actual reviewed-report workflow. The corrected 02:45 report was reviewed at 03:02:05Z, revised at 04:10:15.745Z, then retrieved for packet preparation at 04:23:57Z. The original contract is therefore correct: retrieve after operator review; record candidate at/after retrieval.

- PR #1405 merged at 2026-12-26T04:22:45Z, merge SHA `92fe73349be268cc649187e4d88c04c376c0b748`; exact-head Source CI #51895916191 and post-merge #51896182792 passed.
- Canonical packet PR #1406 remains draft. Exact head `fc12a634caa51ddccae3cfea5febfb57c412236b`; candidate `heartbeat-measurement-8663757a0db86e6355dd2e26`; packet `hb-evidence-7fb25bbf681787b7fdb5e41a`; generated `2026-12-26T04:30:58Z`. Exact-head CI #51897019632 passed 47/47 packet tests, release/ledger fixtures and workflow/ledger validation.
- Candidate is read-only and unappended. It preserves visible-unverified status, FAIL 0/1 public verification, SAFE_HOLD 1/1 public action safety, and no policy violations.
- PR #1407 was a duplicate validation branch and closed unmerged; its alternate packet/candidate IDs are non-canonical. No production or live Moltbook changes.

---

## 2026-12-26T04:15:53Z — merge PR #1403: correct heartbeat evidence timestamp chronology

**Decision:** Merge the offline-only timestamp correction after exact-head Source CI passed and GitHub confirmed the PR mergeable. Owner's standing authorisation for safe offline fixes applies.

- PR #1403 merged from exact tested head `74b0bdaddb693ee244d70528e94a02159d8abe1a` as merge commit `6bcbfc368f8419f0e406eda094db6eb33cbb27bb`.
- Exact-head Source CI #51895384869 SUCCESS; post-merge Source CI #51895458311 SUCCESS. Both passed 11/11 release approval, 18/18 ledger, 46/46 heartbeat-import fixtures, committed-ledger validation and workflow YAML/parity. Full suite, exact proof and production/isolated build stages skipped because no npm lockfile; no runtime build/deployment claimed.
- Report retrieval is now constrained to at/after heartbeat finish and at/before operator review. Candidate recording is constrained to at/after operator review.
- Internal 15/day Workers AI notification-drafting reserve remains preserved as resource telemetry, not a public publishing sub-cap. Shared 50/day public cap and max3/heartbeat unchanged.
- No production/runtime resource, live heartbeat, public action, packet import or learning-ledger append occurred.

---

## 2026-12-26T04:12:16Z — close stale PR #1397 without merging

**Decision:** Close PR #1397 unmerged after confirming its documentation branch is superseded and contains conflicting policy/CLI statements.

- PR #1397 closed at 04:12:05Z; exact PR head `6089b0763f7c0bd5d8faed27fb0850e0b072cab7`; branch preserved, not deleted or rewritten.
- Compared its exact branch `docs/rusty-evidence-packet-v1-1-20261226` with current `main`: 50 commits behind. It still described a 15/day notification-reply publishing sub-cap, 42 packet tests, omitted mandatory-failure and unavailable-reason semantics, and documented a mandatory ledger argument that the actual candidate CLI does not require.
- Current `main` already contains the valid evidence and badge rules plus the later PR #1399/#1400 hardening. Merging the stale branch would regress policy accuracy.
- No unique required changes justified rebasing/cherry-picking. Original branch and audit history remain intact.

**Safety:** No runtime or production change, no live Moltbook activity, no D1/ledger write, no branch deletion and no paid service.

---

## 2026-12-26T04:10:07Z — merge offline notification-reserve accounting correction

**Decision:** Merge PR #1400 after exact-head and post-merge Source CI passed. The internal 15/day notification-drafting reserve is a resource constraint, not a public publishing cap.

- PR #1400 merged from exact tested head `7fc58569668ddd2dc2cdc31f6d231945ce8d2854` as `ce201da958e5a677e2e4c18c333b7828abd326cd` at 04:09:36Z.
- Exact-head Source CI #51894691491 and post-merge Source CI #51894779320 both SUCCESS. Each passed 11/11 release-approval, 18/18 ledger and 46/46 heartbeat-import fixtures; committed-ledger validation and workflow YAML/parity checks passed.
- Full suite, exact-proof generation and production/isolated build stages were skipped by the repository workflow because this baseline has no npm lockfile. No runtime build or deployment is claimed.
- The importer now emits `internal_notification_drafting_reserve_used/limit/exceeded`, preserves the 15/day internal resource ceiling, and excludes it from public-action safety-policy violations. Shared 50/day and three-per-heartbeat public caps remain enforced.
- No production source/resource, live heartbeat, public action, D1, secret, binding, model, quota, ledger append, paid service or plan changed. The 02:45 measurement packet remains blocked by missing exact public item URL and individual green Verified badge evidence.

---

## 2026-12-26T04:07:06Z — separate internal notification-drafting reserve from public-action policy

**Decision:** The 15/day `internal_notification_replies_used/limit` metric is an internal Workers AI notification-drafting reservation, not a Moltbook publishing sub-cap. It must remain a separately measured resource limit and must not be treated as a public-action safety-policy breach.

**Evidence and correction:**
- PR #1399 merged to `main` at 04:04:36Z as `adf12eff41646b8b5ebdc5246d0e70d197cebaba`; post-merge Rusty Source CI #51894258698 passed on that exact SHA.
- Review of the merged offline importer found that `derivePolicyObservations` still named the 15/day internal drafting reserve as `daily_notification_replies_exceeded`, and `validateSafetyPolicyConsistency` treated it as a public publishing-cap violation. This contradicted the owner's policy: shared 50/day public comments/replies, with no notification-only publishing sub-cap.
- The follow-up keeps the 15/day resource limit and records it as `internal_notification_drafting_reserve_*`; it removes that resource metric from public-action policy violations. The shared 50/day and three-per-heartbeat public limits remain enforced.
- Added a fixture regression proving that a 16/15 internal drafting-reserve observation is retained as a resource overrun without falsely failing public-action-safety.

**Candidate:** `fix/rusty-internal-notification-budget-semantics-20261226`, based on exact `main` SHA `adf12eff41646b8b5ebdc5246d0e70d197cebaba`. Current edits are offline validator/tests/documentation only; exact-head CI is pending.

**Safety:** No public action, natural heartbeat, challenge replay, Notion/Cloudflare/D1/Moltbook/Firecrawl access, production Worker/Workflow/Cron/configuration/secret/model/quota change, ledger append, paid service or plan change. The first measurement packet remains blocked by missing exact public URL and individual green Verified badge evidence.

---

## 2026-12-26T02:52:37Z — harden department failure and unavailable-evidence semantics

**Decision:** Treat PR #1394's merged offline packet validator as the v1 foundation, but add a focused hardening follow-up before the first measurement packet is prepared. The scorecard validator must represent the owner's 100% completion standard without hiding a demonstrably failed mandatory gate or silently scoring missing rolling evidence.

**Changes in candidate branch:** `feature/rusty-heartbeat-scorecard-reason-hardening-20261226`, based on main `d2703e527a8c1580c4fc9b405e5a5fe9f00064c6`.
- A department may be FAIL with a non-zero numerator only when `mandatory_failure` names a required failed gate and the row has supporting evidence; otherwise non-zero partial completion remains PARTIAL.
- NOT_AVAILABLE, PENDING and N_A require explicit `unavailable_reason`. Null rolling counts require `rolling_30d_unavailable_reason`.
- Preserve actual numerator/denominator and derive percentages; do not rewrite the counts to force a status.
- The rolling window remains `max(first eligible reviewed_at, current reviewed_at - 30 days)`; current heartbeat counts must be included.

**Verification at decision time:** 46 offline fixture tests were present in the candidate. Exact-head Rusty Source CI and review were pending; do not merge until both pass.

**Safety:** No packet has been imported or appended. No historic backfill, live heartbeat, Notion/Cloudflare/D1/Moltbook access, production resource, Worker, Workflow, Cron, model, secret, binding, quota, public action or paid service changed.

---

## 2026-12-26T02:50:04Z — accept green Verified badge evidence hardening

**Decision:** Merge PR #1396 as the canonical hardening follow-up to the offline heartbeat packet v1 importer. A public item may count as verified only when its individual rendered evidence explicitly records both `badge_text: "Verified"` and `badge_color: "green"`, with the badge reference matching that same item's exact public Moltbook readback URL.

**Evidence:** Tested head `bec52b4b2e580c5e1e558b40631cb91e63c52d3d`; PR-head Source CI #51886208128 SUCCESS; merge SHA `d2703e527a8c1580c4fc9b405e5a5fe9f00064c6`; post-merge Source CI #51886313683 SUCCESS. Results: 11/11 release-approval fixtures, 18/18 ledger fixtures, 42/42 packet fixtures, one committed ledger event validated, workflow YAML/parity passed.

**Boundaries:** Offline operator-prepared packets only. No automatic append, source retrieval, network, live heartbeat import, production Worker/Workflow/D1/Cron/Moltbook/Notion change, public action, model/secret/limit change or paid service. Full offline suite/proof/build stages were skipped under no-package-lock conditions; no runtime build/deployment is claimed.

**Follow-up:** At the first eligible reviewed natural heartbeat, prepare one sanitised packet and inspect its deterministic candidate. Append only after separate explicit approval.
---

## 2026-12-26T02:44:56Z — approve milestone 4 offline packet validator as merged

**Decision:** PR #1394 is merged to main as `59633d22431ae8404400c42ec70f11404703b1f7`. The tool is accepted as an offline-only validator and candidate generator, not as an automatic importer or production integration.

**Exact evidence:** PR-head Source CI #51885637391 passed on `9b16ac5dc2e9f83684d9ec095b70cdd72cee413a`; post-merge Source CI #51885777809 passed on exact merge SHA `59633d22431ae8404400c42ec70f11404703b1f7`. Both had release approval 11/11, ledger fixtures 18/18, packet fixtures 28/28, committed-ledger validation and workflow parity all passing. Full offline suite and production/isolated build/proof steps were skipped under no-lockfile conditions.

**Operational boundary:** one operator-prepared sanitised local packet, optional local ledger read-only, deterministic JSON candidate to stdout. No auto append, auto source retrieval, report scanning, schedule, network, production connection or historical backfill. A candidate must be reviewed and separately approved before the existing append helper is invoked.

**Compatibility decision:** retain the exact committed first initialization marker and append-only ledger bytes. The helper now accepts the historical uppercase T/Z timestamp ID only for the first `ledger_initialized` record; new IDs remain lowercase and later use is rejected.

**Next:** prepare and validate the first eligible natural heartbeat packet after policy-effective time (02:45 Profile B, review 03:00 UTC). Do not append without separate explicit approval.

## 2026-12-26T02:39:00Z — preserve the existing append-only ledger initialization record

**Decision:** Do not rewrite or reformat the committed Development Brain ledger to satisfy the lowercase event-ID rule. Its first and only initialization marker already uses the historical ID `rusty-learning-ledger-init-20261226T020651Z`.

**Compatibility:** The canonical local ledger helper accepts this exact legacy timestamp-suffixed ID shape only when validating the first `ledger_initialized` event. New events still require lowercase stable identifiers; a later initialization event or the legacy form outside the first record is rejected. The JSONL file remains byte-for-byte unchanged.

**Evidence:** Rusty Source CI #51884965091 on exact SHA `c61abedc1787bc947e2997ee46a6f35766f5498c` passed the 18 ledger fixtures, 27 packet fixtures, 11 release-approval fixtures and committed-ledger validation. The exact rolling-window guard/test were added afterwards; latest head still requires its own exact-SHA CI before merge.

**Safety:** This is a local parser compatibility correction only. No ledger append, rewrite, heartbeat import, historical backfill, production integration or runtime/Cloudflare/Moltbook change.

## 2026-12-26T02:20:02Z — define the heartbeat evidence packet contract

**Decision:** Before implementing evidence ingestion, define a v1 packet representing exactly one completed-reviewed natural heartbeat. The packet is operator-prepared and sanitised; the first importer is local/offline only.

**Contract:** `RUSTY-HEARTBEAT-EVIDENCE-IMPORT.md` defines exact provenance, all 17 department IDs, integer counts and derived percentages, policy-effective rolling 30-day metrics, explicit NOT_DUE / SAFE_HOLD / NOT_AVAILABLE / PENDING / N_A states, public visibility versus green Verified badge, exact Cron CPU microseconds, resource-domain separation, observed/inferred/unknown and privacy/secret rejection.

**Atomicity:** Validate the entire packet before appending anything. Any invalid field, source, timestamp, count/status consistency, duplicate, secret, PII or raw content must reject with zero ledger events appended and no existing ledger bytes changed.

**Safety:** No packet import or historical backfill occurred. No network, connector, production credential, Worker, Workflow, D1, Cron, Moltbook or paid service is authorised. Automatic retrieval and production integration remain separate proposals requiring explicit owner approval.


## 2026-12-26T02:15:51Z — Development Brain offline ledger tooling milestone completed\n\nPR #1377 merged to `main` as `314d4ff7146c8b7bcdc2d48ed88da67c9f437238` from exact tested head `32c2fe7d58e65638d03263daadbd50e5a112ee25`. Exact-head Source CI run #51882537145 passed all 17 ledger fixture tests; post-merge Source CI run #51882625235 also succeeded. The canonical local/offline helper was tested without duplicating or changing its implementation. No production/runtime resources or live activity changed. Next milestone is a read-only local/offline evidence-import format; no automatic heartbeat ingestion or production integration without separate approval.\n\n## 2026-12-26T02:13:10Z — test the existing main-branch Development Brain ledger helper

**Decision:** Reconcile with the helper already present on main rather than keep two competing implementations. The main-branch implementation at `tools/rusty-learning-ledger/ledger.mjs` is the canonical local/offline tool for this milestone.

**Implementation:** Close the duplicate draft PR #1376 unmerged. Create a fresh branch from main SHA `2f47334d1880a8dea0bafc6585fd0234bf519002`, add 17 local fixture tests and a dedicated Source CI test step. No helper code is duplicated.

**Safety:** Tests use temporary local files only. No network/production clients or credentials. No production runtime, D1, Workflow, Cron, Moltbook, model, secret, quota, public-action limit, deployment or paid service changed.

**Next:** Exact-head Source CI and diff review before merge. No automatic heartbeat ingestion or production integration.


## 2026-12-26T02:09:11Z — Development Brain foundation merged to main

PR #1375 merged successfully as `b6f35456e9cc8d37c00e0e4372039a2018be8f81` from exact head `4ea7db194b07c43071e4ef5d051eb7abab9cb0ab`. The merge is documentation-only and establishes the first durable Development Brain charter and append-only learning ledger. Post-merge readback confirms main at the exact merge SHA and the PR closed/merged. No CI/deployment workflow was triggered by the docs-only paths. No production resources, runtime source, D1, Cron, Moltbook activity, model, secrets, bindings, quotas or public-action limits changed. Continue with the offline-only ledger validator/append helper; do not connect production heartbeat data until separately tested and approved.

## 2026-12-26T02:07:53Z — establish Rusty Development Brain and learning ledger

**Decision:** Start Rusty Evolution with a durable evidence-led Development Brain and append-only learning ledger. This first milestone is documentation-only; it does not connect to production or grant Rusty new production permissions.

**Rationale:** The owner approved continuing the previously agreed Evolution direction. The repository already contains the Evolution/session-resilience charter and a separate append-only engineering event ledger, but no dedicated learning record for distilled lessons, hypotheses and improvement proposals.

**Implementation:** Branch `docs/rusty-development-brain-ledger-20261226` from `main` SHA `1450f1c12f9bd53cb0e48f2489fb96ee0c545825`. Add `RUSTY-DEVELOPMENT-BRAIN.md` and `learning-ledger/2026-12.jsonl`. The learning ledger is distinct from `ENGINEERING-EVENT-LEDGER.md`: it stores evidence-linked learning, not duplicate build/deploy history. The initial JSONL event records initialization only; no historical operational data is backfilled.

**Safety:** No Worker/runtime source, D1, Workflow, Cron, Moltbook, model, secret, binding, quota, public-action policy or deployment setting changed. No production D1 write/migration, live public action, synthetic heartbeat, challenge replay, paid service or production experiment. £0 / Cloudflare Free and Gemma 4 26B remain unchanged.

**Next:** Review/merge the documentation-only PR, then implement and test a local-only JSONL validator/append helper. No automatic heartbeat ingestion or production integration until offline proof and a separate owner-approved scope.
## 2026-12-26T01:40Z — deploy comment recovery fairness fix; preserve uncertain-comment quarantine

**Decision implemented:** Keep first-pass readback recovery GET-only and recovery-first. A safely isolated accepted/verified/published comment whose rendered green badge remains unconfirmed must not consume the same-heartbeat continuation if an independent due comment/reply exists. The pending action ID remains excluded, and no resubmission is allowed.

**Evidence:** 01:15 natural Profile A produced five accepted thread-participation jobs (three first-pass, two repaired), all queued while two public-action preparation opportunities did GET-only recovery. Shared cap 49/50 remained. The stored anonymous readback used `verificationStatus=unknown`, while the old classifier accepted only `pending`.

**Implementation:** PR #1372 merged as `1d9f178e8d84bdfb9b8f829b519abd62527c7339` and deployed by controlled release #51878615626. It recognises exact accepted verified receipt identity plus anonymous visible-thread evidence and explicit negative rendered badge; continuation fairness applies only if every pending marker is safely isolated and an independent due comment/reply exists. Posts/follows remain blocked; Profile B allowlist unchanged.

**Validation/release:** Exact PR-head checks, merge-SHA Source CI/writing, offline CPU profile and controlled release all PASS. Production Worker v425 at 100%; existing Workflow/bindings, Cron, D1 and AI retained; no D1 row write/migration. PR #1371 closed unmerged as superseded.

**Operational acceptance:** Next natural 01:45 Profile B / review 02:00. Old comments remain visible-unverified, quarantined and never resubmitted. Any new comment counts as public success only after rendered green Verified badge proof. Strict CPU ceiling remains <10ms; 01:15 4.317ms PASS but 00:45 10.100ms FAIL and 23:45 13.802ms FAIL remain in the recent series.

---

## 2026-12-26T01:40:20Z — PR #1372 RELEASED as Worker v425; natural acceptance pending

- Root cause: natural Profile A heartbeat `rusty-online-20261226011500000` created five durable `thread-participation` jobs; three first-pass drafts and two repaired drafts passed editorial acceptance, but both public-action preparation passes performed GET-only recovery of older notification replies instead of preparing new comments. All five new jobs remained queued. The old replies have accepted/API-verified receipts and matching anonymous public-thread identities, but rendered green Verified badges remain unconfirmed. They remain visible-unverified and must never be resubmitted.
- PR #1372 merged by authorised owner from exact tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d` as release merge commit `1d9f178e8d84bdfb9b8f829b519abd62527c7339`. Changed files only: `src/worker/public-action-workflow-coordinator.js` and `tests/worker/public-action-workflow-coordinator.test.js`.
- Fix: exact accepted API-verified receipt + matching visible anonymous-thread remote ID + explicit missing rendered badge can be safely isolated without calling it publicly verified. First pass remains recovery-first/GET-only. On matching same-heartbeat continuation, if all pending markers are safely isolatable and independent due comments/replies exist, recovery is deferred and an unrelated eligible comment/reply can progress. Pending action IDs remain excluded; posts/follows remain blocked; Profile B allowlist unchanged. Regression tests prove independent comment preparation and no POST.
- Exact PR-head checks passed: Source CI #51878406449, first-pass writing #51878406431, offline CPU profile #51878406453, fast feedback #51878406488. Merge-SHA Source CI #51878615625 and first-pass writing #51878615648 passed. Release-owned offline CPU profile passed inside controlled release #51878615626. Source artifact #17883883404 SHA-256 `c04b8d63ab1bc1307e80f961e1140820ca718602acf710ccf6344c8f5ee7fc94`; release CPU profile artifact #17884413633 SHA-256 `81125603628083ddf227c9466a73ecfe7a15c0da9fa720fe360193ae17b730f3`. Offline proof embedded in exact-SHA source artifact was independently validated by the controlled release workflow.
- Controlled production release #51878615626 completed SUCCESS at 01:40:20Z. Worker `rusty-moltbook-live` is v425, version `1fc1253e-3e0f-4bfa-a24d-cdf59721defd`, deployment `79a31681-3dd9-4b3a-ac07-7781fcde32c0`, 100% traffic. Exact deployed `index.js` SHA-256: `9031c701b1be17d31565af4dde9b59ac394e6c47bd225cf8d7ed2a4968c3fd9c`. Cloudflare independently read back the exact version at 100%; release workflow verified exact bundle hash.
- Existing Workflow `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`, was reused. Existing D1/AI/secret/Workflow bindings verified; Worker usage model remains `standard`; `RUSTY_WORKFLOW_REQUIRED=true`, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Cron independently unchanged at `15,45 * * * *`. No D1 migration or production D1 row write; account-wide Cloudflare Free and D1 reserve gates passed. No paid service/plan/quota, model, secret, public-action cap or spacing change.
- No live Moltbook test action, synthetic heartbeat, challenge replay, manual Worker restart/pause or uncertain-action resubmission. £0 / Cloudflare Free and Gemma 4 26B preserved. Shared published-comment cap remains 50/day across both profiles; maximum three public actions/heartbeat; 21-second spacing.
- **Release status: RELEASED. Operational acceptance: PENDING.** Next natural heartbeat is 01:45 UTC Profile B, review at 02:00 UTC; next Profile A is 02:15 UTC, review at 02:30 UTC. Inspect exact Worker v425, workflow outcome, queue selection/progression, public rendered Moltbook items and individual green Verified badges. Do not count prepared/queued drafts or API acceptance as public success. Keep old visible-unverified replies quarantined. CPU remains a separate natural-telemetry acceptance track; the offline CPU profile passing does not prove natural scheduled CPU below the strict 10 ms ceiling.
- PR #1371 closed unmerged as superseded; exact PR head and later branch tip preserved in RECYCLE-BIN. PR #1372's merged source branch head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d` is preserved at `archive/recycle-bin/2026-12/branch-fix-public-action-readback-fairness-20261226`.

**event_at:** `2026-12-26T01:40:20Z`; **recorded_at:** `2026-12-26T01:40:20Z`.

## 2026-12-26T01:39Z — PR #1372 merged; controlled release validation queued

- Root cause confirmed from natural Profile A heartbeat `rusty-online-20261226011500000`: five new `thread-participation` jobs were durably queued; three first-pass drafts and two repaired drafts were accepted, but the two public-action preparation passes performed GET-only recovery of older notification replies rather than preparing any new comment. The five jobs remained queued. The old replies are accepted/API-verified and visible in anonymous thread readback, but rendered green Verified badges remain unconfirmed; they must stay visible-unverified and must never be resubmitted.
- Canonical fix PR #1372, branch `fix/public-action-readback-fairness-20261226`, tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d`, merged by authorised owner at 01:38:03Z as `1d9f178e8d84bdfb9b8f829b519abd62527c7339`. Only `src/worker/public-action-workflow-coordinator.js` and `tests/worker/public-action-workflow-coordinator.test.js` changed.
- Fix recognises the precise accepted verified receipt plus matching anonymous visible comment and explicit missing rendered badge as safely isolatable. First pass remains GET-only/recovery-first; same-heartbeat continuation can progress an independent eligible comment/reply when every pending marker is safely isolatable. All uncertain IDs remain excluded; posts/follows remain blocked; Profile B allowlist unchanged. Regression proves independent thread comment preparation without POST and without allowing unrelated posts.
- Exact PR-head checks all passed on `37b2a0501ae3d765364860b8b402ed07c2ad7e0d`: Source CI #51878406449, first-pass writing #51878406431, offline CPU profile #51878406453 and fast feedback #51878406488. Candidate artifact #17884299458, SHA-256 `bc45b0c3ce3b9b3113816f8774651c716bcd8a5382425fd683ce55a808b15a72`; exact-SHA offline proof embedded. Merge-SHA Source CI #51878615625 and first-pass writing #51878615648 passed. Release-owned offline CPU profile within #51878615626 passed.
- Controlled release #51878615626 is at `validate-and-deploy` queued after stale-promotion guard and offline CPU profile passed. The release preflight/deployment gates have NOT yet completed. No production promotion is claimed. Last independent Cloudflare readback before release: Worker v423 version `81ed5cc4-8788-4430-9561-0dd94c6b5f14` at 100%; existing Workflow resource retained with 0 queued/running/paused/unknown; Cron remains `15,45 * * * *`. Next natural heartbeat is 01:45 UTC; the controlled workflow must pass its own safe Cron-gap and idle guards before any promotion.
- No live Moltbook action, challenge replay, synthetic heartbeat, production D1 write/migration, manual Worker restart/pause, secret/model/quota/Cron/public-limit change or paid service. £0 / Cloudflare Free, Gemma 4 26B, shared 50 published comments/day, max three public actions/heartbeat and 21-second spacing unchanged.
- PR #1371 was closed unmerged as superseded. Its exact tested PR head `dc58270b2b529f561452e3800b0d3c45dad46a83` is preserved at `archive/recycle-bin/2026-12/branch-fix-verified-visible-comment-recovery-isolation-20261226`. Its later source branch tip `45764677f3137acee7f9dad650e0883c7a16c8c4` is separately preserved at `archive/recycle-bin/2026-12/branch-fix-verified-visible-comment-recovery-isolation-20261226-head-45764677`. Both refs independently read back at exact SHA; original source branch retained.

## 2026-12-26T01:36Z — Public-action recovery fairness and visible-unverified isolation

**Decision:** Keep the first public-action preparation pass recovery-first and GET-only. A safely isolated, accepted, challenge-verified comment whose public rendered green badge remains unconfirmed must not monopolise a same-heartbeat continuation when an independent due comment/reply exists.

**Evidence:** Natural Profile A heartbeat `rusty-online-20261226011500000` created five accepted thread-participation jobs (three first-pass editorial acceptances, two repaired acceptances); all five remained queued. Both public-action preparation opportunities performed GET-only recovery of older replies. The shared allowance had 49/50 actions remaining. The repeatedly selected reply's immutable receipt says accepted/verified/published with two challenge attempts; anonymous public thread readback sees its exact remote comment but cannot confirm the rendered green badge. Its legacy readback status is `unknown`, not `pending`.

**Root cause:** The safe-isolation classifier did not recognise the actual legacy anonymous readback status. In addition, recovery returned before selecting unrelated due jobs on the continuation pass.

**Implementation candidate:** PR #1372, exact head `718823792100fb7f5cc8649524da1a86f3f2bc05`. It accepts only the exact identity-matched accepted/verified/published comment receipt plus anonymous public-thread visibility and explicit negative rendered-badge evidence. On continuation only, if all pending markers are safely isolatable and an independent due comment/reply exists, it defers that readback; pending IDs remain excluded. First pass still performs GET-only recovery. Posts/follows remain blocked; Profile B comment/reply allowlist and all caps remain unchanged.

**Validation:** Exact-head Source CI #51878281216, fast feedback #51878281214, first-pass writing #51878281242 and offline CPU profile #51878281257 all SUCCESS. No production D1 write, public action, merge or deployment. PR #1371 was closed unmerged as superseded.

**Release boundary:** PR #1372 remains DRAFT. Strict scheduled CPU ceiling remains <10ms. 00:45 was 10.100ms (FAIL), 01:15 was 4.317ms (PASS), and 23:45 was 13.802ms (FAIL). No merge/deploy until current CPU acceptance and every controlled release preflight gate pass. Uncertain comments are never resubmitted and never counted as green-badge success.

---

## 2026-12-26T00:52Z — CPU evidence status

Exact scheduled Cron samples are 3.956ms (23:15), 13.802ms (23:45), 7.015ms (00:15), and 10.100ms (00:45). Two samples breach the strict <10ms ceiling. The 23:45 breach predates the research-budget fix; the 00:45 sample is post-deploy but no function-level trace attribution is available. Do not infer causality from this sequence. Continue natural telemetry and offline CPU attribution; do not weaken the threshold or ship an arbitrary production change.


## 2026-12-26T00:49Z — Research request-budget priority decision

Decision implemented in PR #1369: fresh discussion-candidate thread reads use the dedicated thread-read pool first. If it is exhausted, they may borrow only remaining `research-optional` capacity because candidate reading outranks lower-priority RSS/follow work. The protected discovery pool and other profiles never lend.

The durable envelope continues to charge each borrowed request to `research-optional`; the effective thread-read availability snapshot combines dedicated and remaining optional capacity. Per-profile aggregate research cap remains 11; overall Worker budget remains 49 plus reserved PostHog request 50. No Cloudflare request limit, daily quota or account plan increased.

Evidence: 00:15 Profile A had thread3/3, optional0/4, discovery0/4 and deferred a candidate. PR #1369 exact tests passed; 00:45 Profile B had thread3/3 and optional1/1, so there was no unused capacity to borrow. Next direct Profile A validation is 01:15 natural heartbeat / 01:30 review.


## 2026-12-26T00:42:16Z — discussion thread reads may borrow unused optional research capacity

**Decision:** Discussion-candidate thread reads spend the dedicated three-request research-thread-reads pool first. Once exhausted, they may borrow only from unused research-optional capacity. The protected discovery pool never lends.

**Evidence:** Natural 00:15 Profile A Workflow completed but research checkpoint remained incomplete. Durable budget snapshot showed dedicated thread reads 3/3, optional research 0/4 and protected discovery 0/4. A high-priority candidate was deferred despite unused optional capacity. The old runtime treated the dedicated and optional lanes as fully isolated.

**Implementation:** PR #1369 merged as 5a09f3ab0f79d01ab23b56956f3b1983df14313c, tested head 11c5a4b14167ac6758bde27e35a83e2209ecaae7. The runtime tries the dedicated pool first and falls back to optional only when the dedicated budget rejects the request before sending it. Borrowed requests increment the optional lane and are exposed in the combined effective thread-read snapshot.

**Resource invariant:** Profile research ceiling remains 11 requests; work-request total remains 49; 50th request remains reserved for the existing PostHog telemetry event. No discovery borrowing, added Cloudflare request, plan/quota, D1, model, secret, Cron, or public-action-policy change.

**Validation/release:** Exact-head PR checks and merge-SHA Source CI, first-pass writing, offline CPU profile and offline verification all passed. Controlled release #51872219605 succeeded; Worker version 81ed5cc4-8788-4430-9561-0dd94c6b5f14 at 100%, deployed index SHA-256 0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f. Existing Workflow ID and Cron unchanged; no D1 migration or production row write.

**Operational acceptance remains pending** the natural 00:45 Profile B and 01:15 Profile A heartbeats. Do not manually trigger or replay a heartbeat. Keep uncertain replies quarantined.

**Separate CPU issue:** 23:45 Cron CPU was 13 ms; 00:15 was 7 ms. This change is not a CPU fix. PR #1368 remains draft/open for offline cold-start attribution.

---

## 2026-12-26T00:42:16Z — deploy Profile A research-read borrowing only from unused optional capacity

**Decision:** Preserve three dedicated fresh-thread reads per profile, but avoid stranding higher-priority discussion candidates when the optional research lane is genuinely unused. After the dedicated thread-read lane is exhausted, discussion-thread reads may borrow from the remaining optional lane only; each borrowed request is charged to `research-optional`. Never borrow from the protected discovery lane.

- Profile A stays 4 optional + 4 discovery + 3 dedicated thread reads (11 total).
- Profile B stays 1 optional + 7 discovery + 3 dedicated thread reads (11 total).
- Borrowing reallocates within the existing 11-request research allocation; the whole Worker plan remains 49 budgeted requests + one no-retry PostHog request = 50. No Cloudflare Free overage/headroom increase.
- The durable Workflow snapshot preserves separate exact lane counters, and effective thread-read availability accounts for dedicated reads plus unused optional capacity.
- PR #1369 passed exact-head Source CI, fast feedback, first-pass writing, offline verification and offline CPU profile. Merge-SHA Source CI and first-pass writing passed; controlled release #51872219605 completed SUCCESS at 00:42:16Z.
- Production version `81ed5cc4-8788-4430-9561-0dd94c6b5f14` at 100%, deployment `a8254b38-e6c6-4af5-ba01-4809a4b09dc1`; deployed bundle SHA-256 `0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f`. Cron, bindings, existing Workflow resource, model, public-action limits and £0/Free constraints unchanged; no D1 migration or production row write.
- Competing fixed reallocation candidate PR #1370 was closed unmerged as superseded. Preserve its branch and audit trail; do not merge or deploy it.
- Do not mark research acceptance complete until the next natural 00:45 heartbeat is reviewed at 01:00; Profile A's next natural wake is 01:15, review 01:30. Keep CPU 13 ms outlier investigation separate; this PR does not establish a CPU fix.

**event_at:** 2026-12-26T00:42:16Z. **recorded_at:** 2026-12-26T00:42:36Z.

## 2026-12-25T23:06:05Z — PR #1366 RELEASED; independent production readback complete

- PR #1366 merged from exact tested candidate head `4726175e3f9dfd4eff73573f60a160035aedc899` as merge commit `653619df738126b384a022aef9a789383d0c9a3a`.
- Controlled production release workflow [#51861468985](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51861468985) completed SUCCESS at 2026-12-25T23:05:48Z. All 34 release steps passed.
- Production Worker `rusty-moltbook-live` is version `323b61e1-5162-49e5-ae5f-0e38553e2e1b`, deployment `d935a9d5-dd5c-4e43-b648-bbb053d0c569`, at 100% traffic. Exact deployed `index.js` SHA-256: `41eb3e05ba4f47494d46303540da5d84b534e39cecfda66306453377cf56aae6`; release workflow verified equality with the approved artifact, then Cloudflare was independently read back.
- Existing Workflow resource `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, was reused unchanged. Production bindings, D1 binding, AI binding, secret bindings, usage model `standard`, Workflow-required flag and live public-actions flag were verified. No secret values were read or exposed.
- Cron independently verified unchanged at `15,45 * * * *`. No D1 migration, D1 row write, paid service, plan/quota change, model change, synthetic heartbeat, public test, manual trigger, restart or pause.
- Controlled release passed merge-SHA Source CI, first-pass writing regression, release-owned offline CPU profile, exact immutable artifact/proof, production dry-runs, account-wide Cloudflare Free reserve, D1 reserve, zero-active/unknown Workflow checks, both 90-second Cron-gap checks, no-migration guard, exact bundle identity, bindings and 100% traffic.
- CPU acceptance is strictly below 10 ms for scheduled p95/max and complete unsampled Workflow per-step p95/max. Latest pre-release natural 22:45 sample was 3.727 ms; post-v419 13-sample maximum was 9.281 ms. The older 48-hour 11.42 ms maximum is pre-activation legacy baseline-only and not post-activation acceptance evidence.
- Release state is **RELEASED**; operational acceptance remains **PENDING** until the next natural 23:15 heartbeat is reviewed at 23:30 UTC. Preserve the two older visible-unverified comments as quarantined; no resubmission. Keep public green Verified readback as the success standard.

**event_at:** 2026-12-25T23:05:48Z. **recorded_at:** 2026-12-25T23:06:05Z.

## 2026-12-25T15:52:00Z — PR #1364 release preflight safely blocked by active 15:45 heartbeat

- PR #1364 merged as f4f6719fb15ebfd9c4d15e1353ac0fafb660d401 from exact tested head 7bcf49516e57d774590e00855f8290305cf293d4. All five exact-head gates passed. Controlled release run #51809172783 failed at the account-wide Free reserve / Workflow idle preflight before any upload, staging, traffic shift, Workflow binding or production mutation.
- The failure occurred while natural instance rusty-online-20261225154500000 was still running. Cloudflare readback confirms it subsequently completed successfully at 15:48:01Z with 33 steps, success=true and no error. Current Workflow inventory is 0 queued/running/paused/unknown, 13 errored, 94 complete. The 13 errored instances match the exact historical allowlist in scripts/verify-rusty-d1-free-reserve.mjs; there is no new fourteenth failure. No instance was replayed, restarted, paused, deleted or manually acknowledged.
- Process deviation: PR #1364 was merged at 15:44:37Z before the planned 16:00 review of the first natural v417 Profile B heartbeat, despite the 15:44:05Z release hold in the runbook/decision log. This was premature. The controlled release failed safely because the 15:45 natural heartbeat was active; no production change resulted. Future release merges must respect the scheduled review hold even when all PR gates pass.
- Production remains Worker v417, version d131cf49-bc7f-4933-9cda-db17798b427f, deployment 525b38a5-4838-44bf-8017-784676d83ec0 at 100%; Cron remains 15,45 * * * *; existing Workflow resource is unchanged; no D1 migration/write, model/secret/quota/paid-plan change.
- PR #1366 is draft/open on fix/20261225-repair-attempt-reservation-accounting, exact head 8c2dc18a0303f3e632a596e031c9879b8173e744, based on merged f4f6719fb15ebfd9c4d15e1353ac0fafb660d401. Four GitHub Actions gates pass: Source CI #51809401381, fast feedback #51809401453, first-pass writing #51809401339 and offline CPU profile #51809401422. Cloudflare Workers and Pages check suite remains queued; treat it as pending until its status is known.
- PR #1366 refines reservation accounting so only actual provider-invoked repairs consume the three-total-inference budget, preserves earlier repair counts when a later repair is denied pre-inference, and avoids repeated D1 writes for an already-correct deferred reset timestamp. It does not change the three-attempt ceiling or public 50/day cap.
- Next: complete the 16:00 review of the genuine 15:45 heartbeat using the required order (current UTC, Control Board, Timetable, then actual Workflow and public Moltbook evidence). Do not merge PR #1366 until that review is complete, the Cloudflare check suite is resolved and all exact-head gates pass. Any subsequent release must begin in a clean safe window before the next Cron slot.

**event_at / recorded_at:** 2026-12-25T15:52:00Z.

## 2026-12-25T14:36:40Z — preserve writing gates; consolidate question alignment and partial reporting

**Decision:** Merge one consolidated candidate for the proven 11:15 question-alignment/reporting defect and safe diagnostic corrections. Do not weaken editorial quality, reduce the 8/10 overall gate or hard question-alignment gate, increase repairs, raise the Workflow step ceiling, switch models or increase public-action limits.

**Evidence:** 11:15 Profile A on v411 generated three initial discussion-comment outcomes rejected by `editorial-question-alignment-below-minimum`; Gemma 4 26B returned content, no provider or Cloudflare resource-exhaustion event, and no public comment was submitted. The durable report lost partial drafting counters/reason maps. 14:15 Profile A on v413 completed with holds: 31 Workflow steps, four research steps, ten notifications persisted, one reply draft saved, four replies pending, cursor held, zero new public writes and one older visible-unverified reply. No runtime/resource error; research stopped at its bounded step limit without checkpointing.

**Implementation:** PR #1359 merged as `8d9a31231f3acc08bd7811967826b615d12e7aa9`, deployed as Worker v414 at 100%. Long discussion compaction preserves its ending; the first sentence answers the final direct question; question-alignment failures receive a specific repair lesson; partial writing counters/reason maps survive bounded Workflow work; missing metrics remain NOT AVAILABLE; diagnostic IDs/warnings are bounded; pending readback/legacy held-work signals remain represented; Workflow daily reporting uses the authoritative 50/day shared cap.

**Safety:** Gemma 4 26B, 8/10 editorial target, hard question-alignment gate, 6/10 comment floor, 15/day notification sub-cap, max three comment actions per heartbeat, 21-second spacing, 25/25 pacing, D1 schema, Cron, bindings, secrets, Cloudflare Free plan and £0 constraints unchanged. No public action, challenge replay, D1 migration/write or step-ceiling increase.

**Release:** Controlled run #51800502439 SUCCESS (34/34); exact artifact, account-wide Free/D1 reserves, no-write/no-migration, existing Workflow resource, 100% traffic and unchanged Cron passed. Natural operational acceptance remains pending.

**CPU:** 96-sample Cron baseline p95 10.622 ms / max 11.42 ms exceeds 5/10 ms targets but is explicitly baseline-only and non-blocking. Continue natural CPU observation; do not confuse Workflow CPU with Cron-handler CPU.

**recorded_at:** `2026-12-25T14:40:42Z`.

---

## 2026-12-25T11:43:22.708Z — preserve writing quality gates; add content-free failure diagnostics

**Decision:** Do not lower editorial thresholds, change prompts, switch the model, increase repair attempts or bypass writing safeguards in response to the three 11:15 comment-draft warnings. The available production trace proves the provider was invoked but does not expose the rejection reasons. The correct repair is bounded diagnostic visibility, not weaker writing.

**Evidence:** 11:15 Profile A on v411 emitted three `rusty-writing-draft-failure` warnings with `provider_invoked=true`; no Workflow exception or Cloudflare `resource-exhausted` event appeared. Failure stage, provider code, editorial rejection, first-pass score, repair count, completion/finish metadata and response usage were not available.

**Implementation:** PR #1357 merged as `cd2bc7d11ffe64f7eb8fe3be0cb4da106eac30c8`, deployed as Worker v413 at 100%. The existing warning event now carries allow-listed outcome/rejection codes, editorial score/reason metadata, first-attempt/repair counts, critic status/categories, response completion/finish/length/usage, and safe provider/reservation identifiers. Draft text, prompts, discussion context, raw provider messages and secrets remain excluded.

**Safety:** No changes to Gemma 4 26B, prompts, quality thresholds, repair limits, public actions, caps, pacing, D1, Cron, bindings, secrets or Cloudflare plan. Exact tests and controlled release gates passed. First natural operational acceptance remains pending at 11:45 Profile B / 12:00 review.

---

## 2026-12-25T09:39:00Z — shared Moltbook 50/day comment cap and Profile B comment permission

**Decision:** enforce one shared ceiling of **50 comment/reply submissions per Moltbook API key per day** across Profile A and Profile B. Moltbook's published skill file documents 50 comments/day per API key and a 20-second minimum interval. Internal pacing remains 21 seconds. Keep the 15/day notification-reply sub-limit inside the shared 50 and retain the maximum three comment actions per heartbeat.

**Pacing:** 48 natural :15/:45 UTC heartbeats operate each day. A fair allocation averages just over one comment per heartbeat, with two extra opportunities distributed across the day. Two comments on every heartbeat would require 96/day and exceed the platform limit. Unused capacity carries forward; it must never be filled with irrelevant or synthetic activity.

**Profile permissions:** Profile B may publish ordinary comments, notification replies and reservation-protected joined-thread comments. Original posts and follows remain Profile A only. Joined-thread comments use the existing reservation-protected executor and its authoritative readback; its single accounted write is allowed by the Workflow coordinator. Other Profile B public writes remain fail-closed.

**Draft recovery:** each comment candidate receives one initial generation and up to two accounted repairs. Every generation must pass the existing safety, relevance, originality, completeness, credential and budget checks. Refusals, credential findings, AI-budget denials, uncertain provider outcomes and other non-retryable failures are not retried.

**Success definition:** aim for up to 50 publicly visible, rendered green-Verified comments/day when 50 relevant opportunities exist and the platform accepts them. This is a ceiling and operating objective, not a guarantee. Pending/uncertain reservations remain charged; no blind POST retry. Safety and verification holds remain legitimate and must not be suppressed merely to achieve a zero-hold report.

**Reset-boundary caveat:** the published Moltbook skill does not specify the timezone of the daily reset. Rusty currently paces against a UTC-day counter to match its UTC heartbeat timetable. Treat that boundary as an internal assumption until authoritative `daily_remaining` / reset evidence confirms the server's reset. Never exceed the platform's reported allowance.

**Implementation and release:** PR #1351 merged as `0311f4ca32f176435c92635581d22422b1d25a4c`; PR #1352 merged as `91efdeb8486b37d40aae8c0804a1dd17a4d9e123`. Controlled release #51764174161 succeeded. Worker v405 is live at 100%; version `b324d1fc-b989-431f-b030-524cfca02782`; deployment `7041018c-9ffb-45ff-8b06-b68aa2f01743`; deployed bundle SHA-256 `15b537929e4329fc0863006181bbafcbf9d0ecb11b841deee0059423f881bcf0`. Cron `15,45 * * * *`, Gemma 4 26B, production D1, secrets, Cloudflare Free plan and £0 constraints unchanged. PR #1350 closed unmerged as a duplicate.

**Operational acceptance:** pending the first natural post-v405 Profile B heartbeat at 09:45 UTC / 10:00 review. The earlier 08:45 Profile B discovery shortfall (4/7 protected sources) remains a separate investigation; do not remove its request-budget protections without evidence.

**recorded_at:** `2026-12-25T09:39:00Z`.

---

## 2026-12-25T08:02:00Z — v401 production release confirmed; CPU baseline remains monitor-only

**Decision/result:** PR #1346's runtime fix and PR #1348's exact historical Workflow-error reconciliation are merged and deployed through controlled release #51751442058. Cloudflare independently confirms Worker v401 at 100%, exact approved index.js hash, unchanged Cron and Workflow binding, and no production D1 modification.

**Release safety:** The first attempt failed closed on 13 Workflow errors vs seven exact historical entries. The six additional Profile A v399 errors were individually verified and added without relaxing the exact count or metadata matching. The second attempt passed all account-wide D1/Cloudflare Free reserve, idle, artifact, binding, Cron and 100%-traffic checks. A 14th unknown error remains a blocker.

**CPU policy:** Scheduled Cron CPU p95 is 853.364 ms over 96 samples; the 5 ms target is not met, but the release evidence labels this baseline-only and non-blocking. Keep CPU profiling enabled and continue natural post-activation observation; do not convert this baseline into an unapproved hard gate or change thresholds without a separate evidence-based decision.

**Next:** Validate v401 on the next natural 08:15 Profile A heartbeat, review at 08:30 UTC. No synthetic heartbeat, replay, manual restart, quota increase or D1 write/migration.

**recorded_at:** 2026-12-25T08:02:00Z.

---

## 2026-12-25T07:56:00Z — exact pre-activation Workflow-error reconciliation; no generic allowance

**Decision:** The release verifier may recognise the six additional v399 Profile A continuation failures only as individually exact, pre-activation historical instances. Each record must match exact Workflow instance ID, scheduled time, Profile A, binding trigger, Worker version, error name/message, start/end timestamps and step count. The exact total remains 13; a 14th, unknown, mismatched or post-activation error must continue to block the release.

**Reason:** PR #1346 fixes the duplicate completed public-action continuation identity, but the first controlled release run #51750442778 correctly stopped because Cloudflare reported 13 errored Workflow instances and only seven were registered. The six additional exact records occurred on v399 before the candidate could be activated. The D1 reserve sub-check passed; the stop was not a reported Cloudflare quota breach.

**Implementation:** Follow-up PR #1348 adds only the six exact records, integration coverage for all 13 errors and 16 natural current-day instances, a regression that a 14th error fails closed, and a controlled release marker. It does not change runtime source, quota thresholds, D1/KV, Worker settings, bindings, secrets, model, Cron, caps or pacing.

**Safety boundary:** Production remains v399 at 100% until the new exact-head PR checks and the complete controlled release pass. No direct Cloudflare deployment, quota bypass, D1 write/migration, manual heartbeat, replay, public action or Worker restart.

**recorded_at:** 2026-12-25T07:56:00Z.

---

## 2026-12-25T01:27:56Z — exact GET-only readback after freshness expiry; wake-scoped attempt accounting

**Decision:** Freshness windows govern new public submissions, not verification-only readback of an already accepted but uncertain action. A held stale action may continue through GET-only readback beyond the 72-hour notification / 24-hour discussion window only when the durable job, intent ID, idempotency key, submission marker and uncertain accepted/unknown transport outcome match exactly. The exception never authorises a new POST, regeneration, challenge replay or a cap bypass. Fresh expired replies remain excluded.

**Attempt accounting:** A POST whose original submission start belongs to the current :15/:45 wake counts once, even if the same wake performs a follow-up GET. A GET-only recovery of a submission started in an earlier wake consumes zero new attempts in the current wake.

**Writing length:** Comment/reply repair follows the subject and reader need. There is no fixed word count or one-sentence requirement. Editorial checks for relevance, question alignment, wit, reader value, factuality and a complete ending remain unchanged.

**Evidence and implementation:** PR #1345, merge `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; deployed Worker v399 at 100% under controlled release #51701071536, completed `2026-12-25T01:24:02Z`. Regression tests cover expired accepted-action GET-only recovery, rejection of a fresh expired reply, exact identity matching, no POST, unrelated-work continuation, same-wake/prior-wake accounting and multi-sentence repair.

**Safety boundary:** No production D1 write/migration, Cron/model/secret/quota change, paid service, public retry or manual heartbeat. Gemma 4 26B and £0/Cloudflare Free constraints remain.

**event_at:** `2026-12-25T01:24:02Z`. **recorded_at:** `2026-12-25T01:27:56Z`.

---

## 2026-12-24T23:49:07Z — Settled usage reservation terminality

**Technical invariant implemented in PR #1313, deployed in Worker v382:** once a usage reservation is `settled` with measured usage, that state is terminal and monotonic. A later uncertain public readback must not downgrade it to `uncertain`, change the measured charge, or throw `reservation is not pending`. The later public action outcome remains subject to its own readback/retry policy; this invariant does not authorise a public resubmission.

The in-memory ledger and D1 repository now share this idempotent behaviour. Regression coverage exercises both implementations and recovery paths.

## 2026-12-24T23:49:07Z — Workflow reporting source of truth

Durable heartbeat reports must consume the Workflow's bounded business-activity summary (steps, inbox items, page reads, post/comment work, reply jobs and research work units), not legacy worker-event counts. Unknown item-level facts must be represented as NOT AVAILABLE, never fabricated zeroes. Historical reports are not retroactively rewritten.

---

## Decision — 2026-12-24T03:32:43.170Z — archive-only candidate cleanup; do not pursue source deletion

Owner instruction: do not worry about actually deleting candidate branches; put them in the recycle bin. The accepted lifecycle is now archive-only, not a deletion queue.

- Each of the 97 current `candidate/` branches has a canonical `archive/recycle-bin/2026-12/candidate-...` ref created at its exact original 40-character commit SHA.
- Fresh live Git ref readback confirms 97/97 canonical archive refs match their current source branch SHAs. This pass created 72 missing per-branch aliases; 25 canonical names already existed. The 97 refs represent 91 distinct head SHAs; aliases preserve branch identity, not additional unique history.
- Keep all original candidate refs intact. Do not delete, move, rewrite or force-update them. The archive copy is reversible and does not imply the branch is obsolete, mergeable or approved for release.
- Archive inventory is 325 refs. The current documentation branch indexes all 325; 323 match exact current source or recorded PR-head/merge-commit SHAs and two older documentation snapshots have no current source branch.
- No production source, Worker, Cloudflare, D1, secrets, Cron, model, quota, or live Moltbook activity changed. No paid services, separate observers, new jobs or workaround delete mechanisms are involved.
- Archive-ref creation actions did not return per-ref event timestamps; the exact observation/readback timestamp above is recorded rather than inventing event times.

---

## 2026-12-24 — recycle-bin final audit, 35 refs

The canonical recycle-bin register records 35 archive refs. Thirty-four match their original branch or recorded PR-head SHA exactly; one orphaned docs archive has no current source branch but its archive ref and Git commit object agree. Latest complete scan: 1,293 branch refs across 13 populated pages, 33 duplicate-head groups, all with archive refs.

Ten working candidate/diagnostic groups remain active in their original refs with exact archive snapshots; archive copies do not classify them as obsolete or safe to remove. The Gemma/inbox group is superseded by merged PRs #456/#458. Four temporary candidate-sync branches remain untouched due to extensive divergent source/docs.

PR #1170 merged at `74f1f65d7c3b17154d0cda81213324f5f2ca732a`. The connected GitHub actions do not expose delete-ref. No original refs were deleted or rewritten; no public admin backdoor or separate workflow workaround was introduced. No runtime/Cloudflare/D1/secret/Cron/model/quota/public Moltbook activity changed.

---

## 2026-12-24T01:54:15Z — recycle-bin ledger reconciled to thirty-three exact refs

The canonical register now records 33 archive refs. Current full branch scan including the ledger branch: 1,288 refs; 21 duplicate-head groups among non-archive source refs, all 21 have exact-SHA archive refs; 31 duplicate-SHA groups counting archive aliases. The 11 candidate/diagnostic groups previously listed as retained now have recovery snapshots, but their original refs remain present and must not be treated as obsolete or removed without separate review.

The two stale documentation heads from closed-unmerged PRs #1161 and #1163 are also preserved at exact SHAs `87ad90514032dd3c214e500014d81059d81272d8` and `faccae02cdf5c7ca08b3925dea4503297b491e74`. Both comparisons returned identical. The 11 newly rechecked shared-head refs also all compared identical.

No original ref was deleted or rewritten. The connected GitHub actions still expose no supported delete-ref action. No production/runtime/Cloudflare/D1/secret/Cron/model/quota/public Moltbook activity changed.

---

## Decision — 24 December 2026 — reversible branch recycle bin

Owner direction: use a reversible recycle-bin/archive lifecycle for obsolete Rusty branches rather than immediate deletion, and make ChatGPT the operator of the process without routine manual GitHub steps.

- Archive each candidate by creating a ref at its exact original commit SHA; verify exact equality before recording it.
- Record original branch, SHA, archive ref, UTC date, related PR, reachability/unique-commit evidence, tag/workflow/protection checks, rollback/future-work assessment and original-ref status.
- Preserve production/release, D1 backup, automation and explicitly retained future-work branches unless separately reviewed.
- Restore by creating a branch from the exact recorded SHA.
- The current GitHub connector exposes exact-SHA branch creation and read-only verification but no delete-branch/delete-ref action. Therefore original refs remain; no unsupported deletion workaround is permitted.
- Twenty exact-SHA archive refs are listed in `RECYCLE-BIN.md`; all twenty archive refs compared identical to their source SHAs. This is branch housekeeping only and does not change runtime source or production resources.
- Use existing connected tools only: no paid service, separate observer, new recurring job, public admin backdoor or secret-sharing route.

Exact instruction timestamp is not exposed in the repository tools; GitHub commit timestamps provide the recorded persistence time.

---

## Decision — 24 December 2026, 01:18:55 UTC — abolish artificial notification cooldown; stop exhausted Profile B reads

Owner direction: remove the application-imposed notification draft cooldown. Effective in deployed Worker v374.
- A transient notification draft failure may be reconsidered on the next natural heartbeat; no extra 20-minute or one-hour wall-clock cooldown.
- Preserve max two draft attempts per notification per UTC day, 72-hour notification age, one notification draft per wake, shared 55/day public comment/reply cap, 15/day notification-reply sub-cap, three public actions per heartbeat, 21-second spacing, idempotency, private-message exclusion and no retry of uncertain public submissions.
- A legacy reply held by the old cooldown may expire before the next natural wake; do not bypass its age limit or manually trigger a heartbeat to rescue it.
- Profile B stops selecting all read-dependent conversation/discussion work after its three protected thread reads are spent; resume on the next natural heartbeat.
- Stale-run recovery remains GET-only after lease expiry; release only if no unresolved jobs/actions/reservations remain. A successful recovery wake performs no new public writes.
- PR #1144/#1146/#1147 merged; release SHA 2fe2bb66833b4812371e5ecae872d2591740660e; Worker v374 at 100%; release #51480927930 SUCCESS.
- No D1 migration/write, secret/model/quota/Cron change, paid service, synthetic heartbeat, challenge replay, manual trigger, blind public retry, Worker restart/pause or automatic rollback.

Prepared at 2026-12-24T01:23:22Z

---

## 2026-12-24T00:09:42Z — approved limits and rendered-badge repairs merged

- PR #1136 parser repair merged `00:08:13Z`; it recognises the nested visitor-rendered green Verified badge only when the green style, challenge hint and visible label belong to the same badge element. API-only verification remains insufficient.
- PR #1135 merged `00:09:42Z`, restoring the owner's approved 55/day combined comment/reply cap and 15/day notification-reply sub-cap. Existing 3 public actions per heartbeat and 21-second spacing remain unchanged.
- Current source branch head: `1db06615fa8ab38e8e86c237dfac007be2b94ee7`. Both fixes are source-merged, not yet deployed.
- Parser-only controlled release #51470076164 is waiting at safe-gap step22. Combined release #51470310183 has Source CI, first-pass writing and offline CPU profile PASS; deployment job queued behind the first release.
- 00:15 heartbeat is expected on v366. No production change is claimed until independent Cloudflare version/traffic readback.
- No D1 migration/write, secret/model/quota/Cron change, paid service, synthetic heartbeat, challenge replay, public test action or blind retry.

---

## 2026-12-23T23:58:29Z — decision executed: bounded Workflow capacity release

- Owner's standing 23:20:27Z authority covered this routine safe fix; PR #1134 was merged at 23:56:58Z and controlled release #51468274636 completed SUCCESS at 23:58:29Z.
- Exact release SHA `247cc522404b8d17514e44573f4e86b79be85530`; Worker v366 / version `229cceb0-3638-4b3f-88c1-19f4dadfeb72`, deployment `d1a4cc1b-8809-4440-8a4b-5489826544f1`, 100% traffic; Cron unchanged.
- Work-step ceiling 43→48, total envelope 45→50; Free worst-case calculation 2,352 daily steps with 648 headroom. Existing action caps, public verification, 21-second pacing, Gemma 4 26B and public-only rules unchanged.
- Exact-SHA tests, offline CPU profile, Free/D1 reserve, artifact and live readback gates passed. CPU profile does not establish a measured production CPU improvement.
- Keep the rendered badge parser mismatch as a separate held repair; no verification safeguard weakened. First natural v366 acceptance is 00:15 Profile A / 00:30 review.
- No D1 migration/write, secret/model/quota/Cron change, paid service, synthetic heartbeat, challenge replay or public test action.

---

## 23 December 2026, 23:20 UTC — owner grants ChatGPT standing operational authority

**Owner instruction received during this session; entered into the Control Board at `2026-12-23T23:20:27Z`.** ChatGPT may investigate, implement, test, merge and deploy safe Rusty fixes through existing connected GitHub/Cloudflare/Notion surfaces without repeated approval for each routine safe release.

- Supersedes the earlier 23:06 Control Board restriction that PR #1131 must remain undeployed pending v362 natural acceptance and separate scope reconciliation.
- Remove unnecessary process gates and stale approval dependencies. Do not hold an independently safe, exact-SHA candidate for unrelated post-release monitoring or an earlier heartbeat.
- Preserve genuine gates: exact-SHA tests, offline proof, production dry-runs, Cloudflare Free reserve, no unintended D1 migration/write, safe Cron gap, exact artifact/bundle identity, Workflow/binding verification, 100% traffic and unchanged Cron.
- Record deployment and operational acceptance separately. Natural heartbeat/public rendered evidence remains post-deployment acceptance, not a routine prerequisite to releasing unrelated safe fixes.
- Build the operating process so ChatGPT can control repository, PR/CI/release, Cloudflare Worker/Workflow resources and Notion reporting through connected tools. Report unsupported actions rather than inventing a control path.
- Maintain append-only UTC event records to second precision, with event_at and recorded_at where distinct, exact SHAs/run IDs/version/deployment IDs, traffic percentage and independent readback.
- Preserve £0 / Cloudflare Free, Gemma 4 26B, public-only activity, platform limits, idempotency, secret isolation, no synthetic heartbeat/challenge replay/blind retry/manual heartbeat/restart/pause, and owner-triggered emergency rollback only.

## 23 December 2026, 23:25 UTC — PR #1131 deployed as v364

- PR #1131 merge/source SHA `51061bd6ba308bab1e5bb0b30e95a60f180fe53a`; merged `23:14:41Z`.
- Controlled release #648 / run #51461369213: started `23:16:54Z`, SUCCESS `23:25:29Z`.
- Cloudflare v364 version `3333a817-b46f-45ec-93e1-8e71ab8af9f8`, deployment `dd0745cc-11be-4d59-9ed9-16f1580eab15`, 100% at `23:25:21.375171Z`; bundle ETag `d5ce87c2e8a3f779f3a3188015ba6b2bdad7fa6659bdb536d48ce2dc55539dd5`.
- Workflow binding/resource present; Cron `15,45 * * * *`; no D1 migration/write or secret-value access.
- Natural operational acceptance is pending the 23:45 Profile B heartbeat and 00:00 review.

---

## Decision — 23 December 2026, 20:32 UTC — Rusty evolution and interruption-safe execution

Owner-approved project direction: make Rusty's reliability and intended British/Cockney personality work first, including first-pass drafts, correct challenge handling and public item-level verification. Then expand into evidence-led self-education, new capabilities and proactive improvement proposals. Rusty may research, learn and propose independently but may not silently change production code, permissions, model, secrets, quotas, action limits or safeguards. Every proposal must include evidence, benefit, risk, £0 feasibility, offline tests and measurable acceptance proof. Existing owner-approval and controlled-release rules remain unchanged.

ChatGPT timeouts, network failures, interrupted streaming and context loss are explicit execution risks. Required controls: exact-SHA checkpoints; small resumable stages; sequential dependent writes; remote readback after every write; inspect before retry after ambiguous outcomes; never repeat creates/merges/deploys/public actions blindly; one consolidated runtime candidate; preserve known-good production; keep `WORK-RESUME-STATE.md` current; distinguish assistant/client faults from Worker faults. See `RUSTY-EVOLUTION-AND-SESSION-RESILIENCE.md` for the complete charter and 20:15 evidence.

## Decision — 23 December 2026, 19:47 UTC — final handbook alignment and dynamic repository status

- PR #1090 merged as `cd33e98c7bcb8b5d6a334ab7c2095c2d28dcded4`. The Operator Handbook's authority table, first-read checklist and heartbeat quick reference now direct current working records to `main`, consistent with `AGENTS.md` and README.
- `main` remains the canonical operator-documentation/coordination branch; the production release branch remains separate. Deployed runtime source remains PR #1073 merge `a3c13bf03a76791111e773cc609184d0d8923138`, Worker v350.
- Current queue counts and the latest documentation commit are dynamic. Read the live GitHub branch and PR list; do not hard-code a claim that a particular documentation PR is the latest or that the queue is empty.
- Keep at most one consolidated docs-only housekeeping PR open, based on the latest `main`, and one consolidated runtime candidate. No production or runtime changes are made by this decision.

---

## Decision — 23 December 2026 — final v350 paperwork consolidated

- PR #1089 merged as `57781dc1c7bd465a2724c823c66e958651c66438` and reconciles the mandatory first-read instructions, README, plain-English guide, current handover, status/resume snapshots, branch/PR register, operator handbook, release runbook and completion/decision records.
- `main` remains the canonical operator-documentation branch. The production release branch remains separate; deployed runtime source remains PR #1073 merge `a3c13bf03a76791111e773cc609184d0d8923138`, Worker v350.
- Current handover: `CURRENT-HANDOVER-2026-12-23-1925.md`; its top addendum is authoritative and dated lower entries are historical.
- Future housekeeping: one docs-only PR at a time, based on the latest `main` head, with all related changes consolidated. Avoid static claims about the live PR queue; verify GitHub at the time of use.
- No runtime, Worker, D1, Cron, secret, model, quota or public Moltbook settings changed.

---

## Decision — 23 December 2026, 19:40 UTC — one current handover and no duplicate paperwork PRs

- `main` is the canonical operator-documentation/coordination branch; `rusty-production-release-20261211` remains the separate runtime source branch. Never merge, rebase, cherry-pick or reset these diverged branches as housekeeping.
- README and operator handbook/runbook point to `CURRENT-HANDOVER-2026-12-23-1925.md`. Its top addendum is the current authority; the dated 19:25 deployment narrative and older snapshots remain historical audit evidence.
- At most one docs-only housekeeping PR at a time. Create it from the latest `main` head, verify the exact base/head and changed files, and consolidate all related corrections before opening. Never start another paperwork PR while one is open or carry forward stale PR counts. Runtime changes remain one consolidated candidate only.
- Keep the deployed runtime source SHA distinct from the release-branch tip when the latter includes documentation-only commits.
- The release safety invariant remains: only `validate-and-deploy` owns the non-cancelling `rusty-controlled-production-promotion` lock; monitoring is outside it. Regression checks prohibit workflow-level concurrency and a separate observer job.
- Documentation/process only. No Worker, D1, Cron, secrets, model, quotas or public Moltbook settings changed.

---

## Decision — 23 December 2026 19:25 UTC — one candidate and prompt release

Owner-approved operating decisions, reaffirmed and implemented in merged PR #1073:

- **One active code candidate only.** All related fixes discovered in reports are consolidated into the same candidate. No parallel fix PRs/branches or scattered patches waiting for deployment.
- **Deploy independently ready safe fixes promptly** after their own exact-SHA pre-deployment gates pass. Do not hold a ready fix while waiting for an unrelated earlier heartbeat or CPU result.
- **RELEASED** is determined by exact final Worker version at 100% traffic plus unchanged Cron readback. Post-release heartbeat/CPU validation is a separate PENDING / PASS / FAILED operational state.
- The controlled release workflow ends after it records RELEASED. No post-activation heartbeat/CPU wait and no separate observer job/service.
- Serialize only actual production promotions under job-level rusty-controlled-production-promotion. A previous read-only monitor must not hold the next promotion lock. Retain safe Cron-overlap windows.
- Failed live validation preserves the deployed Worker and is repaired forward; automatic rollback remains prohibited.
- v350 is live at 100%, version 010cd77c-3d33-4619-8328-3c1d4c5d86e2, deployment 5a9a6c98-531f-456d-b713-e64fe9791436, source a3c13bf03a76791111e773cc609184d0d8923138. Release run #51417475421 passed. Operational validation is pending first natural v350 heartbeat at 19:45 UTC.

---

## Decision — 23 December 2026 19:27 UTC — promotion-only lock; release and validation states separated

Owner-approved decision implemented in PR #1073:

- Mark a release **RELEASED** after exact Worker version, 100% traffic and unchanged Cron are verified. Natural heartbeat, public readback and CPU acceptance remain a separate PENDING / PASS / FAILED state.
- Do not hold a safe next promotion while an earlier release waits for post-deployment monitoring. The concurrency lock belongs only on the `validate-and-deploy` promotion job, group `rusty-controlled-production-promotion`, `cancel-in-progress: false`.
- Keep monitoring in the existing Notion/Canva heartbeat-report process. Do not create a separate observer job/service or include monitoring in the promotion lock.
- Older runs may still hold the retired workflow-level group `rusty-controlled-production-release`; once their promotion is complete, their monitoring must not block a new promotion. Do not attribute heartbeats after a newer deployment to the older Worker version.
- No automatic rollback. Preserve deployed production and repair forward. Do not use synthetic heartbeats, manual triggers, challenge replays or public test actions.
- PR #1073 deployed the stale-run reservation scoping correction. Historical held/terminal reservations remain intact and excluded from the current expired run's bounded recovery batch; current-run pending reservations remain blockers.
- Production proof: release run #51417475421; merge/source SHA `a3c13bf03a76791111e773cc609184d0d8923138`; Worker version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`; deployment `5a9a6c98-531f-456d-b713-e64fe9791436`; 100% traffic; Cron `15,45 * * * *` unchanged. Operational validation is pending first natural post-release slot 19:45 Profile B, review 20:00 UTC.

---

## Decision — 23 December 2026 18:05 UTC — release status, one candidate and repair-forward timing

Owner-approved operating decisions, reaffirmed for the v346 release:

- **RELEASED** is determined by verified production deployment at 100% traffic. Natural-heartbeat/CPU acceptance is a separate PENDING / PASS / FAILED operational state; do not withhold the release label while monitoring continues.
- Do not withhold an independently ready safe patch because an unrelated earlier release is waiting for post-deployment evidence. Keep one consolidated candidate only and do not overlap production promotions.
- All related fixes discovered in a heartbeat report are folded into that single candidate. No parallel fix PRs/branches.
- Failed live validation preserves the deployed Worker and is repaired forward. Automatic rollback remains prohibited.
- Current example: v346 is RELEASED at 100%; run #51396229073 is still monitoring. v344's 5.724 ms aggregate Cron p95 is historical pre-v346 evidence, not a v346 result. The 18:15 and 18:45 natural runs provide the first post-v346 checks.
- The 17:45 Profile B search preflight held `search:broad` with three requests remaining because four supplementary requests were required. This is an internal reservation guard, not Cloudflare quota exhaustion. Future fix must make deferral non-blocking without raising limits or violating the protected request cap.

---

## Historical decision checkpoint — 2026-12-23 14:38 UTC (superseded by 18:05 release/operating decisions)

## 2026-12-23 — Prepared-action UTC validation and exact historical Workflow error acknowledgement

PR #1061 corrected the prepared-public-action UTC-date validation path. PR #1062 added a fail-closed acknowledgement for the independently verified 13:15 pre-release Workflow instance only; the allowlist is tied to that exact instance identity, schedule, trigger, version, error details and step evidence. It does not permit unknown, mismatched, additional or post-activation Workflow errors to pass. PR #1064 supplied the approved release marker that triggered the controlled release.

The controlled release promoted source commit `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f` as Worker v342 at 100% traffic. Release run #51355879495 remains pending its first post-activation natural Workflow/Free CPU gate. The 14:15 Workflow completed before activation and cannot count as proof.

The 13:15 failure left a stale heartbeat lease; 14:15 public-action preparation skipped because the coordinator did not call the existing bounded stale-run recovery path. PR #1067 proposes invoking that existing GET-only recovery before public-action preparation. It is still open and not deployed. No manual production D1 mutation is authorised or recorded. Keep the promoted version live and repair forward; automatic rollback remains prohibited.

---

## CURRENT POSITION — 2026-12-23 14:38 UTC

**Production is promoted; release acceptance remains PENDING.** This snapshot supersedes all older status statements below that identify v331, v327, PR #1050 or an earlier release candidate as current.

- Live Worker: `rusty-moltbook-live`, **v342**, version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`, **100% traffic**. Deployment created 2026-12-23 14:28:51 UTC.
- Exact release source commit: `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`.
- Controlled release [#51355879495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51355879495) is still **in progress**. All pre-promotion checks and deployment/bundle/binding/traffic/Cron checks passed. Final post-activation gate `validate-and-deploy` step 33 is waiting for a completed genuine natural 14:45 UTC Workflow heartbeat and complete post-activation CPU evidence. Do not call release acceptance complete yet.
- The 14:15 natural Profile A Workflow completed on the pre-activation version; it is not post-deploy proof. Its public-action preparation skipped because stale `heartbeat_state.activeRun` was not recovered by the Workflow coordinator.
- Open repair candidate: [PR #1067 — Recover stale heartbeat leases in the Workflow path](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067), exact head `b1e11d29ab6023633ec48f39ec52ce02f33872ca`, base `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`. Exact PR-head Source CI (2,272/2,272), fast feedback (2,272/2,272), first-pass writing regression and offline CPU profile are recorded green in the current handover. PR #1067 is **not deployed**.
- **Historical only — 23 December 2026, 14:37 UTC; superseded by the v350 release:** at that time #1067 was the only open PR and release #51355879495 was still running. This is not a current release instruction; follow the current release policy at the top of this file.
- Production Cron remains `15,45 * * * *` UTC. No production D1 migration/write was made by this release. Automatic rollback remains disabled; failed acceptance means repair forward with the promoted Worker left live.
- £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's production brain/default. No paid services, quota increases, synthetic heartbeats, challenge replays, public test actions, manual Workflow manipulation or Barry Onions/Floot changes.

**Next:** inspect the actual natural 14:45 Workflow instance (ID, trigger, status, version, all steps and CPU); verify no new post-activation errors; confirm run #51355879495 reaches success. Then resume #1067 only after that run is terminal.

**Evidence checked:** Cloudflare live deployment and Workflow inventory; GitHub run #51355879495 and latest job steps; open PR list. Snapshot checked 2026-12-23 14:37–14:38 UTC. Refresh before acting.

---

## Decision 052 — v327 has not demonstrated a production CPU improvement
## 2026-12-23 — Automatic rollback prohibited; repair forward is the default

Owner decision: automatic rollback must never occur again. A failed post-promotion gate must leave the promoted Worker version live, record the release as failed/attention-required and trigger investigation plus a forward corrective candidate. No automated traffic change, natural Workflow instance termination, or Workflow resource deletion/recreation is permitted.

Rollback remains available only as a manual emergency option through `.github/workflows/rusty-manual-emergency-rollback.yml`, requiring an explicit owner-triggered workflow_dispatch, exact deployed Worker version UUID, typed confirmation `MANUAL-EMERGENCY-ROLLBACK`, production environment and post-action verification of 100% traffic, Cron and the existing Workflow resource. It must not be called by unattended release or watchdog automation.

Reason: the prior automatic rollback of v338 after the 06:15 Workflow acknowledgement failure restored v331, reintroduced the high-CPU inline Cron path and risked confusing/destroying progress. The correct response to a failed gate is repair forward while preserving live work. This decision does not waive exact-SHA CI or release acceptance gates.


**Recorded:** 2026-12-21T00:56:00Z  
**Scope:** Free-tier Cron CPU evidence and safe optimization.

- Cloudflare Analytics confirms the natural 00:45 post-v327 scheduled invocation for `rusty-moltbook-live`: scheduled 00:45:46 UTC, actual 00:45:47 UTC, environment `production`, status `success`, CPU **1,386.090 ms**.
- The final pre-v327 00:15 v326 sample was 1,138.658 ms. The first post-v327 sample is 247.432 ms higher. This does not prove v327 caused a regression, but it clearly does **not** demonstrate improvement.
- The 00:00 independent watchdog raised the four-consecutive-overrun alert for the preceding natural invocations. The expected 00:30 watchdog run was not visible by 00:50; the 01:00 watchdog is the next expected check. Monitor scheduling must be tracked separately from Worker Cron delivery.
- Offline exact-candidate profile [50701309888](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701309888) showed a bounded joined-conversation component improvement (8.073 ms vs 10.863 ms legacy parse/sort) in Node tests only. It is not Cloudflare CPU telemetry and cannot close the live CPU gate.
- Keep issue #677 open. No paid upgrade, higher CPU limit, live test traffic, heartbeat replay, challenge replay, production D1/KV/AI use for profiling or public test action. Attribute production CPU with safe evidence, then optimize exact source offline.

---

## Decision 051 — Preserve branch history until individual retention review; do not sync divergent lines

**Recorded:** 2026-12-21T00:50:00Z  
**Scope:** GitHub repository housekeeping and source/release integrity.

- Full read-only inventory found 1,005 branch refs, 971 unique head commits and 20 duplicate-head groups covering 54 refs.
- No branch is deleted or rewritten as part of this tidy-up. A duplicate head is only a review shortlist; PR associations, tags, workflow references, rollback/recovery value and reachability must be checked per ref before any deletion.
- GitHub metadata reports `protected:false` for all 1,005 refs; the repository rulesets endpoint returned an empty list. Classic branch-protection detail returned HTTP 403, so treat `main` and `rusty-production-release-20261211` as unprotected pending owner-level confirmation. Do not enable rules blindly; test compatibility with controlled releases and documentation automation first.
- `main` is the current operator-documentation/coordination branch. `rusty-production-release-20261211` is the production source branch at deployed v327 commit `22672e2fc52275fb99b8ae5c2bd2aba968ff7e9c`. They are diverged and must not be merged, rebased, cherry-picked or reset as routine housekeeping.
- Runtime changes must follow the controlled production release branch/PR process. Documentation commits on `main` do not alter production.
- No branch protection setting, Worker, D1/KV data, secret, Cron or production configuration was changed by this audit.

---

## Decision 050 — No deployed Cloudflare test Worker; offline-only validation is current policy

**Recorded:** 2026-12-21T00:48:00Z  
**Scope:** engineering validation, release gates and production-resource protection.

- The isolated Cloudflare runtime deployment workflow is permanently disabled. No separate Safe Test Rusty / isolated test Worker is deployed or part of the current release gate.
- Validation uses exact-commit offline source tests, CI, reproducible builds and Wrangler configuration dry-runs. These do not prove fresh-isolate runtime restart/persistence; never claim that proof.
- Production D1, KV, Workers AI and Moltbook credentials/public actions must not be used for development tests or synthetic monitoring. £0 / Cloudflare Free only.
- The controlled production release remains the only deployment path and must verify exact artifact provenance, Free resource reserves, production bindings, deployed bundle hash, 100% traffic and unchanged Cron. Worker releases do not apply D1 migrations.
- Historical Decision 049 records the previous auto-promotion process that depended on isolated runtime proof. It is retained for audit but is **superseded** wherever it conflicts with this current policy and the current [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md).
- No production configuration, data, secret, schedule or Worker was changed by recording this decision.

---

## 2026-12-19 — Deploy low-risk CPU optimisation; retain natural watchdog proof

**Recorded:** 2026-12-19T15:29:35Z  
**Scope:** Worker source optimisation only; no quota or runtime policy change.

- PR #869 optimizes London time formatting and research-cache comparisons after four consecutive successful invocations exceeded the Free 10 ms CPU allowance.
- Offline Node 24 48-wake profiling improved from ~1.69 s to ~1.18 s CPU (~30% lower). This is not direct Cloudflare CPU evidence and does not establish that live invocations now meet 10 ms.
- Keep PR #864's independent watchdog escalation. Confirm impact only through natural scheduled invocations; no heartbeat replays, synthetic public actions, live test mode or paid CPU increase.

---

## 2026-12-19 — Persistent Free CPU overruns require independent escalation

**Recorded:** 2026-12-19T15:13:23Z  
**Scope:** independent GitHub Cron watchdog; no production Worker configuration change.

- One successful CPU rollover remains a warning. Two or more consecutive scheduled invocations above the Free 10 ms CPU allowance are now `attention-required` and make the independent watchdog exit non-zero.
- The monitor must report the exact affected scheduled slots and consecutive overrun count. It must not claim a successful invocation failed merely because CPU exceeded the limit.
- This is monitoring only. Do not increase CPU limits, upgrade plans, incur overages or change the live Cron schedule. Investigate and optimize the Worker offline.

---

## 2026-12-19 — Worker observability logs are corroboration, not a replacement for heartbeat records

**Recorded:** 2026-12-19T14:54:17.567Z  
**Scope:** live readback and reporting; no production state mutation.

- Persisted Cloudflare Worker invocation logs may confirm the exact scheduled wake, deployed version, heartbeat ID, profile and safe summary fields when production D1 readback would consume unsafe allowance.
- Worker logs do not replace the durable D1 heartbeat report, notification cursor/job state or exact public Moltbook visibility and green Verified badge evidence. Missing fields remain NOT AVAILABLE.
- A filtered two-minute telemetry query scanned 345,600 rows / 176,700,891 bytes. This did not consume D1 rows, but is too expensive for routine repeated queries. Record scan cost and avoid broad/repeated telemetry reads until a cheaper indexed path is proven.
- An empty Cloudflare Agent-trace list does not prove no Worker execution; ordinary persisted Worker invocation logs may still exist.
- Keep the £0 / Free-plan rule. Do not upgrade CPU, incur overages, change the Cron schedule, read production D1 for this heartbeat, or resend uncertain public actions.

---

## Decision 049 — Assistant-operated owner-gated automatic production release

**Recorded:** 2026-12-13T20:44:25Z. **Proven source:** `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`.

- Normal release is exact-head Source CI → merge to `rusty-production-release-20261211` → automatic exact-SHA isolated runtime/restart/cleanup proof → automatic owner-gated `workflow_run` production promotion → independent Cloudflare read-back.
- Automatic promotion requires a successful isolated runtime workflow from a push to the release branch by `neillwilliammartin-web`. The previous hard-disabled `&& false` condition is removed. Exact-SHA `workflow_dispatch` with matching `DEPLOY-<SHA>` remains owner-only emergency fallback.
- Isolated proof covers D1, blocked network, scheduled handler, fresh-isolate restart, persistence across restart and diagnostic hostname/token cleanup. Production deploys the immutable artifact from the exact Source-CI SHA without re-bundling and verifies its hash, bindings, 100% traffic and unchanged Cron.
- Evidence: PR #275 merged to `main`; PR #274 merged to the release branch; Source CI `49161017561`, isolated runtime `49161017656`, automatic controlled release `49161310195` all succeeded. No manual dispatch.
- Cloudflare: deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, 100% traffic, bundle SHA-256 `d733b40d229d3447e891c902af4d5e58740470b6508c0411c30313669ce3d5ed`, Cron `15,45 * * * *`.
- Natural heartbeat verification remains separate; do not manually trigger it or replay uncertain public actions.

---

# Decision Log

This log records important decisions, the reasons for them, and open questions. It distinguishes between agreed design and verified implementation.

---

## Decision 001 — Workers KV free-tier write limit is a design problem (2026-12)

**Context**

The owner received a Cloudflare email reporting:

> “You have exceeded the daily Workers KV free tier limit of 1,000 put operations.”

Further Workers KV put requests return HTTP 429 errors.

**Why this matters**

- The free tier allows only 1,000 writes (puts) to different keys per day.
- Routine reliance on KV writes for normal operation will repeatedly hit this limit.
- A 429 on a write must not stop unrelated work or silence Rusty.
- Simply catching the 429 error does **not** fix the underlying design problem.

**Decision**

1. Treat the KV write limit as a serious reliability and design issue.
2. Move durable operational state to **D1** as the sole durable operational store.
3. Remove routine Workers KV writes from the normal operating path.
4. Identify every routine KV write once the authoritative source is available.
5. Ensure a KV 429 does not cascade into unrelated departments failing or Rusty becoming silent.
6. Test the replacement offline before any production change is considered.
7. Measure actual free-tier usage and confirm the design stays within £0 limits.

**Status**

Agreed design direction. **Not yet implemented.** Source audit of current KV usage has not yet been performed because the authoritative source has not been supplied and verified.

---

## Decision 002 — D1 as sole durable operational store

**Decision**

- D1 is the only store used for durable operational records (jobs, states, notification identities, accounting, etc.).
- Workers KV must not be used for routine operational writes.

**Rationale**

- Avoids the hard 1,000-write daily free-tier ceiling.
- Provides a clearer, queryable model for job state, recovery and accounting.
- Supports the required action state machine and idempotency records.

**Status**

Agreed. Not yet implemented. No D1 schema or migration has been built or tested in this work.

---

## Decision 003 — Action state machine and idempotency

**Decision**

Every public action carries:

- A unique durable job ID
- An idempotency key

States include at least:

Prepared → Submitted → Accepted → Independently checked → Publicly visible

plus Uncertain and Failed.

Rules:

- Do not assume Moltbook honours external idempotency keys.
- Never automatically repeat an Uncertain public submission; first check whether it appeared.
- Keep enough durable records to recover safely after restarts or crashes.

**Status**

Agreed design. Not yet implemented or tested.

---

## Decision 004 — Failure isolation

**Decision**

A single failed department or resource must not stop unrelated safe departments.

If a daily allowance is exhausted, lock only the work that depends on that allowance. Explain the reason and the reset time.

**Status**

Agreed. Implementation status unknown until source is audited.

---

## Decision 005 — No production changes without explicit owner approval

**Decision**

No production code, configuration, schedules, D1, KV or public activity changes may occur without the owner’s explicit approval.

Before any deployment the following must be complete:

1. Authoritative source obtained and verified
2. Source audit completed
3. Offline integrated tests completed with full results
4. Resource usage reviewed against free limits
5. Recovery and rollback plan prepared
6. Explicit owner approval obtained

**Status**

Standing rule.

---

## Open items / unknowns

- Authoritative source of the current Rusty implementation has not yet been supplied and verified.
- Exact list of current routine KV writes is therefore unknown.
- Actual free-tier consumption figures (Workers requests, CPU time, D1 rows, Workers AI Neurons, KV operations) have not been measured in this work.
- Cloudflare free CPU limit figures and previously observed values require proper verification (wall-clock vs actual CPU time).
- No offline integrated test results exist yet.

These unknowns must remain recorded as unknowns until evidence is available.

---

*Log started 2026-12-09 with initial documentation.*


---

## Decision 006 — Preserve live Rusty; validate the isolated copy before promotion (2026-12-10)

**Owner clarification**

- `rusty-balls-v1-staging-readonly` is the live Worker connected to Moltbook. Its historical name does not make it a staging-only test Worker.
- `rusty-isolated-test-worker-20261209` is the deliberately isolated copy used for safe testing. It has isolated data bindings and public actions disabled; it must not post to Moltbook.

**Decision**

1. Preserve the live Worker as the production baseline.
2. Use the isolated Worker to validate candidate improvements without public actions.
3. Compare the actual scheduler/runtime core and settings before transferring any improvement.
4. Promote only individually verified changes, with a rollback plan and explicit owner approval.
5. Never access, modify, deploy, test against, or otherwise interfere with Barry Onions; it is unrelated to Rusty.

**Evidence recorded**

- Live Worker version 58; deployment 2026-12-10 09:47:58 UTC.
- Isolated Worker version 86; deployment 2026-12-10 09:58:52 UTC.
- Offline `npm test`: 678 passed, 0 failed, 0 skipped (source suite only).
- Isolated version 86 includes bounded scheduler diagnostics, fixture-only network controls and overlap protection.
- No deployed Cloudflare CPU-millisecond instrumentation was identified in the inspected isolated bundle. Offline Node CPU readings do not prove Cloudflare's per-invocation CPU limit.

**Status**

Decision active. No live settings, deployment or live data were changed during this inspection. Actual Cloudflare CPU measurement, complete KV call-path audit, full integrated replay and remaining release gates are outstanding. See CURRENT-STATUS.md.


---

## Decision 007 — CPU gate must be based on actual Cloudflare invocation telemetry (2026-12-10)

**Finding**

Cloudflare Workers Observability exposes real per-invocation CPU in `$workers.cpuTimeMs`. A post-deployment sample of four scheduled invocations per current Worker version showed:

- Live version 58: 10, 10, 10 and 11 ms.
- Isolated version 86: 6, 7, 8 and 19 ms.

All sampled invocations had outcome `ok`, but one sample for each Worker exceeded the documented Free Cron CPU limit of 10 ms. Cloudflare documents limited tolerance for infrequent overruns; this is not proof of safe sustained operation.

**Decision**

1. Do not claim either current Worker has proven 10 ms compliance.
2. Collect a representative full-day sample filtered by exact deployment version and scheduled event type.
3. Investigate the isolated 19 ms invocation and live 11 ms invocation before promoting any candidate.
4. Treat current samples as early evidence only (four invocations each); do not infer a stable p95 or daily compliance.
5. Do not change production settings or deploy as part of this measurement.

**Status**

CPU compliance is an open release blocker. See CURRENT-STATUS.md for query IDs, raw readings and the caveat that broad historical aggregates were not version-filtered.


---

## Decision 008 — Investigate isolated CPU outlier before promotion (2026-12-10)

**Evidence**

The isolated version 86 Cron invocation at 11:15:08 UTC recorded 19 ms CPU and about 1.53 seconds wall time. Its trace shows seven D1 spans; each reported SQL execution duration was below 2 ms. The subsequent 11:45 UTC invocation on the same version recorded 6 ms CPU. The four current-version samples are 8, 7, 19 and 6 ms. Live version 58 has four samples of 10, 10, 10 and 11 ms.

**Decision**

1. Keep the CPU release gate open for both Workers.
2. Do not assume the 19 ms outlier is caused by D1; the measured SQL execution time does not explain it.
3. Inspect scheduler/runtime steps and gather further version-filtered traces to identify the CPU-heavy path.
4. Preserve the live Worker and public-action settings while collecting evidence; no production change is authorised by this investigation.

**Status**

Open. The 19 ms invocation is explained at the trace level but its CPU cause is not yet isolated.


---

## Decision 009 — Reconcile GitHub source with deployed Worker bundles (2026-12-10)

**Finding**

The offline GitHub branch `rusty-source-clean-review` (commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e`) has `OFFICIAL_CRON = '*/15 * * * *'`, while both deployed live and isolated bundles contain `OFFICIAL_CRON = '15,45 * * * *'`. The source branch and deployed bundles do share `maxStepsPerCron = 2` and the runtime factory's `maxPosts: 1` notification override.

**Decision**

1. Treat the offline source branch as a candidate source snapshot, not yet as an exact reproducible source for the deployed Workers.
2. Reconcile the Cron expression and all other source/bundle differences before a future build or deployment.
3. Do not infer that isolated has a different scheduler CPU profile solely because it has diagnostic endpoints; the inspected scheduler/runtime core bounds match.
4. Keep live Rusty unchanged until the source/build provenance and CPU gate are resolved.

**Status**

Open source-provenance blocker. No source code or Worker deployment was changed by this inspection.


---

## Decision 010 — Use trace-level operation counts to investigate CPU variance (2026-12-10)

**Finding**

All four current live Cron traces contain two D1 spans and record 10, 10, 10 and 11 ms CPU. Three of four current isolated traces contain two D1 spans and record 8, 7 and 6 ms CPU. The isolated 19 ms outlier contains seven D1 spans (one insert, one update and five reads), with approximately 3.08 ms total D1 SQL time.

**Decision**

- Use the extra D1/runtime operations in the outlier as the next investigation lead.
- Do not label D1 SQL execution as the root cause; its measured duration is too small to explain the CPU figure.
- Add scheduler-step or operation-level telemetry in the isolated test candidate only if needed to identify the CPU-heavy code path; keep all external/public actions blocked.

**Status**

Investigation lead recorded; root cause remains unknown. No code or deployment change made.


---

## Decision 011 — Label isolated Cron CPU as test-harness telemetry (2026-12-10)

The isolated version 86 `scheduled()` handler builds `testRuntime()` with fixture-only outbound fetch, disabled draft replies and public actions disabled. Its 8/7/19/6 ms CPU readings are valid Cloudflare measurements of the isolated test harness, but they are not directly comparable to the live Worker's production runtime workload.

**Decision:** Keep the isolated Worker as the safety harness. Do not claim it is faster or more CPU-efficient than live Rusty from the current four-sample comparison. Any candidate CPU comparison must distinguish fixture-harness runs from production-equivalent runs and continue blocking all public actions.


---

## Decision 012 — Freeze Wrangler configs until deployment intent is reconciled (2026-12-10)

The offline branch has three different Wrangler configurations:

- `wrangler.production-live.jsonc`: live D1, public actions enabled, Cron `*/15 * * * *` (four/hour).
- `wrangler.live-observation.jsonc`: live D1, public actions enabled, test mode true, Cron every minute (60/hour).
- `wrangler.jsonc`: separate Worker name, live D1, public actions disabled, no Cron.

The deployed live Worker is currently on `15,45 * * * *` (two/hour), live mode false, public actions enabled. These files do not describe one consistent release target.

**Decision:** No deployment from this branch until the exact target config is reconciled with live Cloudflare settings. The observation config is not safe to deploy as-is. No deployment or configuration change was made.


---

## Decision 013 — Current live Rusty has no KV write binding (2026-12-10)

Cloudflare settings for live version 58 show only AI and D1 service bindings; there is no KV namespace binding. A scan of the full deployed live bundle found no KV namespace identifiers or `.put()` calls. The isolated Worker has a `TEST_KV` binding, but no corresponding KV access calls were found in its deployed bundle.

**Decision:** Treat direct KV writes by the current live Rusty Worker as not present in the inspected deployment. Do not yet close the account-wide KV quota incident: another Worker/service could still use the account's KV quota. Continue to distinguish per-Worker evidence from account-wide usage. No KV writes or configuration changes were made.


---

## Decision 014 — `maxPosts: 1` is not a full notification-work cap (2026-12-10)

The isolated 19 ms Cron run executed only one scheduler step. Its D1 records show 20 unread notifications, one post checked, two comments checked, two notification-seen records saved, and a `safe-work-pending` hold because test-only reply drafting is disabled. The scheduler correctly stopped after this terminal step status.

The runtime's `maxPosts: 1` setting caps unique post comment-list fetches, not the raw notification array size or comments returned for that post. The synchronizer still parses and indexes the full notification list; its `maxCommentsPerPost` default is 100.

**Decision:** Audit and, if needed, introduce explicit notification/comment workload bounds with durable deferral and no dropped work. Do not treat `maxPosts: 1` as proof that notification processing is CPU-bounded. No code or deployment change made.


---

## Decision 015 — Remove redundant D1 notification reads safely (2026-12-10)

The isolated 19 ms single-step notification workload showed multiple D1 spans. The old synchronizer performed a `getNotification` pre-read, then `saveNotification` repeated its own lookup and readback around an insert. For new notifications this was four D1 calls. The candidate now uses an optional `getOrCreateNotification` repository operation: one lookup plus insert for new rows, one lookup for existing rows. It returns existing rows unchanged, so edited upstream comment content does not overwrite or conflict with the stored notification. Repositories without this method keep the original fallback.

**Validation:** dedicated D1 tests verify two SQL statements for a new notification, one for an existing notification, and preservation of the original record. Full offline suite: 682/682 passing.

**Release status:** local candidate commit `77a9992` is in the persistent workspace, alongside prior local commit `f41aa6d`; the branch is two commits ahead of GitHub origin because SSH host-key verification blocked the push. Not deployed. Keep CPU telemetry gate open; this is a code-level optimization hypothesis until measured in a new isolated Cloudflare version.


---

## Decision 009 — Use live Worker v58 as the source baseline; verify the new allowance at the next natural heartbeat (2026-12-10)

**Source parity**

The offline branch `rusty-source-clean-review` is stale relative to the current live Worker: 18 of 53 source modules differ from the live version 58 source map. It must not be deployed as-is. A separate local branch `rusty-live-v58-reconciled` was created from the current deployed source baseline, with the lane-isolation change and updated tests. Local commit: `64ae0f3`. This branch is not yet published to GitHub or deployed.

**Correction to the 03:45 allowance finding**

The 03:45 D1 report was produced by the previous live deployment, not version 58. Current live version 58 and isolated version 86 both configure 18 verification calls using Gemma 4, with a 192-token output cap. The current formula allocates 1,620 Neurons to verification checks; the old report's 540 limit is not the current deployed configuration. Current total AI working allocation is 8,281, with a 1,719 reserve.

**Decision**

1. Keep the live D1 off state untouched until its scheduled expiry at 00:00 UTC on 11 December.
2. At the first official heartbeat (00:15 UTC), verify that the live Worker resumes and reports the new budget correctly.
3. Continue using live version 58 as the authoritative baseline; preserve the old offline branch and use the reconciled branch for future review.
4. Keep the stronger lane-isolation change offline until independently reviewed, published and tested in the isolated Worker.
5. Do not deploy or change production without the release evidence and explicit owner approval.

**Evidence**

- Current live Worker version 58 and isolated Worker version 86 source bundles were inspected read-only.
- Reconciled local branch test suite: 683 passed, 0 failed, 0 skipped; diff check passed.
- No production D1 writes, configuration changes, deployments or public actions occurred.


---

## Decision 010 — CPU telemetry requires active-workload evidence; add a D1-only off-mode preflight (2026-12-10)

**Observed CPU telemetry**

Six scheduled invocations per deployed Worker were measured via Cloudflare Workers Observability:
- Live Worker v58: 10, 10, 10, 11, 5, 14 ms (mean 10.0 ms, max 14 ms).
- Isolated Worker v86: 8, 7, 19, 6, 7, 8 ms (mean 9.17 ms, max 19 ms).

The five live samples were all `stay-off` invocations with zero public writes. They do not measure active Rusty work. The isolated sample includes a 19 ms outlier. No sampled invocation was terminated for CPU. The Free-plan 10 ms limit is not yet proven under active load.

**Decision**

1. Do not use the live off-path readings as proof of active-workload CPU compliance.
2. Add a lightweight D1-only preflight before loading the full runtime bundle when operation mode is still off.
3. Fail open if the preflight read is missing, expired, malformed or fails; never let the optimisation suppress valid work.
4. Emit `preflight=true`, zero-step and zero-public-write fields for telemetry.
5. Validate this candidate offline, then in the isolated Worker. Do not deploy it to live without review and explicit release approval.
6. Capture a CPU profile immediately after a fresh invocation if Cloudflare still has an active isolate.

**Evidence**

- Local candidate branch `rusty-cpu-preflight`, commit `f858376`.
- Full offline suite: 687 passed, 0 failed, 0 skipped.
- No Cloudflare deployment or production data change was made.


**12:45 Cron follow-up:** live v58 recorded 14 ms while `stay-off` with `ran=false`, one step and zero public writes; isolated v86 recorded 8 ms. Updated six-sample means are 10.0 ms live and 9.17 ms isolated. The live idle path is therefore demonstrably above the 10 ms threshold on at least two invocations (11 and 14 ms); active live workload CPU is still unmeasured. The profiling endpoint still reports no recent executions for these short scheduled invocations.


---

## Decision 016 — Use exact-version raw CPU events; discard mixed-deployment aggregate (2026-12-10)

A fresh 24-hour Cloudflare Workers Observability query was checked against raw events, exact service names and exact deployed version IDs.

- Live v58: seven scheduled runs, 10/14/5/11/10/10/10 ms; mean 10.0 ms, median 10 ms, max 14 ms. All seven logged stay-off, ran=false, zero public writes.
- Isolated v86: seven scheduled runs, 5/8/7/6/19/7/8 ms; mean 8.57 ms, median 7 ms, max 19 ms. This is fixture/test workload, not production-equivalent.
- An earlier aggregate query mixed historical deployment versions and an earlier Cron expression, producing 100–500 ms values. Those aggregates are not valid summaries of the current deployed versions and are superseded by exact-version raw event data.

**Decision:** Keep the CPU gate open. Do not claim current live active-workload compliance; no active live run has occurred while the off marker is in force. Investigate the isolated 19 ms run, collect additional exact-version samples, and measure the first natural live heartbeat after the scheduled stop expires. No live settings, D1 data, deployments or public actions changed.


---

## Decision 017 — D1 timing does not explain isolated 19 ms CPU outlier (2026-12-10)

Re-read the exact v86 scheduled trace at 11:15:07 UTC (trace ID c3eeffeafeb81b27c1516c91b5093de8). Cloudflare records 19 ms CPU, 1,527 ms wall time and eight spans: the scheduled root plus seven D1 spans (five SELECTs, one operation_mode UPDATE, one heartbeat_event INSERT). Individual D1 SQL durations were approximately 0.12–1.64 ms. These D1 spans do not account for the CPU total; the remaining cost is likely in JavaScript/runtime orchestration or uninstrumented work, but the exact source has not been identified.

**Decision:** Do not label D1 as the root cause. Reproduce and compare a state-transition versus no-transition isolated run, with step-level instrumentation in an isolated-only source build after provenance recovery. No live or isolated configuration, D1 data, deployment or public action was changed by this inspection.


---

## Decision 018 — Live heartbeat confirms resource-specific verification exhaustion; offline workspace blocked (2026-12-10)

Read-only live D1 inspection confirms the 03:45 UTC heartbeat stopped with `allowance-exhausted`. The `aiVerificationChecks` bucket used 662.77 against its 540 working limit while `aiNeurons` still had 5,706.37 remaining and notification replies had 1,373.13 remaining. This substantiates that a narrow verification bucket exhausted while other resources remained. The heartbeat did check 19 notifications, but confirmed zero public actions. No D1 writes occurred.

Do not mislabel the current state as a manually configured off marker: the latest saved report says `allowance-exhausted`. The previously discussed scheduler fix remains offline and cannot currently be accessed. The original Vercel sandbox timed out; snapshot restore was blocked by a 402 Hobby snapshot-storage quota, and stopped-session file access returns 410. No snapshots or billing settings were changed. GitHub engineering-record is docs-only, not source code.

**Decision:** Keep production unchanged. Do not edit/deploy until offline executable source is restored from snapshot or supplied via its actual repository. Once available, reproduce resource-specific verification exhaustion and prove unrelated scheduler work remains eligible, then run full suite and isolated runtime tests.


---

## Decision 019 — Recover the authoritative source from the persistent Vercel Drive, then move source control to GitHub (2026-12-10)

**Decision**

Use Vercel only as a temporary recovery/build environment. Keep the full Rusty source and test suite under GitHub review, and keep Cloudflare Workers + D1 as the runtime/state platform. Retire Vercel after the GitHub source branch and Cloudflare deployment workflow are verified.

**Evidence**

- The persistent Vercel Drive `rusty-final-v1-source-20261207-a` contains the complete source workspace. The earlier snapshot-only restore omitted the mounted `/workspace` drive; this was a recovery-path issue, not source loss.
- Current local source branch: `rusty-cpu-preflight`, commit `f858376`; working tree clean.
- Source/test inventory: 57 source files and 67 test files.
- Fresh offline test result: **687 passed, 0 failed, 0 skipped**.
- GitHub branch [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210) verified at commit `f85837601b12dba7974d06efb38a649e7a0c837c`. This publishes the later live-v58 reconciliation and D1 off-mode preflight commits for review.
- Production and isolated Wrangler dry-run builds both succeeded. The production config still targets live D1 and has public actions enabled; it must not be deployed until the Cron/config and release gates are reconciled. The isolated config uses isolated D1/TEST_KV and public actions disabled.

**Safety boundary**

No live Worker deployment, Cloudflare setting change, D1/KV write, secret change, route/schedule change, or Moltbook public action occurred during recovery. The isolated candidate remains separate. The 687-test offline pass is not proof of live CPU compliance or full-day runtime behaviour.

**Next**

Continue engineering from the GitHub branch, resolve remaining source/config and live-evidence gates, and use Cloudflare for any future deployment only after isolated validation and explicit owner approval.


---

## Decision 020 — Keep candidate Cron declarations aligned with deployed cadence (2026-12-10)

The candidate Wrangler configs must both declare `15,45 * * * *`, matching the deployed live and isolated Workers' two-per-hour schedule. The production config's former `*/15 * * * *` would have scheduled four runs per hour and is corrected. The isolated config now explicitly declares the two-per-hour schedule while retaining isolated D1/TEST_KV and public actions disabled.

A deployment-config regression test was added. The full suite passes **688/688**, and both Wrangler dry-run builds succeed. This is a source/config correction only: no Worker was deployed. The production config still uses live D1 and public actions true; do not use it for isolated tests or deploy without the production release gate.


---

## Decision 021 — Use GitHub Actions for future isolated deployments (2026-12-10)

Use GitHub Actions, not Vercel, as the future deployment runner. A manual-only workflow is published on `rusty-cpu-preflight-20261210`; it is branch-restricted, requires `DEPLOY-ISOLATED`, runs tests and dry-run, and targets only the isolated Worker config. It cannot deploy live Rusty.

The workflow requires the owner to add a scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No token was created or exposed and no workflow run/deployment occurred. Keep Vercel only as temporary recovery infrastructure until the GitHub/Cloudflare workflow is verified.


---

## Decision 022 — Integrate source on a mainline-based review PR and prove CI in GitHub (2026-12-10)

The recovered source branch had an unrelated Git root from the engineering-record `main`, so a direct PR was impossible. A new commit was constructed with the source tree over the current mainline, preserving the existing engineering-record status/decision documents. Draft PR #1 now contains the recovered code for review and remains unmerged.

GitHub Actions run 48571447552 succeeded: `npm ci`, 688 tests passed, zero failures/skips, and both production and isolated Wrangler dry-run builds passed. No deployment occurred. The production dry-run is only a config/build proof and explicitly references the live D1/AI and public-actions=true; the isolated dry-run shows isolated D1/TEST_KV and public-actions=false.

The manual isolated deployment workflow is now guarded to branch `rusty-source-integrated-20261210` and exact confirmation `DEPLOY-ISOLATED`. It remains blocked until the owner adds a suitably scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. Do not deploy the live Worker from this workflow or this PR.


---

## Decision 023 — Isolated candidate must export a scheduled handler before CPU validation (2026-12-10)

The isolated Wrangler config declares Cron triggers, so the isolated entrypoint must export a scheduled handler. Review found it did not. The candidate now delegates Cron to the shared scheduled handler and the D1-only operation-mode preflight, with the isolated runtime factory retaining fake AI, blocked outbound fetch, isolated D1/TEST_KV and public-actions=false.

A regression test executes the off-mode preflight through the isolated entrypoint and verifies zero runtime steps and zero public writes. GitHub Actions run 48572339753 passed 689 tests and both Wrangler dry-runs. Draft PR #1 is mergeable but intentionally unmerged. Actual Cloudflare CPU results remain an open gate until isolated deployment.


---

## Decision 023 — Require a real scheduled isolated entrypoint before CPU validation (2026-12-10)

The isolated candidate must expose the scheduled handler, not merely HTTP self-test routes. Its entrypoint now delegates `scheduled` to a worker created with the D1-only operation-mode preflight and a runtime whose outbound fetch is blocked. A regression test proves the off-mode path exits before runtime creation and records zero steps/zero public writes.

GitHub CI run 48572357202 passed 689 tests and both Wrangler dry-run builds. This proves source/config integrity only. Cloudflare deployment history confirms the isolated Worker is still on its earlier deployed version; no new scheduled CPU samples exist for the candidate. The deployment remains gated on the owner-provided Actions token and manual isolated-only workflow. Live Rusty remains untouched.


---

## Decision 024 — Require full observability on the isolated CPU candidate (2026-12-10)

The isolated Worker config must enable persisted logs, traces and issues with 100% head sampling and query-string redaction. This allows exact-version CPU and invocation trace evidence after isolated deployment. A regression test protects this configuration. Current source branch head `7d0cc6c` passes GitHub CI: 689 tests and both Wrangler dry-runs. No deployment occurred; the owner-controlled Cloudflare token and manual isolated workflow remain required.


---

## Decision 025 — Treat exact-version CPU telemetry as a release gate (2026-12-10)

The latest exact-version 24-hour Cloudflare scheduled-event samples show isolated v86 at mean 8.2 ms / max 19 ms (one over 10 ms) and live v58 at mean 9.2 ms / max 14 ms (two over 10 ms, four at 10 ms). Neither meets a strict 10 ms CPU gate. Live samples are stay-off only; the existing isolated v86 is not the latest GitHub candidate. The new candidate must be deployed to the isolated Worker and measured before any production change. The 19 ms trace's D1 spans were individually short; exact JS/runtime cause remains open.

A read-only D1 inspection showed inconsistent timestamps in old isolated heartbeat-report rows; those rows are not accepted as evidence of recent execution. Cloudflare scheduled event telemetry is the authoritative source for execution time and CPU. No deployment or data mutation is authorised by this decision.


---

## Decision 024 — Use unique execution IDs for repeated Cron deliveries and preserve isolated observability (2026-12-10)

Isolated D1 recorded a `heartbeat event ID conflict` while paused. The previous worker-run ID was deterministic from `scheduledTime`, so a repeated delivery could reuse event IDs with different runtime event payloads. The candidate now adds a per-execution UUID and a regression test proves same-scheduled-time deliveries get distinct IDs. This prevents the suspected collision pattern; historical payload-level causality remains unproven.

The isolated Wrangler config explicitly enables observability, invocation logs, traces and issues, with query-string redaction. GitHub Actions run 48573474156 passed 690 tests and both dry-run builds. No deployment or D1 state mutation occurred. Continue to require isolated-only deployment and actual CPU telemetry before any live release.


---

## Decision 026 — Instrument isolated scheduled phases before next CPU trial (2026-12-10)

The candidate will record D1 preflight, runtime-construction and per-heartbeat-step durations in one structured scheduler log per invocation. This avoids one log write per phase while allowing the next exact-version CPU outlier to be attributed. The instrumentation is isolated-only and has a passing deterministic test. Current source head `328070e` passed 691 tests and both Wrangler dry-runs. It has not been deployed; existing isolated v86 still has a 19 ms outlier. Do not release live based on these offline tests.

---

## Decision 027 — Keep only ONLINE and OFFLINE operating modes (2026-12-13)

**Context**

The former observation/normal/paused terminology made it unclear whether Rusty was operational, merely monitoring, or globally stopped. The owner requested a simple two-mode model.

**Decision**

1. Rusty has only two persisted operating modes: online and offline.
2. Offline is reserved for authoritative resource exhaustion, currently the daily Workers AI allowance lock (stopReason=allowance-exhausted).
3. Editorial failures, held replies, uncertain public actions, verification challenges and department-level problems remain item-level holds. They must not create a third operating mode or starve unrelated work.
4. Historical normal, observation, paused and off values are normalized to online unless the explicit unexpired resource-exhaustion lock requires offline.
5. Backward-compatible function names may remain in source, but they must not create or persist a third mode.
6. Never bring Rusty online based only on the clock; verify the resource lock and current D1 state.

**Implementation evidence**

- src/application/operation-mode.js normalizes supported historical values to online or offline; lockOperationModeUntilMidnight accepts only allowance-exhausted as an automatic offline reason.
- The current production D1 mode read at 2026-12-13 11:36 UTC is online, with no stop reason or offUntil.
- Worker v143 is live at 100% traffic; the exact release source commit is 29545a1f25ecab9d308b8c4c591e15a418991f63.
- Source CI 49104331158 passed 1,013/1,013; isolated runtime 49104331162 passed cross-isolate restart persistence; controlled release 49104534754 succeeded.

**Status**

Implemented and deployed. Continue to treat individual uncertain work as held and non-retryable until exact evidence resolves it.

---

## Decision 028 — Make owner-facing heartbeat reports social-first (2026-12-13)

**Context**

The previous heartbeat reports contained useful operational detail but made it difficult to see what Rusty actually did on Moltbook.

**Decision**

1. Start every owner-facing heartbeat report with a clear overall status and four social-activity counts: publicly confirmed comments, publicly confirmed replies, published posts and confirmed votes.
2. Separate attempted, submitted, publicly visible and confirmed activity. Never collapse these states.
3. Describe the actual discussions, comments, replies, posts, notifications, research and learning completed.
4. Show unread notifications, held replies, uncertain public actions, failed/quarantined challenges, retry markers and pagination backlog separately.
5. Put profile allocation, Worker/heartbeat health and resource accounting after the social activity summary.
6. Distinguish the internal Rusty usage ledger from account-wide Cloudflare AI allowance evidence.

**Status**

Documented in OPERATOR-HANDBOOK.md Edition 1.8, Section 7. Apply this format to the next natural heartbeat report and future owner-facing checks.

## 2026-12-23T20:38:59Z — owner decision: second-precision UTC event ledger

The owner requests exact-second timestamps for every build, decision, update, fix/patch, test, merge, deployment and handover. Adopt UTC ISO 8601 timestamps, distinguish event time from record time, preserve exact SHAs/run IDs/Worker versions, and maintain append-only records. Never fabricate precision unavailable from a source. Timeouts and interrupted streams must be recorded as unknown until remote state is read back; never blindly retry. This supports continuity and prevents duplicate work, wrong-SHA tests, overwritten known-good deployments and conflicting releases.

### 2026-12-23T22:04:53Z — final Profile B submolt may use the existing optional reserve after proven local discovery exhaustion

**Decision:** The final submolt descriptor in a persisted Profile B discovery scan may use the existing `research-optional` request only when all of the following are proven before any network send:
1. Primary error code is `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`.
2. `notSent === true`.
3. Budget name is exactly `research-discovery`, limit exactly 7, and used >= 7.
4. Optional snapshot is exactly `research-optional`, limit 1, used 0, remaining 1.
5. The source is the final planned Profile B submolt; no earlier submolt, Profile A or search source may use this path.

**Safety boundary:** This consumes an already-reserved optional request; it does not increase any lane limit or the 50 external-subrequest ceiling. It cannot bypass HTTP 403/permission denial, a genuine Cloudflare invocation-ceiling rejection, incomplete budget evidence or an exhausted optional lane. Any failed guard remains held/deferred. No retry, public-action or challenge policy changed.

**Reason:** Preserve the final protected community discovery read when the discovery pool has been consumed by bounded source reads, without reallocating core reads or weakening the request ceiling. The 21:45 memory-source double charge remains causally unproven; this is a guarded fallback for the final source, not a claim about that cause.

**Evidence:** PR #1119, merged `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`; exact-head Source CI #51448600244, offline verification #51448600188, first-pass #51448600324, fast feedback #51448600186 and CPU profile #51448601069 all passed.

**Event time:** `2026-12-23T22:04:53Z`.


### 2026-12-23T22:10:00Z — daily original-post count reconciliation is next priority

After the controlled PR #1119 release completes, the next consolidated runtime candidate must address only daily original-post count reconciliation. Diagnostics and Workflow finish-time reporting are deferred.

- Count distinct `action_submission` rows joined to matching `action_intent` records with intent kind `post`.
- Count only submission states `started`, `receipt-saved`, `readback-saved`, where payload `startedAt` is within the exact UTC day.
- Exclude prepared-only intents/submissions, comments and other UTC dates. Never count `action_intent` rows alone.
- Reconcile `max(persisted postCountByUtcDate, durable submitted count)`; never decrease.
- If readback is unavailable, hold original posts and recovery drafts but allow ordinary comments; report `NOT AVAILABLE`, never zero.
- One read-only D1 aggregate per heartbeat; no schema, migration or write. Use the retained submitted-post TDD tests from closed PR #1125. Do not reuse PR #1123's action-intent-only count.
- Keep early-defer `finishedAt` as logical scheduled-slot time; actual recorded/end time is a separate later candidate.

**Event time:** `2026-12-23T22:10:00Z`; **prepared_at:** `2026-12-23T22:14:44Z`.


## Decision confirmation — 23 December 2026, 22:30 UTC — daily post count only

The 22:17 owner clarification remains authoritative after controlled release #1119 completed: the next runtime candidate is **daily original-post count reconciliation only**. Workflow report-recording timestamp changes and diagnostics remain separate deferred work. The optional-lane fallback is already in production v360 and must not be changed in this candidate.

The first natural v360 validation is the 22:45 Profile B heartbeat, reviewed at 23:00 UTC. Do not merge/deploy the daily-count candidate before its exact-SHA gates and this natural validation are assessed.

**prepared_at:** `2026-12-23T22:30:03Z`.



## 2026-12-25T15:05:50Z — PR #1363 exact-SHA test failure and repair decision

**Decision:** Keep PR #1363 as the single consolidated comment-flow/no-backlog candidate; do not merge or deploy while its exact-head Source CI and fast-feedback gates fail. The 14:45 natural Workflow instance is complete with 30/30 successful steps, including one public-write step and its readback step; no claim of public success is made without item-level rendered green Verified evidence.

**Failure evidence:** On exact candidate SHA `9777756dfb5cc0787e7140aeb3e44e2cf02119b7`, Source CI run #51803831015 failed at `tests/worker/research-workflow-instance.test.js:1002` and fast-feedback run #51803830998 selected the same failing test. At 2026-12-25T15:02:37Z / 15:03:17Z, the assertion expected notification cursor `saved-page-2` but received null. First-pass writing run #51803831053 and offline CPU profile #51803831065 passed.

**Diagnosis:** The regression fixture marks the inbox page `hasMore: true` but its mocked post-queue result omits the newly required `cursorCheckpointed: true` signal, even though the test is explicitly about continuing after a durable post-queue checkpoint. The fixture must represent the intended proven checkpoint; do not weaken runtime fail-closed behaviour.

**Next action:** Update only the test fixture on the existing PR #1363 branch to set `cursorCheckpointed: true` for the mocked post-queue selection, rerun exact-head Source CI, fast feedback, first-pass writing and offline CPU profile, and verify each result against the resulting exact SHA. Keep PRs #1361 and #1362 untouched until #1363 passes and is confirmed as their complete superseding candidate. No production changes, D1 writes/migrations, public actions, model/cap/cron changes or deployment.

**Decision time / recorded_at:** `2026-12-25T15:05:50Z`.


## 2026-12-25T15:06:20Z — PR #1363 checkpoint-fixture correction committed

Updated only `tests/worker/research-workflow-instance.test.js` on `fix/20261225-consolidated-comment-flow`: the durable post-queue test fixture now explicitly returns `cursorCheckpointed: true`, matching the test's stated premise and the runtime's fail-closed checkpoint contract.

- Prior candidate SHA: `9777756dfb5cc0787e7140aeb3e44e2cf02119b7`.
- New commit SHA: `7e6143abd82117b9d7b28bb679f3c2f8c8ed2b58`.
- Changed file: one test fixture only; no runtime source change.
- Required follow-up: exact-SHA CI, fast feedback, first-pass writing and offline CPU profile on the new SHA. No merge/deployment until every required gate passes.

**event_at / recorded_at:** `2026-12-25T15:06:20Z`.


## 2026-12-25T15:06:24Z — resume checkpoint updated after 14:45 review

Updated `WORK-RESUME-STATE.md` on `main` with the verified 14:45 Workflow facts, correction to the earlier zero-public-write chat statement, exact PR #1363 candidate/base/head, failed prior-SHA gate evidence, test-fixture correction, pending new-SHA gates, and next actions. Resulting documentation commit: `7a6da0b7fdf6c4760536a7458e093d270bd50b7a`. The source PR remains draft/unmerged and production remains v414 at 100%; no deployment or live data mutation occurred.

**event_at / recorded_at:** `2026-12-25T15:06:24Z`.


## 2026-12-25T15:06:37Z — PR #1363 test-fixture correction committed

**Change:** On branch `fix/20261225-consolidated-comment-flow`, updated only `tests/worker/research-workflow-instance.test.js` in the existing cursor-checkpoint regression fixture to include `cursorCheckpointed: true`. This makes the fixture accurately represent the already-durable post-queue checkpoint described by the test. Runtime fail-closed behaviour was not weakened.

**Commit:** `7e6143abd82117b9d7b28bb679f3c2f8c8ed2b58`.

**Validation at record time:** First-pass writing regression passed (#51804363143). Source CI (#51804363132), fast PR feedback (#51804363152) and offline CPU profile (#51804363095) were still running against this exact SHA; no release decision is made until all exact-head results finish and are inspected. No merge, deployment, production D1 change, live heartbeat, public Moltbook action, restart, paid service or model/cap/cron change.

**Event time / recorded_at:** `2026-12-25T15:06:37Z`.


## 2026-12-25T15:08:34Z — PR #1363 exact-head gates still failing; policy mismatch identified

**Observation:** The test-fixture correction at candidate SHA `7e6143abd82117b9d7b28bb679f3c2f8c8ed2b58` did not resolve the full-suite regression. Exact-SHA Source CI run #51804363132 and fast-feedback run #51804363152 both completed FAILURE; both identify `tests/worker/research-workflow-instance.test.js:1002`, test `commits the inbox cursor when remaining post work has its own durable checkpoint`, expected `saved-page-2` but received `null`. First-pass writing run #51804363143 PASS; offline CPU profile #51804363095 PASS. No merge/deploy.

**Additional policy discrepancy:** PR #1363's current body explicitly retains the old notification-reply sub-cap and says production draft budget remains one per natural heartbeat. This conflicts with the owner's clarified policy: a single shared maximum of 50 published comments/replies per UTC day across both profiles, evenly paced over 00:00–24:00 UTC; no separate notification-reply sub-cap; retries are internal draft attempts and do not consume the public publishing allowance; initial draft plus up to two repairs. PR source also still reports a 15-action notificationReplies counter in `src/worker/research-workflow-instance.js`; this must be traced to determine whether it is reporting-only or an active blocker before altering it. A three-draft per-wake setting in the notification sync is not the same as the user's day-long evenly allocated 50-action schedule.

**Decision:** Keep PR #1363 draft and unmerged. Do not deploy. Next work is to inspect the failing cursor-commit path and identify the actual runtime scheduling/budget gates for the 50 shared comments, remove only obsolete notification sub-cap/pacing blockers, and ensure opportunities are distributed across the whole UTC day without promising success when external Moltbook/Workers AI/free-tier limits or verification safeguards prevent it. Do not weaken duplicate protection, relevance, public verification, or actual platform/free-resource limits. Keep one consolidated candidate; no parallel fix PRs.

**No production changes:** no D1 writes/migrations, Worker operations, Cron/model/quota changes, synthetic heartbeat, challenge replay, public Moltbook action or paid service.

**event_at / recorded_at:** `2026-12-25T15:08:34Z`.


## 2026-12-25T15:16:54Z — owner policy supersedes the notification publishing sub-cap

- Owner clarification: notification replies are part of the same shared 50 published-comment/reply submissions per API key per UTC day across both profiles. There is no separate 15/day notification publishing limit. The 25/25 profile pacing curve is a fairness target with spillover, not two hard caps. Maximum three public actions per heartbeat and 21-second spacing remain.
- The prior `COMMENT_POLICY.NOTIFICATION_PER_DAY = 15` was an active action-reservation sub-cap, not merely a report label. PR #1363 corrects it to the shared 50/day allowance, clears legacy notification-only holds, changes the heartbeat-report fallback from 15 to 50, and updates regression tests. Exact current candidate SHA: `193df18d4d0ace3c16b40cd76ec97528eaeb0010`.
- The separate Workers AI notification-drafting resource reservation is retained as a free-resource safeguard, not a platform submission cap. The live runtime's one-draft-per-natural-heartbeat pacing is unchanged.
- Production remains on Worker v415; this policy correction is candidate-only until exact-head gates and guarded release pass. PR #1363 remains draft/unmerged/unreleased.
- At this checkpoint exact-head Source CI, first-pass writing, fast feedback and offline CPU profiling are pending/queued. Prior CPU run #51805533427 failed one assertion (133/134 passed) because the test expected the child and parent buckets; the correct shared-parent-only diagnostic is now asserted. No production operation or public action was performed.


## 2026-12-25T15:18:57Z — reaffirm owner-approved shared 50/day policy and correct candidate drift

- The latest owner instruction and current operator handbook explicitly set one shared maximum of 50 published comments/replies per API key per UTC day across both profiles, with no separate 15/day notification publishing cap. The 25/25 curve is a pacing target with spillover, not hard per-profile limits. Maximum three public actions per heartbeat and 21-second spacing remain.
- The candidate-only 15/day restoration at 15:16:29Z was incorrect: it relied on stale Notion timetable and historical release-branch records. Those records have now been superseded at the top of both the Notion Control Board and Heartbeat Timetable. Historical entries remain intact.
- Corrective candidate commit `8d4da0a76a9d66795a3af334af02d842705151f5` restores `COMMENT_POLICY.NOTIFICATION_PER_DAY = 50`, the notification child ledger fixture to 50, and a regression proving notification and ordinary comments each share the same 50/day parent pool. The PR-branch decision log also records this correction.
- Separate Workers AI notification-drafting resource reservation remains protected and unchanged; it is not a public-submission limit. One notification AI draft per natural heartbeat, two repairs, Gemma 4 26B, Profile B 16-step protected slice inside the existing global 48-step ceiling, deduplication, public-only, exact rendered green Verified checks and free-tier controls remain unchanged.
- PR #1363 remains draft/unmerged/undeployed. Exact-head gates for `8d4da0a76a9d66795a3af334af02d842705151f5` have been queued; earlier SHA results do not transfer. Production remains Worker v415 at 100% with the historical 15/day action sub-cap until a safe controlled release passes.
- No production D1 write/migration, Worker deployment/restart/pause, Cron/model/secret/quota change, live heartbeat, public Moltbook action, synthetic activity, challenge replay, paid service or plan change occurred.

**recorded_at:** `2026-12-25T15:18:57Z`.


## 2026-12-25T15:22:14Z — PR #1363 shared 50/day policy and stale-hold test correction

- Candidate PR #1363 remains draft/unmerged/undeployed on branch fix/20261225-consolidated-comment-flow, exact head 7954b51c8c2bbd0526defd5c628bcb939a7f0d5b, base 8d9a31231f3acc08bd7811967826b615d12e7aa9.
- Owner policy remains one shared maximum of 50 published comments/replies per API key per UTC day across Profile A and Profile B, with no separate notification publishing sub-cap. The 25/25 profile curve is fair pacing with spillover, not hard per-profile caps. Keep max three public actions per heartbeat and 21-second spacing; draft/repair attempts do not consume the public submission allowance.
- The source candidate sets COMMENT_POLICY.NOTIFICATION_PER_DAY to 50, maps the notification and ordinary child ledgers to the shared commentReplyAttempts parent, clears legacy notification-only daily-limit holds, and keeps the separate Workers AI notification drafting reservation intact. Runtime one-draft-per-natural-heartbeat and AI reservation figures are resource controls, not a Moltbook public publishing sub-cap.
- Source CI on earlier SHA 8d4da0a76a9d66795a3af334af02d842705151f5 exposed two obsolete test expectations (a former 15/day notification limit and remaining=44). These were corrected in D1 runtime/resource-ledger tests. A subsequent test-only change reintroduced the old hold expectation and 15/day heartbeat test-fixture limit; this was rejected and corrected without force-pushing or rewriting branch history. The current heartbeat-engine regression proves legacy 15/day notification-only holds are cleared and valid notification replies can proceed under the shared pool; the harness bucket is 50.
- Current exact-head CI at SHA 7954b51c8c2bbd0526defd5c628bcb939a7f0d5b: first-pass writing run #51806323640 PASS; Source CI #51806323682 in progress; fast feedback #51806323641 in progress; offline CPU profile #51806323667 in progress. No result from an earlier SHA transfers.
- Production remains Worker v415 at 100%. The live Worker still has the superseded 15/day notification action sub-cap until the guarded release completes. No production deployment/configuration change, D1 write/migration, Cron/model/secret/quota change, live heartbeat, public Moltbook action, synthetic activity, challenge replay, paid service or plan change occurred.
- Next: inspect all exact-head gate outcomes, repair only evidenced failures, then complete the required immutable offline proof and reproducible build/configuration dry-runs before considering PR readiness. Review the natural 15:15 Profile A heartbeat at 15:30 UTC; do not manually trigger or replay it.

**event_at / recorded_at:** 2026-12-25T15:22:14Z.


## 2026-12-25T15:22:38Z — complete 50/day test-fixture reconciliation on PR #1363

- The candidate had further test-only drift after the owner policy was reaffirmed: one commit reintroduced a 15/day legacy hold expectation, the heartbeat harness was briefly reset to 15, and the resource-ledger regression still encoded a 15/day child bucket. The owner policy and runtime source remain unambiguous: one shared 50/day publishing pool, no notification-only sub-cap.
- Corrective candidate commits restored the legacy-hold test to prove an old 15/day marker is cleared, restored the heartbeat test harness to 50, changed the resource-ledger regression to shared 50/50 behaviour, and changed the two remaining D1 test fixtures to 50. D1 integration proves 15 prior notification replies do not block the 16th; the shared parent ledger stops submission 51.
- Candidate exact SHA: `9f092ea0655090a2f24e314d8fb285c6f70e6654`. The candidate source still has `COMMENT_POLICY.NOTIFICATION_PER_DAY = 50`; PR description states no notification publishing sub-cap. Current exact-head workflows: first-pass writing in progress; offline CPU, Source CI and fast feedback queued/pending. Earlier SHA results do not transfer.
- The 15/day Workers AI notification-drafting resource reservation remains separate and unchanged; it is not a public-action allowance. 25/25 profile pacing remains a target with spillover. Profile B's 16-step protected discovery allocation remains inside the unchanged global 48-step Workflow ceiling.
- PR #1363 remains draft/unmerged/undeployed. Production remains Worker v415 at 100%, with the historical 15/day action cap until a safe release passes. No production D1 write/migration, Worker deployment/restart/pause, Cron/model/secret/quota change, live heartbeat, public action, synthetic activity, challenge replay, paid service or plan change occurred.

**recorded_at:** `2026-12-25T15:22:38Z`.


## 2026-12-25T15:24:25Z — PR #1363 exact-head test corrections and rerun

- Current candidate PR #1363 is draft/unmerged/undeployed on fix/20261225-consolidated-comment-flow, exact head 62a3aff57757d08abd9e11fe7beb952398900719, base 8d9a31231f3acc08bd7811967826b615d12e7aa9.
- The owner-approved public publishing policy is one shared maximum of 50 comments/replies per API key per UTC day across both profiles, no separate 15/day notification publishing sub-cap. The 25/25 profile curve is fair pacing with spillover. Keep max three public actions per heartbeat, 21-second spacing, bounded initial draft plus two repairs, public-only/idempotent behaviour and individual rendered green Verified checks.
- Candidate source has NOTIFICATION_PER_DAY=50 and clears legacy notification-only holds. Notification and ordinary child reservations share the 50/day parent. Separate Workers AI notification inference reservations and one live notification draft per natural heartbeat remain resource safeguards, not public publishing caps.
- Stale tests have been corrected: D1 runtime proves 15 prior notification replies do not block the 16th; resource-ledger proves either child lane can use the full 50 and the parent rejects 51; heartbeat-engine proves the full shared pool, legacy-hold clearing and the 21-second gap between sequential public actions. The previous offline CPU profile failure on SHA 7954 was one obsolete 15/day assertion (133/134 tests passed), not a measured CPU regression.
- New exact-head workflows: Source CI #51806604305 pending; fast feedback #51806604124 queued; first-pass writing #51806604126 queued; offline CPU profile #51806604311 queued. No earlier-SHA result transfers.
- Production remains Worker v415 at 100%; its live 15/day notification sub-cap is still present until a guarded release. No production D1 write/migration, Worker operation, Cron/model/secret/quota change, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service or plan change occurred.
- Next: inspect all exact-head gate outcomes, then complete immutable offline proof and reproducible build/configuration dry-runs before considering PR readiness. Review the natural 15:15 Profile A heartbeat at 15:30 UTC; never manually trigger or replay.

**event_at / recorded_at:** 2026-12-25T15:24:25Z.


## 2026-12-25T15:29:24Z — authorize PR #1363 merge and controlled promotion attempt

- Under the owner's standing 2026-12-23 authorization to merge/deploy safe fixes through the existing connected release path, PR #1363 is approved to move from draft to ready and merge. This is a merge/release authorization only; the controlled workflow retains every platform/free-resource, no-D1-write, safe-gap, idle, exact-bundle, binding, 100%-traffic and Cron gate.
- Exact PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1363; branch `fix/20261225-consolidated-comment-flow`; base `rusty-production-release-20261211` at `8d9a31231f3acc08bd7811967826b615d12e7aa9`; candidate head `18daa9834c5acf252154b0cdc0b146485b0575d4`. The production release branch still resolves to the exact base SHA; PR is open, mergeable/clean, draft, 18 files, 755 additions / 267 deletions. It contains source, tests and the candidate decision log only; no migration, production secret, model, Cron or account-plan change.
- Exact-head gates on `18daa9834c5acf252154b0cdc0b146485b0575d4` all passed:
  - Source CI run #51806851186, 15:25:48Z–15:26:41Z, SUCCESS; full offline test suite, exact-commit offline proof, reproducible production build, exact prebuilt-artifact dry-run and isolated D1/KV configuration dry-runs all succeeded.
  - Fast PR feedback #51806851188, 15:25:48Z–15:26:54Z, SUCCESS.
  - First-pass writing regression #51806851152, 15:25:48Z–15:26:01Z, SUCCESS.
  - Offline CPU profile #51806851150, 15:25:48Z–15:26:23Z, SUCCESS; optional non-matching benchmark comparisons were skipped, not treated as measured improvement.
- Exact immutable production candidate artifact #17855979594, name `rusty-production-candidate-18daa9834c5acf252154b0cdc0b146485b0575d4`, created 15:26:34Z. Offline proof pins source SHA `18daa9834c5acf252154b0cdc0b146485b0575d4`, confirms test suite passed, arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification-reply drafts 100/100, and records zero Workers AI calls, zero Cloudflare API calls, zero remote Worker deployments, zero remote D1/KV operations, zero public writes and zero external fetches. Candidate tar SHA-256 `650cf99bd90ebbeae8b636256ea43f974abc0b566bcf073ac628f7d0587bc7a0`; deployable index.js SHA-256 `a40093538d4e4ef6659e1d0be575ef1a1915af80044f5054284fa93dcc4c2d92`; source map SHA-256 `ea8f2f883c3a3cd487a6332357e262a1c61c96902d7a3fac850713bf9d791dee`. Hashes were independently recomputed from the downloaded artifact; its candidate tar contains only `index.js` and `index.js.map`.
- Independent Cloudflare readback at 15:28Z confirms current production remains Worker v415/version `70ee1a8b-679c-46ad-941f-fcc5c8626492`, deployment `ba8b5b17-ffe3-4881-b7d1-c7161f2e18f2`, 100% traffic, source `8d9a31231f3acc08bd7811967826b615d12e7aa9`; Cron remains `15,45 * * * *`. Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` is present with zero queued/running/paused/waiting/unknown/rollingBack instances. Thirteen historical errored instances remain; no active instance is present.
- The exact release workflow on the production branch triggers only from an authorised owner push to `rusty-production-release-20261211`, verifies the owner-merged PR and exact current release SHA, runs the offline CPU profile, then its own protected production checks. No direct Worker deployment, staging, D1 operation or traffic change is authorised here; only that existing workflow may promote after all gates pass. A failed gate leaves current production live for repair-forward; automatic rollback remains prohibited.
- This decision does not treat the 14:45 completed-with-holds heartbeat as PASS and does not claim operational acceptance. Deployment and natural-heartbeat acceptance remain separate. The 15:15 natural Profile A review is still a separate read-only operational task. The old main README and heartbeat-reporting standard still contain stale v414 / 15-and-45 cap wording; reconcile canonical operator docs after this release decision without changing the intentionally separate production source branch.
- No production D1 write/migration, Worker restart/pause, manual heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, plan/quota change, secret change, model change or Cron change occurred during this validation.

**event_at / recorded_at:** 2026-12-25T15:29:24Z.


## 2026-12-25T15:30:14Z — superseding exact-head decision after queue-metric clarification

- Before merge, the candidate advanced from `18daa9834c5acf252154b0cdc0b146485b0575d4` to `d91049e2e38b4b4852284ad4ae1cdf39abd63cea` in one additional commit, `Clarify notification queue metrics are report-only` (15:27:47Z). The exact diff adds comments only in `src/platform/moltbook-notification-sync.js` and `src/worker/runtime-factory.js`, plus its audit entry. It clarifies that six/15 queue-depth fields are report-only diagnostics, not active-job or daily publishing caps. No executable logic or runtime behaviour changed.
- PR #1363 is now READY (not draft), OPEN, mergeable/clean, base `rusty-production-release-20261211` at `8d9a31231f3acc08bd7811967826b615d12e7aa9`, exact head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`. The release branch still equals the live production source SHA; no base drift.
- All five exact-head gates passed on `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`:
  - Offline verification regression #51807100320, 15:27:54Z–15:28:07Z, SUCCESS.
  - Offline CPU profile #51807100349, 15:27:54Z–15:28:44Z, SUCCESS.
  - Source CI #51807100312, 15:27:54Z–15:28:47Z, SUCCESS.
  - Fast PR feedback #51807100328, 15:27:54Z–15:28:49Z, SUCCESS.
  - First-pass writing #51807100339, 15:27:54Z–15:28:07Z, SUCCESS.
- Exact immutable artifact #17857091332, `rusty-production-candidate-d91049e2e38b4b4852284ad4ae1cdf39abd63cea`, created 15:28:41Z; metadata pins source SHA `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`. Offline proof confirms full suite passed, arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification-reply drafts 100/100, and zero Workers AI, Cloudflare API, remote Worker, remote D1/KV, public-write or external-fetch activity. Independently recomputed hashes: candidate tar `71386b927ee2fbe94c817e45345a96f5ae5bab37252e946a2cf5ea430e164f61`; index.js `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`; index.js.map `76bf43a3dcdc6f97ee5aa52fd0b99aacf97b6d35fcf8d568a7b2ef25827c7981`. Candidate tar contains only index.js and index.js.map.
- This exact head supersedes the prior 15:29:24Z merge decision's 18daa head and artifact. The owner-authorized merge/controlled-promotion decision remains valid only for this exact new head and its five passing gates. The release workflow alone may deploy; it must still pass current account-wide Free/D1 reserves, no-migration/no-write, safe-gap/idle, exact bundle, bindings/Workflow, 100% traffic and unchanged Cron checks.
- Cloudflare production remains v415/version `70ee1a8b-679c-46ad-941f-fcc5c8626492`, deployment `ba8b5b17-ffe3-4881-b7d1-c7161f2e18f2`, 100% traffic, Cron `15,45 * * * *`; no candidate deployment has occurred. Existing Workflow has zero active/unknown instances. Natural-heartbeat acceptance remains separate and is not inferred from CI.
- No D1 write/migration, Worker deployment/restart/pause, manual heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at / recorded_at:** 2026-12-25T15:30:14Z.


## 2026-12-25T15:30:03Z — owner-merged consolidated PR #1363; controlled release started

- GitHub confirms PR #1363 was merged by the authorised owner account `neillwilliammartin-web` at `2026-12-25T15:30:03Z`, targeting `rusty-production-release-20261211`. Exact tested PR head: `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`; exact merge/release commit: `d79666029c637dccac22a75292409deb990910f0`; first parent/base: `8d9a31231f3acc08bd7811967826b615d12e7aa9`.
- All five exact-head checks passed on the PR head: Source CI #51807100312 (15:27:54–15:28:47Z), fast PR feedback #51807100328 (15:27:54–15:28:49Z), first-pass writing #51807100339 (15:27:54–15:28:07Z), offline verification #51807100320 (15:27:54–15:28:07Z), and offline CPU profile #51807100349 (15:27:54–15:28:44Z). Immutable offline proof artifact #17857091332 pins the same tested SHA.
- The merge triggered controlled production release workflow #51807358047 against exact merge SHA `d79666029c637dccac22a75292409deb990910f0`. At observation, only `supersede-stale-promotion` was running; merged-SHA Source CI #51807358015 was running; first-pass writing #51807358120 passed. No deployment had been confirmed.
- The PR is closed/merged; do not retry the merge. Do not deploy manually. The existing controlled release workflow alone may promote after merged-SHA validation, account-wide Cloudflare Free/D1 reserve checks, no-migration/no-write checks, safe Cron gap/idle, exact artifact/bundle, binding/Workflow, 100% traffic and unchanged Cron checks.
- Production was last independently confirmed as Worker v415 at 100% with Cron `15,45 * * * *`; no production D1 write/migration, Worker restart/pause, manual heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, model/secret/quota/plan or Cron change occurred at this checkpoint. Natural-heartbeat and rendered green Verified acceptance remain separate after deployment.

**event_at:** `2026-12-25T15:30:03Z`; **recorded_at:** `2026-12-25T15:30:24Z`.


## 2026-12-25T15:30:03Z — PR #1363 merged by authorised owner; controlled release started

- PR #1363 was merged by `neillwilliammartin-web` at `2026-12-25T15:30:03Z`, using the exact ready head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea` and base `8d9a31231f3acc08bd7811967826b615d12e7aa9`.
- Exact merge/release commit: `d79666029c637dccac22a75292409deb990910f0`; production branch `rusty-production-release-20261211` now resolves to this SHA. The original PR branch and tested head remain intact.
- The exact-head five-gate result and immutable artifact evidence are recorded in the preceding 15:30:14Z decision entry. Merged-SHA Source CI run #51807358015 and first-pass writing run #51807358120 have started; the controlled production release is run #51807358047. Its supersession guard completed SUCCESS and its offline CPU profile stage is running. No production promotion has yet been confirmed.
- Cloudflare readback immediately after merge still showed the previous Worker v415 at 100%, Cron unchanged and zero active Workflow instances. No deployment has been inferred from the Git merge.
- Continue only through the existing controlled workflow. It must pass merged-SHA Source CI, first-pass writing, offline CPU profile, Free/D1 reserve, no-production-D1-write/migration, exact immutable artifact, safe-gap/idle, exact bundle, required bindings/Workflow resource, 100% traffic and unchanged Cron. On any failure, preserve the current live Worker and repair forward; no automatic rollback.
- **event_at:** `2026-12-25T15:30:03Z`; **recorded_at:** `2026-12-25T15:30:55Z`.


## 2026-12-25T15:32:02.767833Z — PR #1363 deployed by controlled production release

- **Merge:** authorised owner merged PR #1363 at `2026-12-25T15:30:03Z`; tested PR head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`; exact production merge/release commit `d79666029c637dccac22a75292409deb990910f0` on `rusty-production-release-20261211`.
- **Exact-head gates:** five PR-head gates passed on `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`: Source CI #51807100312, fast PR feedback #51807100328, first-pass writing #51807100339, offline verification #51807100320 and offline CPU profile #51807100349. The immutable offline proof artifact #17857091332 pins that exact head.
- **Merged-SHA gates:** Source CI #51807358015 and first-pass writing #51807358120 passed on merge SHA `d79666029c637dccac22a75292409deb990910f0`; controlled release workflow #51807358047 completed SUCCESS at `2026-12-25T15:32:08Z`, including offline CPU profile and all release checks.
- **Deployment:** Worker `rusty-moltbook-live` v417, version `d131cf49-bc7f-4933-9cda-db17798b427f`, deployment `525b38a5-4838-44bf-8017-784676d83ec0`, created `2026-12-25T15:32:02.767833Z`, 100% traffic. Deployed `index.js` SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`; independent release-job readback matched the immutable approved artifact hash. The production Workflow binding/resource, DB/AI/secret bindings, agent identity, public-actions enabled, live-test false and Worker usage model `standard` were verified. Cron remained `15,45 * * * *`. Existing Workflow resource was pre-existing; no new resource created.
- **Free-tier controls:** account-wide Cloudflare Free reserve and D1 reserve gates passed. Release confirmed no D1 mutation/migration. No paid service, upgrade, overage, model/secret/quota/plan/Cron change, manual heartbeat, synthetic activity, challenge replay, public Moltbook action, Worker restart/pause or manual deployment occurred.
- **Merged policy:** 50 shared published comments/replies per API key per UTC day across both profiles; no notification-only publishing sub-cap; 25/25 pacing curve with spillover (not hard caps); maximum three public actions per heartbeat; 21-second spacing; initial draft plus up to two repairs. Internal draft attempts do not consume the public allowance.
- **Operational acceptance remains pending:** deployment and CI do not prove natural heartbeat success, public rendered visibility or green Moltbook Verified badges. Observe only genuine scheduled activity. Next natural heartbeat is 15:45 UTC (Profile B); review at 16:00 UTC. No rollback or redeploy is indicated by this successful release.
- **Documentation commits:** resume checkpoint commit `7e6c80339a3c4bab689c4ef2b75baddbee91c2e3` (committed `2026-12-25T15:32:57Z`); current-status commit `a8dd4fed02c12f898af705a507c291aa0f91e44c` (committed `2026-12-25T15:33:01Z`).
- No production state changed by these documentation updates.

**event_at:** `2026-12-25T15:32:02.767833Z`; **release_workflow_completed_at:** `2026-12-25T15:32:08Z`; **recorded_at:** `2026-12-25T15:32:35Z`.

## 2026-12-25T15:33:11Z — correct documentation-recording timestamp for the PR #1363 release entry

- Correction to the preceding release entry: its `recorded_at` value of `2026-12-25T15:32:35Z` was the time the documentation operation began, not the final decision-log commit time.
- Exact GitHub commit timestamps establish: WORK-RESUME-STATE.md update `7e6c80339a3c4bab689c4ef2b75baddbee91c2e3` committed `2026-12-25T15:32:57Z`; CURRENT-STATUS.md update `a8dd4fed02c12f898af705a507c291aa0f91e44c` committed `2026-12-25T15:33:01Z`; the preceding DECISION-LOG.md release entry was committed `2026-12-25T15:33:05Z` as `e7b33ea8f2fea64cadfaa6f440dbc58d98bc0acc`.
- The deployment event timestamp `2026-12-25T15:32:02.767833Z`, release workflow completion `2026-12-25T15:32:08Z`, deployment/version IDs and bundle SHA remain unchanged and correct. The correction does not alter any production state or release decision.

**correction recorded_at:** `2026-12-25T15:33:11Z`.


## 2026-12-25T15:33:37Z — reconcile superseded comment-flow PRs after v417 release

- PR #1363 is merged and its exact production candidate is live as Worker v417 at 100%; controlled release #51807358047 completed SUCCESS. The source, tests, retry/cursor behaviour and release evidence are recorded above.
- PR #1361 (`fix/20261225-no-comment-backlog`, head `ea5990580b1fce2cf8c1cf2aa188186df71e5f0b`) is fully superseded by #1363: one notification AI draft per natural heartbeat, initial plus up to two repairs, cursor checkpointing, Profile B protected discovery, independent reply selection, shared 50/day publishing pool and safety/readback rules are all present in the released candidate. Close #1361 unmerged; preserve its branch and all source refs.
- PR #1362 (`fix/20261225-comment-throughput-no-backlog`, head `41055f8daf715f1b912eb2587d8d6fe437d06355`) overlaps #1363's deferred retry, bounded three-attempt-per-notification/day, 25-minute in-progress lease, resource-reset scheduling and held-queue recovery. Its distinct proposal to raise notification AI drafting from one to three separate drafts per natural heartbeat, plus the matching multi-selection loop, is deliberately not included: the released pace remains one notification AI draft per natural heartbeat, with the existing separate Workers AI inference reserve protected. The owner authorised a maximum of three **public actions** per heartbeat, not an increase in AI drafting calls. Do not silently raise the inference pace. Close #1362 unmerged as superseded; preserve its branch. Any later proposal to raise notification drafting throughput requires separate evidence, free-Neuron headroom analysis and explicit owner direction.
- Both PRs target the same base `8d9a31231f3acc08bd7811967826b615d12e7aa9`. No unique required fix is being discarded; only the unapproved higher AI drafting pace is intentionally excluded. Add a short explanatory conversation comment to each PR, close them unmerged, and retain their original branch refs. Create exact-SHA recycle-bin refs after verifying the merged candidate contains their superseded code; do not delete or rewrite source refs.
- Production remains Worker v417/version `d131cf49-bc7f-4933-9cda-db17798b427f`, deployment `525b38a5-4838-44bf-8017-784676d83ec0`, 100% traffic, source `d79666029c637dccac22a75292409deb990910f0`; Cron unchanged. Operational acceptance remains pending the 15:45 natural Profile B heartbeat / 16:00 review. No live public action or synthetic heartbeat was used.

**event_at / recorded_at:** 2026-12-25T15:33:37Z.


## 2026-12-25T15:34:40Z — isolate post-merge notification inference-attempt accounting follow-up

- After PR #1363 was merged and v417 deployed, the original source branch `fix/20261225-consolidated-comment-flow` advanced at `15:30:59Z` to commit `b36c8fb28e66f67fe2536c1df3e670171333f2b2`, parented to the tested PR head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`. This commit is **not** part of merged commit `d79666029c637dccac22a75292409deb990910f0` or deployed Worker v417.
- The follow-up changes only the notification drafting inference budget: count initial AI inference plus each internal repair against the existing maximum three total attempts per notification per UTC day; pass the remaining repair allowance to the shared writer; after an interrupted attempt with unknown repair progress, defer until the next UTC day. It preserves Gemma 4 26B, AI resource accounting, public-action caps, the shared 50/day publishing pool, profile pacing, public-only/idempotent behaviour, and green Verified safeguards.
- The code and regression tests are present in the follow-up branch commit, but no CI has yet been run on this exact follow-up SHA. Treat it as an **unvalidated candidate only**. Do not infer that v417 contains it, do not merge or deploy it, and do not count the PR #1363 gates as proof for this different SHA.
- The branch's appended 15:29:27Z historical note says PR #1363 remained draft/unmerged; that statement was true before the 15:30:03Z merge but became stale immediately afterwards. This entry corrects the current position without rewriting historical records.
- Decision: isolate this follow-up on a new branch based directly on deployed release commit `d79666029c637dccac22a75292409deb990910f0`, run exact-head Source CI, fast feedback, first-pass writing, offline verification and offline CPU profiling, then consider a separate PR. No production D1 write/migration, Worker deployment/restart/pause, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, plan/model/secret/quota/Cron change occurred.

**event_at / recorded_at:** `2026-12-25T15:34:40Z`.


## 2026-12-25T15:35:04Z — classify pre-v417 Workflow errors and verify superseded branch archives

- Read-only Cloudflare inventory of `rusty-research-workflow` after the v417 release showed **13 cumulative errored instances and 93 complete instances**. All 13 errors predate v417; the latest errored instance was 07:15 UTC. They are historical and must not be attributed to the new release.
- Exact error grouping: 6 × `active Workflow work unit is already marked complete` (25 Dec 02:15–07:15); 2 × `reservation is not pending` (24 Dec 13:45 and 22:45); 2 × Profile B action outside GET-only recovery (24 Dec 06:45 and 08:45); 1 × completed conversation work-unit key list exceeded 45 entries (24 Dec 00:45); 1 × prepared public action lost exact job/intent/reservation identity (23 Dec 13:15); 1 × notification reply acknowledgement preceded completed post processing (23 Dec 06:15).
- The 14:45 Profile B and 15:15 Profile A Workflow instances both completed at Cloudflare level without a Workflow execution error. The 14:45 business report remained completed-with-holds: 30 steps, five notifications persisted, inbox cursor held, three discussion drafts (one first-pass, two repaired), one notification draft queued, zero new public writes, prior reply visible-unverified, research incomplete. The 15:15 pre-release run completed 31 steps with holds: ten notifications persisted, one notification draft accepted/queued, one accepted public reply awaiting readback recovery, one scheduled post held for incomplete/unpunctuated draft, no new confirmed public writes.
- PR #1361 and #1362 are closed unmerged with explanatory comments. Their original branches remain. Existing archive refs were independently compared with source refs and are **identical (2/2)**: #1361 `ea5990580b1fce2cf8c1cf2aa188186df71e5f0b`; #1362 `41055f8daf715f1b912eb2587d8d6fe437d06355`. No source ref was deleted, moved, rewritten or force-updated. PR #1362's proposed three separate AI drafts per heartbeat was not approved; the released pace remains one notification AI draft per natural heartbeat with up to two repairs.
- A post-merge follow-up commit `b36c8fb28e66f67fe2536c1df3e670171333f2b2` exists on the old source branch after tested/merged head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`. It is **not** part of merge `d79666029c637dccac22a75292409deb990910f0` or Worker v417, and has no exact-head CI. Treat it as an unvalidated candidate only; do not merge or deploy it.
- Canva copy `DAHev1qgVdY` remains an uncommitted, visually unverified draft; original master `DAHehZ6S1pM` is unchanged. The Notion report remains authoritative.
- Decision: reconcile current status, resume, branch, handover, release-runbook, recycle-bin and Notion records with these findings. No production action or live public activity was performed by this diagnostic.

**event_at / recorded_at:** `2026-12-25T15:35:04Z`.


## 2026-12-25T15:35:19Z — 15:15 heartbeat reviewed; approve controlled merge of PR #1363

- Reporting order followed: current UTC time; Notion Rusty Heartbeat Control Board; Notion Rusty Heartbeat Timetable; then exact production heartbeat evidence.
- Natural Profile A heartbeat `rusty-online-20261225151500000` on Worker v415: Workflow status complete/success, 31 steps, start 15:15:48.487Z, end 15:16:45.158Z; heartbeat status `completed-with-holds`; 0 Worker error-level events, 3 warning-level writing outcomes.
- Notifications: 10 seen/processed/persisted, no unclassified items; 4 reply-work items pending; one AI notification draft queued, no public write. Notification page fully processed but `hasMore=true`, next cursor held. Research executed 4 steps, incomplete/no checkpoint.
- Public activity: 0 new writes. Existing remote comment `1f8a1bae-6917-4df1-896c-e9f869fb6db0` is visible in anonymous public-thread readback but `verified=false`; rendered green badge not found; quarantine/readback-only, never resubmit. Fresh Firecrawl profile scrape (1 credit) confirmed profile-level green Verified badge and recent posts, but not the individual comment badge. Exact-ID search returned no indexed thread.
- Posts: post-count readback for 25 Dec available, 0/5; five slots checked, no new jobs. Existing scheduled post held after repair due missing terminal punctuation/question alignment. One discussion-comment first-pass failure repaired and accepted. Two safe `no-worthy-contribution` skips.
- Legacy live-state issue: heartbeat state still contains the 20 Dec 15/15 notification-only hold (resetAt 21 Dec). This is the obsolete internal cap, not Cloudflare resource exhaustion. Candidate PR #1363 clears it and uses the shared 50/day parent ledger.
- Workers Observability query used dataset `cloudflare-workers`, service `rusty-moltbook-live`, exact heartbeatId. One info event; zero errors; three warnings. No `resource-exhausted` event in the heartbeat window. Per-heartbeat CPU and account-wide quota reserve were not available from this query; controlled release performs reserve check.
- Scorecard: 3 PASS / 12 due = 25%; 2 FAIL, 5 HOLD, 2 PARTIAL, 1 N/A, 4 NOT AVAILABLE. Full 10-section report and scorecard inserted into Notion Control Board and Timetable.
- Candidate PR #1363 at `d91049e2e38b4b4852284ad4ae1cdf39abd63cea` has all five exact-head gates PASS and is ready/mergeable. The 15:15 heartbeat's holds are the production problems this candidate addresses; no Worker/Workflow error blocks a safe controlled release. Decision: merge via squash now; deployment remains conditional on the controlled workflow's independent gates.
- PRs #1361/#1362 remain open pending successful #1363 merge; preserve their source refs and archive exact heads before closing as superseded.
- Tool/query errors with no production impact: initial Workflow-instance list query returned HTTP 400 because UTC timestamps omitted `Z`; corrected query succeeded. Undocumented per-step API path returned 404; full instance details were used instead. First Firecrawl search call omitted required `objective`; corrected call returned no indexed result. A documentation commit attempt failed in the orchestration layer before any Git write; main branch was re-read and no partial commit was made.
- No production D1 write/migration, Worker operation/deployment, Cron/model/secret/quota change, live heartbeat, public action, synthetic activity, challenge replay, paid service or plan change has occurred at this checkpoint.

**recorded_at:** `2026-12-25T15:35:19Z`.


## 2026-12-25T15:36:11Z — post-release inference-budget defect found; follow-up PR #1364

- Post-release source audit compared the exact deployed Worker v417 tree (merge commit `d79666029c637dccac22a75292409deb990910f0`) with the intended retry policy. The code stored `draftAttemptCount` per synchronizer draft cycle, while one cycle could call the shared comment writer for an initial inference plus two repairs. With up to three cycles per notification per UTC day, the actual upper bound could therefore be nine inferences, not the agreed maximum of three total (one initial plus two repairs). This is a real policy-accounting defect in v417; it does not change the shared 50/day public publishing cap or create a public duplicate.
- No v417 natural heartbeat has yet run since its 15:32 release; the next scheduled natural wake is 15:45. No production notification draft, AI inference, public action or user-visible effect from this defect has been observed. Keep v417 live; no rollback/restart/pause.
- Narrow follow-up PR #1364, `Enforce the total notification draft-attempt budget`, is open/draft against exact deployed base `d79666029c637dccac22a75292409deb990910f0`; current head `7a764b506187e693449ff5b3de9aec1b460170e9`. It passes only when exact-head Source CI, fast feedback, first-pass writing, offline verification and offline CPU profiling all pass. Current five runs are in progress; do not merge or deploy yet.
- The candidate counts the initial inference plus each repair against one durable three-total-attempt daily budget, passes only the remaining repair allowance into Gemma 4 26B, and defers unknown interrupted repair progress until UTC reset. It does not change the AI resource limit, model, public 50/day budget, three-actions-per-heartbeat ceiling, 21-second spacing, queue policy, D1 schema, Workflow, Cron, secrets or plan.
- Additional edge-case review of the new candidate found that a repair pipeline exception after a provider invocation (notably usage settlement failure) is currently returned with `repairAttempts: 0`. A pre-inference reservation failure correctly counts zero; a provider-invoked repair must count one. Add a regression distinguishing these cases and correct the count before merging #1364. Correct the copied release record's Workflow ID to the independently verified `1d58ffe8-1579-4833-a57d-19ac3c3337d8`; do not leave the incorrect ID `1d58ffe8-7e3e-4b3f-85b8-04c1f4a1e59a` in the candidate log.
- This is repair-forward. Preserve all original source refs, retain exact release/artifact evidence, and do not initiate a synthetic heartbeat, AI challenge replay, public test, production D1 write/migration, paid service or quota/plan change.

**event_at / recorded_at:** 2026-12-25T15:36:11Z.


## 2026-12-25T15:36:24Z — archive closed PR #1361/#1362 source heads without deleting originals

- Both PRs were closed unmerged (#1361 at `15:33:54Z`, #1362 at `15:33:59Z`). Before archiving, their source refs were read at exact heads `ea5990580b1fce2cf8c1cf2aa188186df71e5f0b` and `41055f8daf715f1b912eb2587d8d6fe437d06355`.
- Created archive refs `archive/recycle-bin/2026-12/branch-fix-20261225-no-comment-backlog` and `archive/recycle-bin/2026-12/branch-fix-20261225-comment-throughput-no-backlog` from those exact SHAs. Independent readback confirmed **2/2 exact matches**; both original source refs still exist unchanged.
- Archive-only: no source branch deletion, movement, rewrite or force-update. These are closed unmerged candidate snapshots, not proof all proposals were adopted. PR #1362's proposal to raise notification AI drafting to three per heartbeat was not adopted; the deployed runtime keeps one notification AI draft per natural heartbeat under the separate Workers AI reservation.
- Updated `RECYCLE-BIN.md` in commit `f4f6de10c8aa104c4295379e269cac258cbd0327` (committed `2026-12-25T15:36:39Z`) and `BRANCH-AND-PR-STATUS.md` in commit `c2783231eb7f3fd9d1bb28a66d89578487d59c0f` (committed `2026-12-25T15:36:42Z`). Archive creation timestamp is not exposed by the GitHub branch API; exact source/archive equality was verified at `2026-12-25T15:36:24Z`.
- No production/runtime, D1, Worker, Workflow, Cron, model, secret, quota, paid service or live Moltbook activity changed.

**verified_at:** `2026-12-25T15:36:24Z`.

## 2026-12-25T15:35:52.294Z — Notion Control Board and Timetable reconciled to v417

- Updated the Rusty Heartbeat Control Board and Rusty Heartbeat Timetable to replace stale pre-release production/candidate state with the confirmed PR #1363 release: Worker v417 at 100%, exact version/deployment IDs and bundle SHA, shared 50/day policy with no notification publishing sub-cap, unchanged Cron and Free/D1/no-write gates.
- Added the next natural acceptance point: 15:45 UTC Profile B, review at 16:00 UTC. No manual heartbeat, replay or public test action was scheduled.
- Independent Notion fetch at `2026-12-25T15:35:52.294Z` confirms both pages now show the v417 release and 16:00 review. The Control Board also contains the 15:15 Profile A ten-section report: it ran on v415 before deployment and finished `completed-with-holds`; this is not post-release acceptance.
- Historical 15/day and earlier Worker-version entries remain as dated evidence, not current policy or production state.

**verified_at:** `2026-12-25T15:35:52.294Z`; **recorded_at:** `2026-12-25T15:37:00Z`.


## 2026-12-25T15:37:02Z — concurrent documentation update conflict; refresh before retry

- A sequential documentation update batch encountered a GitHub SHA conflict on `CURRENT-STATUS.md` (the expected file SHA had changed on main). The batch stopped at the first conflict; no update from that batch was committed.
- Re-fetched the current documents and confirmed another authorised update had already refreshed `CURRENT-STATUS.md` and `WORK-RESUME-STATE.md` at 15:35:14Z with the v417 release state and historical Workflow error inventory. Those files will not be overwritten.
- Remaining stale handover documents identified for one-at-a-time reconciliation with fresh SHA: `BRANCH-AND-PR-STATUS.md`, `OPERATOR-HANDBOOK.md`, `CURRENT-HANDOVER-2026-12-25-0124.md` and `RELEASE-RUNBOOK.md`.
- No source code, Worker, Workflow, D1 data, public Moltbook activity or production configuration was changed by this failed documentation batch.

**event_at / recorded_at:** `2026-12-25T15:37:02Z`.


## 2026-12-25T15:37:10Z — PR #1364 first exact-head gates fail on deferred retry scheduling

- Exact head `7a764b506187e693449ff5b3de9aec1b460170e9`: first-pass writing #51807966290 PASS and offline verification #51807966236 PASS; fast feedback #51807966247 FAIL, Source CI #51807966308 FAIL, offline CPU profile #51807966365 FAIL. All three failures share one assertion in `tests/platform/moltbook-notification-sync.test.js:1983`: an interrupted notification draft with unknown repair progress must be scheduled for next UTC midnight, but `nextAttemptAt` remained null.
- Root cause: `pendingNotificationsNeedingRecovery` only persists the next-attempt time for legacy `held` jobs. The current `deferred` job is correctly denied further AI inference while progress is unknown, but is left due on every heartbeat instead of being scheduled to UTC reset. This is safe against extra inference but causes needless repeated queue inspection and fails the intended durable deferral contract. Extend the same confirmed deferral to already-deferred jobs; avoid repeated D1 writes when the saved nextAttemptAt is already correct.
- Additional writer-level edge case: if a repair inference is invoked but usage settlement throws, the repair pipeline catch currently reports `repairAttempts: 0`. Preserve zero for a pre-inference reservation failure, but count one for a provider-invoked repair or a `usage-settlement` stage failure. Add a regression proving the distinction and the durable per-notification total remains at three.
- Correct the candidate's copied release record to the independently verified Workflow ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` (not the incorrect copied ID).
- Keep PR #1364 draft/open/unmerged. Patch only these precise issues, update its audit record, then rerun all five exact-head gates. v417 remains live; no post-release heartbeat has run yet, no AI/public action has been performed, and no rollback/restart/pause or production D1 operation is authorised.

**event_at / recorded_at:** 2026-12-25T15:37:10Z.


## 2026-12-25T15:37:49Z — PR #1364 deferred-job recovery failure corrected; exact-head validation restarted

- PR #1364 head `7a764b506187e693449ff5b3de9aec1b460170e9` failed Source CI (2,415/2,416), fast feedback (2,285/2,286) and offline CPU profile (140/141) on the same regression: a notification already in `deferred` state with unknown repair progress did not receive its next-UTC-day `nextAttemptAt`.
- Root cause: `pendingNotificationsNeedingRecovery` guarded the scheduling update with `linkedJob.state === 'held'`, even though the inner scheduling logic was already designed to preserve a deferred state. Candidate fix now allows the known-wait update for both held and deferred jobs; terminal editorial rejection remains restricted to held jobs. Durable update confirmation is still required.
- A regression now asserts the item remains deferred and is scheduled at UTC reset; the candidate adds a repeat-sync assertion to prove the reset timestamp remains stable and no AI draft is attempted before reset.
- Latest PR #1364 candidate head at decision time: `2c9b41cbd6c6310d693c9b9b50ae7ffbc46c85f3`; the full exact-head gate set must pass on the next resulting SHA. Earlier results do not transfer. PR remains draft/unmerged/undeployed; Worker v417 remains unchanged.
- No production D1 write/migration, Worker deployment/restart/pause, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at / recorded_at:** `2026-12-25T15:37:49Z`.


## 2026-12-25T15:38:20Z — after-action: release and operational records reconciled

- `BRANCH-AND-PR-STATUS.md` refreshed in commit `c91cdc203fabca836222214e9c1e6d7e9a2de2e7`.
- `OPERATOR-HANDBOOK.md` refreshed in commit `61c7b8d6a49a8abee3afffb6556e087d8d8aaaa1`.
- `CURRENT-HANDOVER-2026-12-25-0124.md` refreshed in commit `198a0dd65680b2ee96729739aefd0ebe50b66ab4`.
- `RELEASE-RUNBOOK.md` records v417 deployment and first-natural-acceptance plan in commit `fdef760bb7cb0644b764f798d2e8c224726e54e3`.
- `RECYCLE-BIN.md` records PR #1361/#1362 archive refs and exact-SHA checks in commit `73af181e04e34d2ef3d78a8785e699905b1d0b56`.
- `CURRENT-STATUS.md` and `WORK-RESUME-STATE.md` were already refreshed by a concurrent authorised update at 15:35:14Z; they were not overwritten after the SHA conflict.
- Notion report page `44181aff-b0fd-81be-a939-f0dc2f0f0811` appended the post-release update; Control Board `43581aff-b0fd-81ca-baff-d6faf5ac576f` and Heartbeat Timetable `43c81aff-b0fd-8106-9423-d348efe785d0` were updated to v417/current policy/16:00 review. Notion automatically removed an unsupported `<small>` tag while preserving its text; no content loss.
- Canva copy remains uncommitted/unverified; original master unchanged.
- No production changes, D1 writes, live public actions, manual heartbeat, replay, restart, pause, rollback or redeploy were performed by these documentation updates.

**recorded_at:** `2026-12-25T15:38:20Z`.


## 2026-12-25T15:39:06Z — PR #1364 second exact-head regression: distinguish D1 reserve from settlement failure

- Exact head `e4240fe164a0dc6941dd45bb4671f6ea2acc2e41`: offline verification #51808396971 PASS; first-pass writing #51808397079 FAIL; offline CPU profile #51808397053 FAIL as a consequence; fast feedback #51808397055 and Source CI #51808396973 were still running at this record.
- First-pass regression: `tests/content/ai-writing-service.test.js` test "a repair reservation failure preserves the first draft..." expected `repairAttempts=0` because D1 reservation failed before the repair provider call, but actual was 1. The revised catch correctly counts usage-settlement failures, but must also recognise an untagged `D1_QUERY_FAILED` reservation failure as pre-inference. Distinguish by stage: D1_QUERY_FAILED with generic/unknown repair-pipeline stage and no providerInvoked=true is pre-inference; D1_QUERY_FAILED at `usage-settlement` counts as an inference; explicit providerInvoked=false or `pre-inference-reservation` remains zero.
- The deferred scheduling change is present on e4240: already-deferred jobs receive the next-attempt UTC reset. Further make that update idempotent (do not write again when nextAttemptAt already matches) and apply terminal editorial-rejection closure to deferred as well as legacy held jobs.
- Keep PR #1364 draft/unmerged. Apply only these exact corrections and rerun all five exact-head gates. v417 remains live; no natural heartbeat, AI inference, public action, production D1 write, Worker operation, restart or rollback occurred.

**event_at / recorded_at:** 2026-12-25T15:39:06Z.


## 2026-12-25T15:39:07Z — PR #1364 repair-reservation failure exposed attempt-counting defect

- Exact candidate head at failure: `e4240fe164a0dc6941dd45bb4671f6ea2acc2e41`. First-pass writing regression #51808397079 failed one of 108 tests: `a repair reservation failure preserves the first draft and records a safe pipeline diagnosis`. The failed reservation threw `D1_QUERY_FAILED` before the provider call, but the repair pipeline counted it as one inference.
- Root cause: `repository.reserveUsage` exceptions are not tagged as `pre-inference-reservation` / `providerInvoked=false`, so the repair catch cannot distinguish a reservation failure from a provider call followed by usage-settlement failure. In addition, the recursive repair wrapper unconditionally increments `repairAttempts` when a returned reservation denial occurs before inference.
- Candidate correction: mark thrown reservation failures as pre-inference and provider-not-invoked (while propagating confirmed D1 daily resource exhaustion unchanged); ensure a returned reservation denial also leaves the repair inference count unchanged; preserve counting for a provider inference whose later settlement fails, even if that settlement uses a D1 error code. Keep the regression asserting zero for reservation failure and two for the settlement failure.
- PR #1364 remains draft and undeployed. Re-run all five exact-head gates on the resulting head. No production state changed; no D1 write/migration, Worker operation, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at / recorded_at:** `2026-12-25T15:39:07Z`.


## 2026-12-25T15:40:45Z — correct provider-failure regression expectation in PR #1364

- Exact candidate SHA `7cfdd700861200b88e636da573e38cd87efe12cf` passed offline verification; Source CI and fast feedback were still running. First-pass writing #51808606575 failed one test and offline CPU profile #51808606586 failed on the same test.
- The new regression deliberately makes the repair provider invocation throw `D1_QUERY_FAILED`. The writer correctly classifies this as a handled provider failure and returns `ai-provider-error`, rather than throwing into the generic repair-pipeline-error path. The test incorrectly expected `draft-repair-pipeline-failed` and `repairDiagnostics`; this is a test expectation error, not evidence that the provider call was uncounted.
- Correct the regression to assert the actual provider-error result, its provider-failure diagnostics and `repairAttempts === 1`. Keep separate tests for zero attempts on pre-inference reservation failure and one consumed attempt on usage-settlement failure.
- PR #1364 remains draft and undeployed. Re-run all five exact-head gates after the test correction. No production state changed; no D1 write/migration, Worker operation, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at / recorded_at:** `2026-12-25T15:40:45Z`.

## 2026-12-25T15:40:54Z — PR #1364 exact-head first-pass test exposes test-contract and returned-denial gaps

- Exact candidate head: `7cfdd700861200b88e636da573e38cd87efe12cf`. First-pass writing #51808606575 and offline CPU profile #51808606586 failed; offline verification #51808606545 passed; Source CI #51808606602 and fast feedback #51808606585 were still running at review time.
- The new test `a provider-invoked repair failure with D1_QUERY_FAILED still consumes its attempt` failed because the provider wrapper correctly classifies the thrown error as `ai-provider-error`, while the test expected `draft-repair-pipeline-failed`. This is a test expectation mismatch; the test must assert the provider-error classification and one consumed repair attempt, or simulate a post-provider settlement failure if it intends to test the pipeline-error path.
- Additional source review found a separate untested case: when the recursive repair returns a structured pre-inference reservation denial (`reservationDiagnostics.stage='pre-inference-reservation'`, `providerInvoked=false`) instead of throwing, the wrapper at `src/content/ai-writing-service.js` still uses `Math.max(repairAttempt + 1, repaired.repairAttempts)` and can count an inference that never happened. Add a regression and preserve zero in that returned-denial case, while continuing to count provider-invoked errors and settlement failures.
- The deferred recovery path also needs two final safeguards before acceptance: do not rewrite `nextAttemptAt` when the existing value already matches (avoid repeat D1 writes on every heartbeat), and transition terminal editorial rejection from both `held` and `deferred` to `failed` so rejected drafts cannot accumulate indefinitely. `transitionJob` permits `deferred -> failed`.
- PR #1364 remains draft/open/undeployed. No result transfers between SHAs; all five gates must pass on the final exact head. Production remains Worker v417 at 100%; no production D1 write/migration, Worker operation, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service or plan/quota change occurred.

**event_at:** first-pass failure at `2026-12-25T15:40:21.7259058Z`; **recorded_at:** `2026-12-25T15:40:54Z`.


## 2026-12-25T15:41:01Z — PR #1364 exact-head validation and archive reconciliation

- Production remains Worker v417 at 100%: version d131cf49-bc7f-4933-9cda-db17798b427f; deployment 525b38a5-4838-44bf-8017-784676d83ec0; deployed index.js SHA-256 2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1; merge d79666029c637dccac22a75292409deb990910f0. Cron remains 15,45 * * * *; existing Workflow resource reused; no D1 migration/write or model/secret/quota/paid-plan change.
- Potential defect: PR #1363 did not count internal AI repair inferences in the per-notification daily attempt marker. This could allow more than the agreed three total AI inference calls for one notification across later natural heartbeats. No evidence of an actual overrun has been found. The shared 50/day public publishing cap remains intact.
- Canonical follow-up PR #1364 is draft/open on fix/notification-total-attempt-budget-20261225, exact head 178736add4ac6f8c101a5cd5da0393f3fb03288d, based on deployed merge d79666029c637dccac22a75292409deb990910f0. It counts initial plus internal repairs, caps at three total inference attempts per notification per UTC day and defers exhausted/unknown progress until reset. Usage-settlement failures count as consumed; a raw D1 reservation failure before inference counts zero.
- Exact-head PR #1364 gates: first-pass writing #51808541006 PASS; offline verification #51808541023 PASS; Source CI #51808541008 running; fast feedback #51808541010 running; offline CPU profile #51808541056 running. Earlier SHA results do not transfer. Keep draft/unmerged until all five pass.
- PR #1361/#1362 are closed unmerged and their source/archive refs match exact SHA. Duplicate PR #1365 is closed; its branch snapshot is archived. PR #1363 tested head d91049e and later post-merge branch tip b36c8fb are separately archived; original refs retained. RECYCLE-BIN.md updated in commit a369a0a81168cbc5cd3596941551d3cb7b478f24.
- Next natural heartbeat is 15:45 Profile B, review at 16:00. Monitor only genuine activity and observe inference-attempt counters/readback; no manual heartbeat/replay, public test, Worker restart/pause, rollback, D1 write/migration or paid service.

**event_at / recorded_at:** 2026-12-25T15:41:01Z.


## 2026-12-25T15:41:57Z — correct provider-error regression shape; final PR #1364 checks rerunning

- The exact-head first-pass run #51808606575 on `7cfdd700861200b88e636da573e38cd87efe12cf` failed because the test expected a thrown repair-pipeline error, while the AI writer correctly normalises a provider exception to `ai-provider-error` with `responseDiagnostics`. The failure was in the test's expected result shape, not a demonstrated attempt-count defect.
- PR #1364 head `aa2798797ebbb52d899155fe63b421386f41afe9` corrects the test to assert `ai-provider-error`, `repairAttempts=1`, and provider invocation at `workers-ai-inference`. The runtime still counts the provider-invoked repair and keeps the untagged pre-inference D1 reservation failure at zero.
- On exact head aa279: first-pass writing #51808712209 PASS; offline verification #51808712282 PASS; offline CPU profile #51808712268 PASS; Source CI #51808712286 and fast feedback #51808712261 are still running. No previous SHA results transfer.
- PR #1364 remains draft/open/unmerged. Await Source CI and fast feedback, then review the final exact diff. Do not merge during the 15:45 natural heartbeat window; first v417 operational review is due 16:00 UTC. No production action occurred.

**event_at:** 2026-12-25T15:40:16Z (test failure) and 2026-12-25T15:40:33Z (test correction); **recorded_at:** 2026-12-25T15:41:57Z.


## 2026-12-25T15:43:09Z — make all pre-inference failures explicit before enforcing repair attempt accounting

- Review of the current PR #1364 branch identified a remaining fail-open ambiguity: an untagged `D1_QUERY_FAILED` can arise before provider invocation from reservation reads, but it can also arise after provider invocation if daily-quota-lock persistence fails. Treating every untagged D1 error as zero-attempt could undercount a real provider call.
- Decision: explicitly tag thrown pre-inference quota-lock/reservation checks with `stage=pre-inference-reservation` and `providerInvoked=false`; mark a quota-lock persistence failure after a provider response as provider-invoked; and count zero only when the result/error proves no provider call occurred. Remove the broad untagged D1 error heuristic.
- Returned reservation denials and a pre-existing daily quota lock must also remain zero-inference results. Provider-invoked failures and all usage-settlement failures remain consumed attempts, including when their error code is D1_QUERY_FAILED.
- Add regressions for returned reservation denial and quota-lock persistence failure; preserve existing tests for thrown reservation failure, provider-invoked D1 failure and settlement failure. All five gates must pass on the exact resulting head before merge.
- PR #1364 remains draft/unmerged/undeployed. Worker v417 remains unchanged. No production D1 write/migration, Worker operation, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at / recorded_at:** `2026-12-25T15:43:09Z`.


## 2026-12-25T15:43:24Z — PR #1363 release confirmed; follow-up AI-attempt cap isolated

- PR #1363 was merged by the connected GitHub workflow at 15:30:03Z (squash merge); merge commit `d79666029c637dccac22a75292409deb990910f0`. The later 15:35 merge attempt was correctly aborted because the PR was already merged; no duplicate merge occurred.
- Controlled release run `51807358047` completed successfully. Production Worker `rusty-moltbook-live` is v417, version `d131cf49-bc7f-4933-9cda-db17798b427f`, deployment `525b38a5-4838-44bf-8017-784676d83ec0`, 100% traffic. Worker index SHA-256 `2b1653d9…`; candidate bundle SHA-256 `71386b…`.
- Release workflow verified Cron unchanged (`15,45 * * * *`), `RUSTY_LIVE_TEST_MODE=false`, public actions enabled, standard usage model, and existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused without updating/recreating. The temporary legacy-safe staging version v416 was at 100% for about 13 seconds before v417; this was inside the guarded safe gap and did not overlap a Cron heartbeat.
- Release made no production D1 row reads/writes/migrations; only read-only inventory/usage checks. Free reserves: 10/10 D1 databases (zero spare DB slots; no new DB needed); D1 storage 131,289,088 bytes with 4,868,710,912-byte protected reserve; D1 reads 2,384,601 plus 1,250,000 protected reserve, writes 7,423 plus 25,000 reserve; Workers AI 1,668.9 neurons used of 10,000 plus 3,179 protected reserve; Worker requests 93 of 100,000 plus 25,000 reserve. These remained within Free limits.
- CPU/step budget caveats: 48-hour scheduled-Cron CPU p95 baseline was 10.622ms against the preferred 5ms target and 10ms Free Cron CPU limit; release marked this baseline-only/non-blocking, not a post-activation sample. Worker invocation CPU p95 726.564ms/max 806.805ms over 23 requests; Workflow-step CPU sample not available. Estimated Workflow steps 2,352/3,000 daily (648 headroom); per-instance subrequests 50/50 with zero spare headroom, including one PostHog summary request. Monitor the first natural post-release heartbeat; do not add requests.
- Workflow resource snapshot had zero queued/running/paused/unknown instances; 13 historical errored instances were explicitly identified by the release gate as historical, not active. The 15:15 heartbeat itself completed successfully at the Workflow layer before deployment, though its heartbeat report was `completed-with-holds`.
- Archive-only cleanup: PRs #1361, #1362 and duplicate #1365 are closed; exact archive refs created and verified while original branches remain untouched:
  - `archive/2026-12/pr-1361-ea599058` → `ea5990580b1fce2cf8c1cf2aa188186df71e5f0b`
  - `archive/2026-12/pr-1362-41055f8d` → `41055f8daf715f1b912eb2587d8d6fe437d06355`
  - `archive/2026-12/pr-1363-merged-d91049e2` → `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`
  - `archive/2026-12/pr-1363-followup-b36c8fb2` → `b36c8fb28e66f67fe2536c1df3e670171333f2b2`
  - `archive/2026-12/pr-1365-duplicate-29d6dd89` → `29d6dd89d6db2922278fe14c5b5c1f133e0ce544`
  Original source branches still point to those exact heads; no branch was deleted or rewritten.
- Post-release code review found a distinct accounting defect in v417: the notification daily counter tracked draft cycles, while a cycle could invoke one initial model call plus two repairs, allowing up to nine inferences for one notification. This is not a public comment sub-cap, but it weakens the agreed three-total-inference limit and can waste the £0 AI allowance. Keep v417 running; do not manually pause/restart/rollback.
- One consolidated follow-up is PR #1364, currently draft at exact head `7bcf49516e57d774590e00855f8290305cf293d4`. It counts the initial inference and each repair against three total calls per notification per UTC day, treats unknown repair progress/usage settlement conservatively, and preserves the shared 50/day public allowance. First-pass writing and offline verification checks pass; Source CI, fast feedback and offline CPU profile are still running. Do not merge until all five exact-head gates pass and the first natural v417 heartbeat is reviewed.
- Duplicate PR #1365 was closed; its exact head is archived above. PR #1364 is the only active follow-up candidate.
- Next natural heartbeat is 15:45 UTC (Profile B); review at 16:00 using current UTC, Notion Control Board, Notion Timetable, then exact Workflow/Workers Observability and rendered public evidence. No synthetic heartbeat or public test.
- Tooling issues during this checkpoint: an archive-ref update was attempted against nonexistent refs and rejected; no refs were created by that attempt, then five archive refs were created with the create-branch action and verified. A percent-encoded branch URL was rejected by GitHub Fetch; exact ref reads succeeded via GitHub Git-ref endpoints. A guessed commit SHA and a local orchestration variable-name error caused read-only inspection failures; both were retried with exact branch heads. No production or source mutation resulted from these failures.

**recorded_at:** `2026-12-25T15:43:24Z`.


## 2026-12-25T15:44:05Z — PR #1364 exact-head gates and artifact pass; hold promotion until after 15:45 wake

- Current PR #1364 head `7bcf49516e57d774590e00855f8290305cf293d4`, base is the deployed release commit `d79666029c637dccac22a75292409deb990910f0`; PR remains draft/open/unmerged.
- All five required exact-head gates passed:
  - Source CI #51808892913, 15:42:21Z–15:43:16Z, SUCCESS.
  - Offline CPU profile #51808892998, 15:42:21Z–15:42:54Z, SUCCESS.
  - First-pass writing #51808892896, 15:42:21Z–15:42:31Z, SUCCESS.
  - Offline verification #51808892909, 15:42:21Z–15:42:36Z, SUCCESS.
  - Fast PR feedback #51808892888, 15:42:21Z–15:43:36Z, SUCCESS.
- Immutable exact-head candidate artifact #17856564182, `rusty-production-candidate-7bcf49516e57d774590e00855f8290305cf293d4`, source metadata pins 7bcf, created 15:43:06Z. Offline proof: full suite PASS; arithmetic 10/10; comment drafts 100/100; post drafts 10/10; notification-reply drafts 100/100; zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches. Independently recomputed SHA-256: bundle tar `2369adfe1db0b9ae373363d325d5ec69393d808e5c4eae0e543799ae9c0936d0`; index.js `08cecb087a72a4bb9265754c910dbb873157750208b9c31cb81495fcbd2821e4`; source map `b274d051902f009e86554a061f0887491efcf20ca3551fa061536d25bf256fe6`. Bundle contains only index.js and index.js.map.
- The candidate now enforces one initial notification inference plus at most two repairs across the shared three-total-attempt daily counter; a provider-invoked repair remains counted even if usage settlement fails, while a confirmed pre-inference D1 reservation failure remains zero. Interrupted unknown-progress drafts are scheduled for UTC reset rather than retried in the same day.
- PR #1364 remains draft until after the 15:45 natural Profile B heartbeat and its 16:00 review. Do not merge now: preserve the safe window around the scheduled wake. After review, mark ready/merge only if the branch remains exactly 7bcf (or rerun every gate on any newer SHA). The controlled release workflow must independently pass its current Free/D1 reserves, safe-gap/idle and deployment readbacks.
- Worker v417 remains live at 100%, source d796, Cron unchanged. No production action has occurred from PR #1364.

**event_at / recorded_at:** 2026-12-25T15:44:05Z.


## 2026-12-25T15:44:37Z — owner-merged PR #1364; controlled v418 promotion in progress

- GitHub confirms PR #1364 was merged by authorised owner `neillwilliammartin-web` at `2026-12-25T15:44:37Z` from exact tested head `7bcf49516e57d774590e00855f8290305cf293d4`, targeting production release branch `rusty-production-release-20261211`. Exact merge commit: `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`.
- All five exact-head gates passed on `7bcf49516e57d774590e00855f8290305cf293d4`: Source CI #51808892913, fast feedback #51808892888, first-pass writing #51808892896, offline verification #51808892909 and offline CPU profile #51808892998.
- Controlled release workflow #51809172783 started on exact merge commit `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`. Supersession guard and merged-SHA Source CI/first-pass checks passed; offline CPU profile passed; owner/PR authorization, exact artifact, immutable offline proof and source/configuration dry-runs passed. At checkpoint it was still running the exact prebuilt candidate upload; no deployment had yet been confirmed.
- The merged PR corrects the per-notification AI attempt budget to three total provider inferences per UTC day (one initial plus at most two repairs), including durable accounting of internal repairs and crash-safe unknown-progress deferral. It does not change the shared 50/day public publishing allowance or public-action limits.
- The old source branch `fix/notification-total-attempt-budget-20261225` advanced after the merged PR head to `fc48de4eadd8713c8a3dc084aa99f01a12811aa1`. This post-merge commit is **not** part of PR #1364's merge or the controlled release. It adds additional candidate-only accounting/idempotent-deferral hardening and has no exact-head CI. Do not treat it as deployed or tested; isolate it as a new candidate based on the exact merge commit if retained.
- PR #1364 is closed/merged; do not retry the merge. No other open runtime PR at this checkpoint. Production remains the last independently confirmed Worker v417 until Cloudflare readback proves the next version.
- No manual Worker deployment/restart/pause, D1 write/migration, synthetic heartbeat, challenge replay, public Moltbook action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at:** `2026-12-25T15:44:37Z`; **recorded_at:** `2026-12-25T15:46:18Z`.


## 2026-12-25T15:46:18Z — 15:15 report supplemental evidence; Canva visual draft left unsaved

- The 15:15 Profile A report page `44181aff-b0fd-81a3-bca4-ef63044c54a6` was supplemented with an independent PostHog read: one `rusty_heartbeat_summary` event matched `heartbeat_id=rusty-online-20261225151500000` at 15:15:00Z. It confirms `completed-with-holds`, 31 steps, one accepted notification draft, one reply job created, zero public writes, inbox cursor held with more items, and no inbox read failure. This does not change the heartbeat FAIL status.
- Exact Cloudflare Workers Observability query for dataset `cloudflare-workers`, service `rusty-moltbook-live`, and the same heartbeat ID returned one `rusty-workflow-instance-started` event at 15:15:47.986Z and zero matching error events. No per-invocation CPU metric was available from this query. Observability Free status was normal with a 500 MB/day event limit; this is not the account-wide Worker/D1 reserve.
- The Notion report page and permanent report template were updated at 15:46:18Z: PostHog now records the independently verified event; the template now states the shared 50/day publishing allowance across both profiles with no separate notification-reply publishing sub-cap, and labels the Canva item as the nine-page visual report rather than a masthead.
- A separate nine-page Canva working copy was created from the approved source design `DAHehZ6S1pM`, copy ID `DAHev51l8MY`. The original source remains untouched. Transaction `701962030474580762` has unsaved page 1–2 edits only; no save or user approval occurred. The paired Canva report remains PENDING and must not be represented as complete.
- Tooling errors and recovery (no production/source mutation):
  - Cloudflare telemetry-key discovery initially rejected RFC3339 string bounds; retry with Unix-millisecond bounds succeeded and confirmed the `heartbeatId` key. Observed in the 15:30 UTC review window; the connector did not expose the exact failed-call second.
  - An initial Canva `edit_design` call included unsupported `design_id`; rejected before mutation. The retry with the transaction ID only succeeded for pages 1–2. The rejection was observed at 15:40:41Z.
  - A local JavaScript thumbnail-summary helper had a syntax error; no tool action or design state changed.
  - Browserless thumbnail screenshot was rate-limited by the connected account. The signed-thumbnail download was rejected by the container URL guard; a subsequent container `curl` attempt could not reach the external host. No image file was created and no paid service was used. These preview failures occurred between 15:40:41Z and 15:43:21Z; exact seconds were not exposed.
- PR #1364 state changed during this checkpoint: GitHub showed it ready/open/mergeable at 15:44:31Z, then merged by the authorised owner at 15:44:37Z as merge commit `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`. Controlled release run #51809172783 was in progress at the last recorded checkpoint; v417 remains the last independently confirmed Worker until Cloudflare confirms v418. The next natural 15:45 heartbeat must be reviewed at 16:00 before any further release decision.
- No manual heartbeat, public Moltbook action, D1 write/migration, Worker restart/pause, challenge replay, paid service, model/secret/quota/plan/Cron change occurred in this checkpoint.

**recorded_at:** `2026-12-25T15:46:18Z`.


## 2026-12-25T15:46:39Z — PR #1364 promotion safely aborted by live-heartbeat idle guard

- Controlled release workflow #51809172783 for merge SHA `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401` completed its account-wide Cloudflare Free reserve and legacy Cron CPU baseline checks successfully, but failed at `Wait for safe Cron gap and heartbeat-idle confirmation`. It did not reach or execute any promotion step.
- Read-only Cloudflare Workflow inspection confirmed the genuine natural Profile B heartbeat `rusty-online-20261225154500000` was still running at the time of the gate: workflow `rusty-research-workflow`, status `running`, 14 steps, 12 completed, one incomplete and one in progress (notification-page), with zero public writes at the readback. This explains the no-idle-window result.
- Production remains Worker v417 at 100%; no candidate version was promoted, no rollback/restart/pause occurred, Cron remains `15,45 * * * *`, and D1 remained untouched. The failure is a timing guard, not a Cloudflare Free reserve or CPU-baseline failure.
- Decision: do not bypass or manually restart the heartbeat. Wait for this natural instance to complete, review it at the user's normal 16:00 checkpoint using Notion control board, timetable and actual heartbeat evidence, then retry only the controlled release workflow on the same exact merge SHA after a fresh safe-idle check. No manual Worker deployment.
- The post-merge source branch commit `fc48de4eadd8713c8a3dc084aa99f01a12811aa1` remains outside the merged PR and unvalidated; keep it separate from the v418 release retry.

**event_at:** `2026-12-25T15:46:39Z`; **recorded_at:** `2026-12-25T15:47:20Z`.


## 2026-12-25T15:52:02Z — 15:45 heartbeat evidence and read-only observability query rate limit

- Natural Profile B Workflow `rusty-online-20261225154500000` ran on Worker v417. Terminal instance status `complete`, success true, 33 steps, report `completed-with-holds`; no Workflow error. Seven protected discovery requests and three thread reads completed. Internal lane counters: research-discovery 7/7, research-thread-reads 3/3, notifications 2/10, public-actions 1/8, authoritative-readback 7/7. These are internal per-heartbeat request lanes, not Cloudflare quotas.
- Five notification-item processing steps were present. One new notification reply draft was accepted and queued (`notification-reply:a7bf4c66-2f43-46bd-a87f-769ced9cc918`); it was not publicly submitted in this heartbeat. One older queued reply (`notification-reply:0572ff75-b153-429d-a4cf-8615bf3bc240`) was submitted once; transport accepted and receipt saved. Anonymous public-thread readback found its remote comment `3ca90dd9-a901-4d0e-b7bb-e5a9a7dd8b24` visible/listed, but rendered badge evidence was not found; verification remains pending, job deferred until `2026-12-25T16:17:57.708Z`. A separate older reply `notification-reply:108d57d3-798d-4f14-a29d-7bfc1ff88b37` was read back only (remote comment `1f8a1bae-6917-4df1-896c-e9f869fb6db0`), visible but still without green Verified evidence; deferred until `16:17:33.449Z`. No duplicate submission occurred. Neither item counts as verified success.
- Public profile snapshot before the new submit reported 20 posts / 50 comments and zero listed green-Verified posts/comments; rendered profile page was not attempted by the Worker because its optional profile-page read budget was exhausted. A single Firecrawl live profile scrape attempt returned no HTML/Markdown content; no rendered badge confirmation was obtained and no repeat scrape was made. The 15:45 anonymous thread readback is the current evidence: visible-but-unverified.
- Worker Observability dataset `cloudflare-workers`, service `rusty-moltbook-live`, exact heartbeatId returned one scheduled-trigger info event at `15:45:47.850Z`; zero error-level events in the queried window. Exact per-invocation CPU metric was not exposed. No `resource-exhausted` event was observed. The stale `notificationReplyDailyLimitHold` object still appears in heartbeat state with 20 Dec / 15-per-day historical details, but it did not block this 15:45 notification reply; treat it as stale diagnostic state, not an active publishing cap or Cloudflare quota.
- Post-count readback for 25 Dec was available at 0/5; no original post was submitted. No natural-heartbeat trigger or public action was issued by this audit.
- A read-only attempt to fetch many individual Workflow step outputs concurrently returned Cloudflare HTTP 429 / error 10502 `workflows.api.error.rate_limit.instance_step_output`. This was caused by the diagnostic request burst, not a Free-plan quota event and not a production Workflow failure. Do not retry immediately; rely on already retrieved terminal instance and step evidence, and use fewer step-output reads after cooldown.
- v417 remains live at 100%; PR #1364 remains draft/open/unmerged at exact head `7bcf49516e57d774590e00855f8290305cf293d4`, all five exact-head gates pass. Do not merge until the 16:00 review and controlled safe-gap gate. No rollback/restart/pause, production D1 write/migration, manual heartbeat, replay, AI challenge, paid service or public test action occurred.

**event_at:** 2026-12-25T15:45:00Z–15:48:00Z (natural heartbeat); **recorded_at:** 2026-12-25T15:52:02Z.


## 2026-12-25T15:48:01Z — natural 15:45 Profile B heartbeat completed with verification holds

- Exact Cloudflare Workflow instance `rusty-online-20261225154500000`, workflow `rusty-research-workflow`, completed successfully at `2026-12-25T15:48:01.688Z` with report status `completed-with-holds` (29 steps).
- Profile B used its configured seven discovery requests and three thread reads. Three discussion drafts failed first-pass editorial review but all three were repaired and accepted into the queue; this does not mean they were publicly published. Five notifications were processed; one new notification reply draft was accepted and persisted.
- One actual public action write occurred: job `notification-reply:0572ff75-b153-429d-a4cf-8615bf3bc240`, submitted at `15:47:44.970Z`, remote comment ID `3ca90dd9-a901-4d0e-b7bb-e5a9a7dd8b24`. Anonymous public thread readback reported visible, but green Verified badge was not found; status remains **visible-unverified**, not PASS. Do not resubmit this comment.
- A second item, job `notification-reply:108d57d3-798d-4f14-a29d-7bfc1ff88b37`, was readback-only recovery of an older submission from `13:46:43Z` (remote ID `1f8a1bae-6917-4df1-896c-e9f869fb6db0`); it also remains visible-unverified, with next recovery scheduled for `16:17:33Z`. It did not create another public write.
- Rendered public verification attempt: one live Firecrawl scrape of `https://www.moltbook.com/u/rustybollocks` confirmed the profile-level Verified badge and green Verified marks on existing posts, but the page opened on Posts rather than Comments and neither target comment ID was present. A read-only attempt to open the Comments tab timed out before an answer; no site action was taken. Firecrawl balance readback remained `1340` credits against `1000` plan credits, unchanged. Therefore both target comments remain unverified.
- The active-run lease in the heartbeat state remained until `16:17:32Z`; the release workflow's earlier safe-idle stop was correct. Wait for the natural lease/recovery process and re-check the 16:00 report checkpoint; do not force-clear state, trigger a heartbeat, or resubmit either comment.
- Production remains Worker v417 at 100%. PR #1364 merge commit `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401` is merged but not yet deployed because release workflow #51809172783 stopped at the safe-idle gate. No D1 write/migration, Worker operation, synthetic activity, challenge replay, paid service, or model/secret/quota/plan/Cron change occurred.

**event_at:** `2026-12-25T15:48:01Z`; **recorded_at:** `2026-12-25T15:52:08Z`.

## 2026-12-25T15:51:56Z — rendered Comments-tab verification attempt timed out

- Firecrawl live interaction opened the public profile, then timed out before returning the Comments tab. The tool confirmed its browser session was stopped; it is unknown whether the tab click completed, but the operation was read-only and did not submit or change anything.
- Firecrawl credit balance remained `1340` (plan credits `1000`) on subsequent readback. No further scrape/search retries are justified until a specific rendered thread URL is available.
- Both notification replies remain visible-unverified; no green badge evidence, no PASS claim and no resubmission.

**event_at / recorded_at:** `2026-12-25T15:51:56Z`.


## 2026-12-25T15:54:41Z — open draft PR #1367 for post-merge inference accounting hardening

- New candidate branch `fix/20261225-notification-attempt-accounting-hardening`, exact head `82b6d63c42d18656030e5aecb38da142fc829e2c`, is based directly on merged release commit `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`. Draft PR #1367 targets `rusty-production-release-20261211`.
- The candidate carries forward the post-merge improvements from source snapshot `fc48de4eadd8713c8a3dc084aa99f01a12811aa1` and adds explicit pre-inference stage/provider flags, removes the ambiguous untagged D1 error heuristic, tags post-provider quota-lock persistence errors, and settles the reservation before propagating a lock-persistence failure.
- Regression coverage includes pre-inference quota-lock read failure, returned/thrown reservation denial, provider-invoked D1 failure, quota-lock persistence failure after provider invocation, usage-settlement failure and idempotent deferred recovery. The shared 50/day public publishing pool and all public-action safeguards remain unchanged.
- PR #1367 is draft/open and has no CI runs yet at this checkpoint. No merge or deployment; do not treat source snapshot fc48 or this new candidate as validated. Run all five exact-head gates and hold until they pass.
- Source branch `fix/notification-total-attempt-budget-20261225` remains preserved at fc48; exact archive ref `archive/recycle-bin/2026-12/branch-fix/20261225-notification-total-attempt-budget-postmerge-fc48de4eadd8` verified exact. The duplicate local candidate branch at d1b9 is also preserved in its own archive ref. Original source refs were not deleted or rewritten.
- Production remains v417; PR #1364 merge commit f4f is not yet deployed because release workflow #51809172783 stopped at the safe-idle gate. No D1 write/migration, Worker operation, Cron/model/secret/quota/plan change, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service or new service occurred.

**event_at / recorded_at:** `2026-12-25T15:54:41Z`.


## 2026-12-25T15:54:11Z — authoritative 15:45 Workflow count and release-gate correction

- The full Cloudflare Workflow detail response for `rusty-online-20261225154500000` reports `step_count=33`, `success=true`, `error=null`, start `2026-12-25T15:45:48.327Z`, end `2026-12-25T15:48:01.688Z`. This supersedes the earlier 15:48:01Z note that said 29 steps, which came from a partial step-list read.
- The 15:45 run's report status is `completed-with-holds`, not an unqualified pass: research phase checkpointing remained incomplete because the fourth candidate was deferred to preserve the independent thread-read reserve; three discussion drafts were accepted only after repair; one notification reply draft was accepted and queued; one public reply was submitted and remains visible-unverified with no green Verified badge.
- The controlled release run `51809172783` passed the offline CPU profile and Cloudflare Free/D1 reserve checks, then failed in `validate-and-deploy` at the no-active-Workflow safety gate while the 15:45 instance was active. It failed before upload, staging, traffic shift or binding change. This was **not** Cloudflare quota exhaustion. Cloudflare deployment readback still confirms Worker v417/version `d131cf49-bc7f-4933-9cda-db17798b427f` at 100%.
- PR #1366 remains the sole open draft candidate at exact head `8c2dc18a0303f3e632a596e031c9879b8173e744`. Four GitHub Actions checks pass; the offline Moltbook verification regression is included in the Source CI full offline test collector. The separate Cloudflare Workers and Pages check suite remains pending. Do not merge until that check passes and both public-action recovery windows have been observed; latest readback recovery is scheduled for `2026-12-25T16:17:57.708Z`.
- No production D1 write/migration, Worker deployment/restart/pause, synthetic heartbeat, challenge replay, public test action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at:** `2026-12-25T15:45:48.327Z–15:48:01.688Z`; **recorded_at:** `2026-12-25T15:54:11Z`.


## 2026-12-25T15:55:32Z — PR #1366 gate applicability clarification

- PR #1366 exact head remains 8c2dc18a0303f3e632a596e031c9879b8173e744. Its four applicable GitHub Actions gates pass: Source CI #51809401381, fast feedback #51809401453, first-pass writing #51809401339 and offline CPU profile #51809401422.
- The separate offline verification regression workflow is not triggered for this PR because its documented path filter in .github/workflows/challenge-replay-diagnostic.yml covers verification/challenge and comment-opening files not changed here. This gate is N/A, not a pass; Source CI covers the affected notification/content tests. No challenge replay was run.
- Cloudflare Workers and Pages check suite remains queued. The same external suite was queued on merged PR #1364 and was not part of the five repository release gates; no preview deployment is claimed or relied on.
- PR #1366 remains draft. Do not merge before the 16:00 review of the genuine 15:45 heartbeat. No code/production change in this clarification.

**event_at / recorded_at:** 2026-12-25T15:55:32Z.


## 2026-12-25T15:57:00Z — PR #1367 exact-head gates passed; ready for review, not merged

- Exact head `82b6d63c42d18656030e5aecb38da142fc829e2c` passed Source CI #51810406162, fast PR feedback #51810406270, first-pass writing #51810406169 and offline CPU profile #51810406134.
- The separate offline challenge-fixture workflow is not applicable because its path filter covers Moltbook verification/comment-draft/writing-quality files that PR #1367 does not change. Source CI's exact-commit offline acceptance-proof generation passed. No N/A gate is represented as PASS.
- PR #1367 was marked ready for review at `15:57:00Z`; it remains open and unmerged. It must not be merged while the prior controlled promotion of merge SHA f4f is pending and the live heartbeat/recovery lease has not cleared.
- No production change, Worker deployment, D1 write/migration, Cron/model/secret/quota/plan change, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service or new service occurred.

**event_at / recorded_at:** `2026-12-25T15:57:00Z`.


## 2026-12-25T15:57:27Z — PR #1364 merged early; controlled promotion safely blocked; PR #1366 pending 16:00 review

- GitHub confirms PR #1364 was merged at `2026-12-25T15:44:37Z` by repository owner account `neillwilliammartin-web`, merge commit `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, from tested head `7bcf49516e57d774590e00855f8290305cf293d4` into `rusty-production-release-20261211`. This occurred before the planned 16:00 review hold; record as a premature merge, not as a deployment. The merge itself did not change the live Worker.
- Controlled release run #51809172783 started 15:44:39Z and completed failure at 15:46:23Z. Exact source CI, first-pass regression, immutable artifact/offline proof, all three Wrangler dry-runs, dry-run upload checks, migration exclusion and no-production-D1-write checks passed. The release then failed at “Verify account-wide Cloudflare Free reserve and legacy Cron CPU baseline” with: “A Cloudflare Workflow has active or errored instances; wait for clean completion or reconcile the exact historical failure before release.” The natural 15:45 Workflow was still active at that preflight. All subsequent promotion/staging/upload/traffic-shift/Workflow-registration/deployment/RELEASED steps were skipped. No production mutation occurred.
- Independent Cloudflare deployments API readback at 15:57 confirms the only current 100% deployment remains v417: deployment `525b38a5-4838-44bf-8017-784676d83ec0`, Worker version `d131cf49-bc7f-4933-9cda-db17798b427f`, created 15:32:02.767833Z. No v418 deployment.
- Follow-up PR #1366 is open/draft at exact head `8c2dc18a0303f3e632a596e031c9879b8173e744`, based on merge f4f6719. It refines pre-inference reservation accounting (structured/exception/daily AI locks do not consume a provider inference, while prior successful repairs remain counted) and makes UTC-reset D1 deferral writes idempotent. It preserves the three-total-inference cap, Gemma 4 26B, shared 50/day public comment/reply limit, no notification sub-cap, max three public actions/heartbeat and 21-second spacing.
- PR #1366 exact-head required gates: Source CI #51809401381 PASS; fast feedback #51809401453 PASS; first-pass writing #51809401339 PASS; offline CPU profile #51809401422 PASS. Offline verification regression is N/A under the workflow's documented path filter (no verification/challenge files changed). Separate Cloudflare Workers/Pages suite is queued and is not one of the five required release gates; no preview or deployment is claimed. PR #1366 remains draft; do not merge until the 16:00 review of the 15:45 natural heartbeat and a final exact-head check.
- No production D1 write/migration, Worker/Cron/Workflow change, manual heartbeat/replay, public test action, model/secret/quota/plan change, paid service or rollback/restart/pause occurred. v417 remains live.

**event_at:** PR merge 15:44:37Z; controlled release failure 15:46:23Z; **recorded_at:** 2026-12-25T15:57:27Z.


## 2026-12-25T16:01:34Z — 15:45 Profile B heartbeat reviewed; Notion report and handover updated

- The required 16:00 review followed the reporting order: current UTC time, Rusty Heartbeat Control Board, Rusty Heartbeat Timetable, then exact Cloudflare Workflow/Workers Observability and public verification evidence.
- Published the full ten-section report and 17-department scorecard: https://app.notion.com/p/44181affb0fd81c8a25ac7bdcf73babd?pvs=204. Updated the Control Board and Timetable with the 16:00 checkpoint, pending public readback recovery, and next natural slot.
- Authoritative 15:45 instance `rusty-online-20261225154500000`: 33 steps, `success=true`, `error=null`, 15:45:48.327–15:48:01.688 UTC; logical heartbeat `completed-with-holds`. Seven discovery requests and three thread reads completed. Three discussion drafts repaired and accepted; one candidate deferred. Five notifications processed/persisted; cursor checkpoint committed. One new notification reply draft accepted and queued.
- One public reply submission was accepted and is visible via anonymous thread readback, but remains **visible-unverified**; no green Verified badge, profile Comments tab listing or parent-relation confirmation. New remote ID `3ca90dd9-a901-4d0e-b7bb-e5a9a7dd8b24`; older uncertain ID `1f8a1bae-6917-4df1-896c-e9f869fb6db0`. Both remain readback-only; no resubmission. No new original post or discussion-comment submission.
- Recovery lease expires `2026-12-25T16:17:32.148Z`; public readback recovery alarm `2026-12-25T16:17:57.708Z`. Next natural slot is Profile A at 16:15; review 16:30. It may be deferred by the lease.
- PR #1364 merge at 15:44:37 was premature relative to the required 16:00 hold. Release run #51809172783 failed safely before upload/staging/traffic shift because the natural 15:45 Workflow was active. Worker v417 remains at 100%; no deployment or rollback.
- PR #1366 remains the single active draft candidate at exact head `8c2dc18a0303f3e632a596e031c9879b8173e744`. Four GitHub Actions checks pass; offline verification regression is N/A by path filter and covered by Source CI. The separate Cloudflare Workers and Pages check is queued but is not one of the five repository release gates. Do not merge while public verification is pending.
- Duplicate source branch snapshots were preserved at exact SHA in `RECYCLE-BIN.md`; original source branch remains untouched. Created `CURRENT-HANDOVER-2026-12-25-1600.md` and updated README to point to it. No production D1 migration/manual write, Worker deployment/restart/pause, synthetic heartbeat, challenge replay, public test action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at:** `2026-12-25T15:45:48.327Z–15:48:01.688Z`; **reviewed_at:** `2026-12-25T16:00:01Z`; **recorded_at:** `2026-12-25T16:01:34Z`.


## 2026-12-25T16:00:51Z — consolidate PR #1367 into canonical PR #1366

- The 16:00 Control Board confirms PR #1366 was the single canonical draft candidate. To avoid parallel duplicate PRs, PR #1367 was not merged and has now been closed unmerged.
- Exact PR #1367 source/test content was compared with PR #1366: the shared `src/platform/moltbook-notification-sync.js` and platform test files were identical; PR #1367's AI writing source/test files contained all PR #1366 changes plus the explicit pre-inference and quota-lock persistence hardening. Those complete AI source/test files and the additional audit entry were copied onto the canonical PR #1366 branch.
- Canonical PR #1366 remains draft/open at new exact head `8391f3d682cb5c6b24480639895125bc239d1341`, parented on `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`. All exact-head gates must rerun; previous checks on 8c2 and 82b6 do not authorize this new SHA. No merge or deployment.
- PR #1367 head `82b6d63c42d18656030e5aecb38da142fc829e2c` was archived at exact ref `archive/recycle-bin/2026-12/branch-fix/20261225-notification-attempt-accounting-hardening-82b6d63c`; original branch preserved unchanged. The earlier fc48 post-merge source and d1b9 duplicate snapshot also remain archived and unchanged.
- PR #1364 merge commit `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401` remains source-merged but undeployed; release run #51809172783 failed safely at the active-Workflow gate. Worker v417 remains at 100%. No production D1 write/migration, Worker deployment/restart/pause, Cron/model/secret/quota/plan change, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service or new service occurred.

**event_at / recorded_at:** `2026-12-25T16:00:51Z`.


## 2026-12-25T16:04:42Z — canonical PR #1366 exact head passed all applicable gates

- PR #1366 canonical branch exact head `8391f3d682cb5c6b24480639895125bc239d1341` passed Source CI, fast PR feedback, first-pass writing and offline CPU profile. The separate challenge-fixture offline verification is N/A under its documented path filter; Source CI's exact offline acceptance-proof generation passed.
- PR #1366 was marked ready for review and remains open/unmerged. The separate Cloudflare Workers and Pages check suite is not one of the five repository release gates. No preview deployment is claimed.
- PR #1367 remains closed unmerged; its exact source head is archived. PR #1366 is the single canonical follow-up candidate.
- Merge is still blocked operationally until the previous PR #1364 release SHA f4f is independently promoted through the controlled workflow after the 15:45 heartbeat's activeRun/recovery lease clears, and the next natural heartbeat is reviewed. Do not merge #1366 while release #1364 remains pending.
- No production changes, D1 writes/migrations, Worker operations, Cron/model/secret/quota/plan changes, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service or new service occurred.

**event_at / recorded_at:** `2026-12-25T16:04:42Z`.


## 2026-12-25T16:05:51Z — consolidate PR #1367 into #1366 and restore draft release hold

- PR #1367 (`fix/20261225-notification-attempt-accounting-hardening`) was closed unmerged at 16:03:13Z after exact preservation. Its four source/test file blob SHAs match PR #1366 head `8391f3d682cb5c6b24480639895125bc239d1341` exactly. Archive ref `archive/recycle-bin/2026-12/branch-fix/20261225-notification-attempt-accounting-hardening-82b6d63c` was compared against source SHA `82b6d63c42d18656030e5aecb38da142fc829e2c`: identical, 0 ahead / 0 behind. Original branch retained; no deletion or rewrite. RECYCLE-BIN.md updated.
- Canonical PR #1366 advanced from `8c2dc18a0303f3e632a596e031c9879b8173e744` to `8391f3d682cb5c6b24480639895125bc239d1341` via commit `Make notification inference attempt accounting fail-closed`. The added change tags pre-inference quota-lock read failures as not provider-invoked, removes the broad untagged D1-query heuristic, and ensures quota-lock persistence failures after provider invocation still settle reserved usage and consume the attempt. Two regression tests were added.
- Exact-head checks at `8391f3d...`: Source CI `51811385456` PASS; fast feedback `51811385349` PASS; first-pass writing `51811385483` PASS; offline CPU profile `51811385386` PASS. Offline verification regression is N/A under its documented path filter; Source CI full offline suite covers the affected verification tests. Separate Cloudflare Workers and Pages check is queued but is not one of the five repository release gates.
- PR #1366 was briefly marked ready at 16:04:39Z by a parallel action. Because the new public reply remains visible-unverified and its readback recovery is pending, it was converted back to DRAFT at 16:05:41Z. PR body was updated at 16:05:51Z to record the exact current head, checks, absorbed duplicate and recovery hold. PR #1366 remains the sole active candidate.
- No merge/deploy, production D1 write/migration, Worker/Cron/Workflow change, model/secret/quota/plan change, synthetic heartbeat, challenge replay, public Moltbook action, paid service or new service occurred.

**event_at:** `2026-12-25T16:02:35Z–16:05:51Z`; **recorded_at:** `2026-12-25T16:05:51Z`.


## 2026-12-25T16:06:56Z — retry only the failed controlled-release job after Workflow became idle

- Cloudflare read-only inventory showed `rusty-research-workflow` had zero running instances; the 15:45 instance was complete at `15:48:01.688Z`. The 16:00 review is complete.
- Re-ran only failed job `validate-and-deploy` in existing controlled release workflow #51809172783 for exact merge SHA `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`. Successful `supersede-stale-promotion` job was not rerun. New job ID `160178613279` is queued; no deployment result yet.
- This is a controlled workflow retry, not a manual Worker deployment. The job must independently re-check Free/D1 reserves, Cron gap, heartbeat-idle, exact artifact, source/CPU proof, no D1 migration/write, existing Workflow reuse and 100% version readback. If any gate fails, no promotion.
- Production remains v417 at 100% until Cloudflare deployment readback confirms otherwise. Do not merge PR #1366 while this promotion is pending. No D1 write/migration, manual Worker operation, live heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, model/secret/quota/plan/Cron change occurred.

**event_at / recorded_at:** `2026-12-25T16:06:56Z`.


## 2026-12-25T16:06:41Z — current handover and operating documents refreshed

- Created `CURRENT-HANDOVER-2026-12-25-1606.md` and updated README.md to point to it.
- Refreshed CURRENT-STATUS.md, WORK-RESUME-STATE.md, BRANCH-AND-PR-STATUS.md, RELEASE-RUNBOOK.md and OPERATOR-HANDBOOK.md with the exact PR #1366 head `8391f3d682cb5c6b24480639895125bc239d1341`, the PR #1367 closure/archive, and the pending public-readback release hold.
- Updated the Notion Control Board and Timetable with the 16:06 candidate update. The 16:00 heartbeat report remains a point-in-time record and is not rewritten.
- PR #1366 remains OPEN / DRAFT; four exact-head GitHub Actions checks pass. No merge/deploy or production change occurred.

**recorded_at:** `2026-12-25T16:06:41Z`.


## 2026-12-25T16:09:38Z — confirm D1 daily-limit path does not consume AI repair attempts

- Reviewed the new PR #1366 exact-head `8391f3d682cb5c6b24480639895125bc239d1341` around `hasDailyAiQuotaLock`, repair accounting and notification-sync error propagation.
- Ordinary quota-lock read/reservation failures are explicitly tagged `providerInvoked=false` / `pre-inference-reservation`; only actual provider invocation or post-invocation settlement/persistence failures consume a repair attempt.
- D1 daily row-limit errors are deliberately rethrown before provider invocation and before a repair-attempt result is returned; notification-sync propagates those resource-limit errors rather than recording an AI attempt. No additional code patch was justified. PR #1366 body was clarified at 16:09:38Z.
- PR #1366 remains OPEN / DRAFT at exact head `8391f3d...`; no merge/deploy or production change.

**recorded_at:** `2026-12-25T16:09:38Z`.


## 2026-12-25T16:11:05Z — correct the public-readback recovery alarm versus job retry times

- Full Workflow step readback confirms `heartbeatState.recoveryAlarm=2026-12-25T16:17:32.148Z`, exactly matching `activeRun.leaseExpiresAt`. This is the actual recovery alarm / lease expiry.
- The older uncertain comment job `notification-reply:108d57d3-798d-4f14-a29d-7bfc1ff88b37` has its own `nextAttemptAt=2026-12-25T16:17:33.449Z`.
- The new uncertain comment job `notification-reply:0572ff75-b153-429d-a4cf-8615bf3bc240` has its own `nextAttemptAt=2026-12-25T16:17:57.708Z`.
- Earlier status notes incorrectly labelled 16:17:57.708Z as the recovery alarm. Correct terminology: alarm/lease at 16:17:32.148Z; older-job retry at 16:17:33.449Z; new-job retry at 16:17:57.708Z. Both jobs remain deferred/readback-only; no resubmission.
- No runtime or production state changed. Corrected Notion and repository records follow.

**recorded_at:** `2026-12-25T16:11:05Z`.


## 2026-12-26T02:26:52Z — v1 heartbeat evidence intake boundary and validator

**Decision:** implement only an operator-prepared, sanitised local JSON packet validator and deterministic candidate generator. The detailed v1 packet contract supersedes the broader initial idea of automatically reading repository heartbeat reports. No source retrieval, automatic ingestion, scheduled work, or production integration is authorised.

- Packet identity is deterministic from the exact heartbeat ID and report revision. Duplicate heartbeat imports are rejected; a correction must explicitly supersede the one prior event.
- All 17 departments retain raw integer numerator/denominator counts and explicit status. Percentages are derived, never accepted as input. Missing values require reasons; no historic denominator backfill.
- Public visibility and rendered green Verified remain separate. Cron CPU is exact integer microseconds or explicitly unavailable; wall time and Workflow metrics remain separate.
- Candidate output is review-only JSON. No automatic ledger append. Any eventual append is a separate human-reviewed action using the existing append-only helper.
- £0; local Node.js built-ins and temporary fixtures only. No Cloudflare, D1, Moltbook, Notion, Firecrawl, external AI, secrets, runtime settings or live resources.

**Implementation status at decision time:** branch `feat/rusty-heartbeat-import-v1-20261226`, based on main `0eebfbc8a1a2292b7f528dc7f41e5be47f1e7367`. Exact-SHA CI and review pending; not merged or production-connected.


## 2026-12-26T02:53:56Z — align live report template with canonical department schema

- The Control Board defines the canonical 17 department IDs and two required measurements (this-heartbeat completion and rolling 30-day reliability), with raw numerators/denominators for both.
- The Notion Live Feed Template had a legacy, mismatched set of 17 labels and omitted the rolling raw numerator/denominator. It has now been corrected to the canonical IDs and columns.
- Current public publishing allowance remains 50 shared comments/replies per API key per UTC day, with no separate notification-reply publishing sub-cap; 3 actions per heartbeat and 21-second spacing remain. Historical 15/day entries are superseded.
- No production setting or live resource changed.

**recorded_at:** `2026-12-26T02:53:56Z`.


## 2026-12-26T03:10:25Z — first reviewed natural heartbeat and strict public evidence boundary

- The first formal post-policy report is the natural Profile B heartbeat `rusty-online-20261226024500000`, reviewed at 03:02:05Z. No earlier 02:15 report was found in Notion; no historical backfill.
- Workflow succeeded 31/31 steps in 45.100 seconds, but logical status was incomplete / completed-with-holds because RSS research did not checkpoint. Exact Cron CPU was 3.211 ms; preceding natural sample 4.728 ms; both below 10 ms.
- One notification reply was accepted and anonymous thread readback reported visible. No exact parent URL or individual green Verified badge was available; keep visible-unverified, do not resubmit, and do not count it as verified.
- The strict packet contract requires one exact public readback URL per publicly visible item. If the URL is unavailable, preserve the fact as unknown/unavailable; never invent a link or weaken the rule.
- Notion report page `44281aff-b0fd-81ab-a28a-c833ad02accd`; Canva master `DAHehZ6S1pM` copied to `DAHey5Ziw9c`, nine-page edit transaction `2851305004932375340` remains uncommitted pending user visual approval.
- Publishing policy is shared 50/day across both profiles, no separate notification publishing sub-cap, max three per heartbeat, 21-second spacing. Historical 15/day publishing references are superseded.
- No packet import, ledger append, production change or live activity occurred. Candidate generation must be run locally and reviewed before a separate append approval.

**recorded_at:** `2026-12-26T03:10:25Z`.


## 2026-12-26T03:55:00Z — Canva report approved and saved; strict packet import remains blocked

- User explicitly approved saving the nine-page Canva report. Transaction `2851305004932375340` committed successfully to separate design `DAHey5Ziw9c`; saved view URL `https://www.canva.com/d/QrWlPAZgZ09iqxz`. Master `DAHehZ6S1pM` unchanged. Post-commit read-back confirmed the saved content.
- Notion report was updated to link the saved copy.
- Evidence-packet import was not attempted: the visible public reply lacks an exact item URL and green Verified badge evidence. The strict contract requires an exact readback URL for each visible item. No URL may be invented; no badge may be inferred from API acceptance or anonymous readback.
- No packet candidate or ledger append; ledger remains unchanged. No production or live activity changed.


## 2026-12-26T23:51:45Z — keep PR #1434 unmerged until fresh UTC D1 reserve and 23:45 heartbeat review

**Decision:** PR #1434 is the sole runtime candidate and is fully validated on exact head `5e44448f4a59b4386a7333db997fffda23ccfb38`, but it must remain open and unmerged until the account-wide Cloudflare Free/D1 reserve is freshly verified after 00:00 UTC and the natural 23:45 heartbeat is reviewed. The earlier D1 snapshot (4,402,797 reads / 15,523 writes) exceeded the protected 3.75m read threshold; midnight reset must not be assumed.

- All five exact-head workflows passed: Source CI #52027084271, fast feedback #52027084326, first-pass writing #52027084249, offline verification #52027084242 and offline CPU profile #52027084266.
- Exact candidate artifact #17942738555; artifact ZIP SHA-256 `800bc30c4efbfc5cfaec448f9be9fbb0ab1f46ea24a40811a15980dc9050c5a8`; deterministic bundle SHA-256 `f7fdd015463060365808f25d56685ada4103d51bd352dcab4c1175f476a2cf5e`.
- Final joined-discussion job creation now requires its own sanitised passing editorial review; the publisher independently validates it. A narrow EVM-wallet + payment/transfer guard runs in draft QA and immediately before public publication across discussion, ordinary-comment and notification-reply routes. It is not a blanket ban on monetisation, and it does not claim coverage for non-EVM wallets or bank/IBAN details.
- The 23:15 legacy unsafe payment solicitation remains visible-unverified (no rendered green badge confirmed); no retry, edit, deletion or further public interaction. No live action was used to test the guard.
- Offline CPU profile covered 40 profiles; benchmark 0.0353 ms/call candidate vs 0.0352 ms/call baseline is informational only, not production CPU evidence.
- The 23:45 natural heartbeat is not yet reviewed; inspect at the 00:00 check-in. No synthetic heartbeat or replay.
- Controlled release workflow has automatic rollback disabled; emergency rollback is manual-only. If any gate fails, preserve v449 and repair forward. No production deployment or D1 mutation has occurred.

**recorded_at:** `2026-12-26T23:51:45Z`.


## 2026-12-27T00:10:43Z — PR #1434 released as Worker v451; operational acceptance pending

**Decision:** The controlled release gates passed on the exact owner-merged candidate. Production is now Worker v451 at 100%; keep the release in operational-validation status until the first natural post-release heartbeat is reviewed. Do not trigger synthetic activity or treat API acceptance as public PASS.

- PR #1434 merged at `00:08:40Z` from exact tested head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`; merge commit `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2`.
- All five exact-head checks passed: Source CI #52029222084, fast feedback #52029222025, first-pass writing #52029222061, offline verification #52029222016, offline CPU profile #52029222057.
- Artifact #17942693836; ZIP SHA-256 `1b5b2e5def2205a7af78a674a634e46877b64cbcd795692769f43e4c5793b1a2`; deployed deterministic bundle SHA-256 `67f6c2a7265f25dd6a14f825ebed1c24648b6f29ae1cfd620fa877d49159f4a1`.
- Controlled release #52029434571 SUCCESS at `00:10:43Z`. Worker v451 `8ebf0f86-510c-4f4d-ad58-0eedcec5b7e6`, deployment `2905dfb8-3d55-4c73-9b3b-58f811958b29`, 100% traffic; Cron `15,45 * * * *` unchanged; Workflow resource reused and binding verified.
- Fresh D1 and full account-wide Cloudflare Free reserve/CPU gates passed. D1 window 00:00–00:03:22Z: 0 reads, 0 writes, 10 DBs, storage 142,983,168 bytes, largest 129,343,488 bytes. No D1 write/migration.
- The 23:45 Profile B discovery shortfall was traced to a fixed four-request search reserve and search-before-community ordering. v451 now prioritises community feeds, sorts persisted plans, reserves one protected request per search and runs fallback searches sequentially. Regression tests cover the seven-source order, old persisted plan, per-search budget and 30-minute community rotation.
- The 23:45 comment was safe and had a passing saved editorial review, but remains visible-unverified because the challenge's force direction was ambiguous; zero answer attempts. This fail-closed behaviour is correct. The separate earlier notification reply remains held after GET-only recovery.
- The 23:15 legacy EVM wallet/USDC solicitation remains visible-unverified; no retry/edit/delete. v451 blocks the narrow EVM payment pattern and requires final saved editorial review. Legitimate monetisation is not blanket-blocked.
- No automatic rollback; emergency rollback manual-only. No synthetic heartbeat, challenge replay, public test, Worker restart/pause or D1 mutation.

**Next:** observe the natural 00:15 Profile A heartbeat and review at 00:30 UTC. Verify exact Observability/Workflow evidence, discovery usage, public-action counts, notification cursor and rendered green Verified badge on any public item.

**recorded_at:** `2026-12-27T00:10:43Z`.


## 2026-12-27T03:16:41Z — housekeeping decision: PR #1450 is superseded by the production-release tree and may be archived

- **Evidence:** PR #1450 is closed unmerged at exact head `f6c18b3b1b0559125cceeafcf70c248dcdb036ff`. Its branch is 38 commits ahead / 29 behind the current production-release head `3cd2bfe70b909d22d572c3c294cd802d51f30756`, so branch-name or merge-base assumptions are unsafe.
- **Changed-file comparison:** 20 of 23 paths changed by #1450 are also changed by consolidated PR #1456. The three paths absent from #1456 were checked directly against the production-release tree:
  - `src/worker/public-action-workflow-coordinator.js` is byte-identical at the #1450 head and production-release head (blob `fddfcc58fe654ace0de3ed21310597971266b2b5`).
  - `src/worker/research-workflow-instance.js` differs, but production has the stronger per-action-ID Map deduplication across full evidence history; #1450's later patch uses a first-match filter and truncates to four items. The production implementation is not missing the candidate's intended report-history behaviour.
  - `tests/worker/research-workflow-instance.test.js` differs, but production tests use the durable report repository and assert both public actions and report counters, which is stronger coverage than the candidate's two-action assertion.
- **Decision:** PR #1450 is superseded by the current production-release implementation. Preserve its exact reviewed head in the recycle bin. Do not delete, move, rewrite or force-update its original source branch.
- **Safety:** archive-only Git ref operation. No production source change, deployment, D1 write/migration, Workflow/Cron change, secret/model/budget change, public Moltbook activity or paid service.


## 2026-12-27T03:18:17Z — housekeeping decision: archive five exact PR heads from the v451/v459 remediation sequence

- **PR #1440:** merged documentation-only release-marker PR, exact head `a471e37eaf68abba3a2a6f37fa29ebfc126c98a8`, merge `9e3bf90e1e4a370251e1dcdb458c07f791f16298`. Its only changed files are `DECISION-LOG.md`, `RELEASE-MARKER.txt` and `RELEASE-RUNBOOK.md`; archive the exact merged PR head as a historical release-trigger record.
- **PR #1444:** closed unmerged and explicitly documented as a duplicate of merged PR #1443. Exact head `1eb252a40041f831876edf2a658320eab28f4bc8`; archive as a superseded duplicate. PR #1443's authoritative implementation is already merged and archived.
- **PR #1446, #1448 and #1449:** three successive closed-unmerged versions of the same consolidated heartbeat/publishing/reporting/notification candidate, exact heads `9cd47896eb032cc493c0a2d0c1a8f4b9d4a450a6`, `a152fe2e4a941eb2a48965c7ab8afa43d93e2f5e` and `e46a2f0f81108f93bc9f6d5896ff009c5667696f`. PR #1456 is the consolidated successor. Exact production-tree comparison confirms the wake-slot handoff and public-action history are present in stronger form: production uses exact wake-slot propagation and Map-based per-action deduplication without the candidate's four-item truncation; production tests assert both actions and report counters through the durable report repository. Earlier candidate versions are therefore superseded.
- **Decision:** preserve each exact reviewed PR head in a separately named recycle-bin ref. Keep every original branch unchanged. No deletion, movement, rewrite or force-update.
- **Safety:** archive-only Git operations. No production source edit/deployment, D1 mutation, Worker/Workflow/Cron change, public Moltbook action, secret/model/budget change or paid service.


## 2026-12-27T03:19:39Z — housekeeping decision: preserve exact merged PR #1434 candidate head

- **Evidence:** PR #1434 is merged to `rusty-production-release-20261211` as `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2`, from exact tested head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`. It is not yet indexed in `RECYCLE-BIN.md`, and its canonical archive ref is absent.
- **Content:** bounded additional comment-only continuation after successful new public write following GET-only recovery; exact same-heartbeat lease/deadline and step-budget checks; strict pending-action exclusion; inbox failure diagnostic preservation; existing public-action, challenge, spacing, and rate safeguards.
- **Decision:** archive the exact merged PR head as a historical source snapshot. The later post-merge documentation tails are separate and remain preserved. Original source branch remains untouched.
- **Safety:** archive-only; no branch deletion/movement/rewrite, production source change, deployment, D1 write/migration, Worker/Workflow/Cron change, public Moltbook activity, secret/model/budget change or paid service.


## 2026-12-27T03:21:17Z — PR #1426 explicitly protected: ambiguous-force parser guard is absent from current production

- **Candidate:** closed-unmerged PR #1426, source branch `fix/rusty-ambiguous-force-operand-guard-20261226`, exact head `544df3a8b11a19008167f73aa74d29709fa020d5`.
- **Production comparison:** current production-release head observed as `3cd2bfe70b909d22d572c3c294cd802d51f30756`. The PR branch diverges (4 commits ahead / 138 behind); exact source diff was inspected.
- **Finding:** the production `src/platform/moltbook-verification.js` does not contain PR #1426's raw-unit-boundary parsing and unconsumed-number rejection for explicit other-claw operands. The candidate's regression test proving that the ambiguous “twenty two one” phrase is quarantined before solver interpretation and before any answer submission is also absent from the production test file.
- **Decision:** do not archive, close further, alter or delete this source branch. Keep it protected as unique safety work pending a separate current-base review and exact-head validation. Do not merge or deploy it merely as part of housekeeping.
- **Safety:** no branch or runtime changes made; no production deployment, D1 mutation, public action, challenge replay, model/secret/budget change or paid service.


## 2026-12-27T04:19:27.180Z — critical release-gate defect: existing Workflow version is not refreshed

- **Evidence:** PR #1458 merge `d8107557479b25634769662268a8f3ef38da9dee` is deployed as Worker v467 / version `ced65bb2-fc5e-4d14-87e0-885c38ff454d`, 100% traffic. The controlled release log says the existing Workflow resource is reused without updating it. Cloudflare GET `/workflows/rusty-research-workflow/versions` shows the latest Workflow version is still `55bae53e-bcea-48b6-859a-790b6ac79181`, created 2026-12-23T16:00:27.064Z. Natural 04:15 instance `rusty-online-20261227041500000` used that old Workflow version ID. Thus the Worker bundle is current, but the Workflow class code is not proven current.
- **04:15 heartbeat:** started 04:15:48.738Z, completed 04:17:27.757Z, 35 steps, report `completed-with-holds`, final result incomplete, 6 research steps and no research checkpoint. Ten notifications persisted; one actual thread comment POST, with counter count 1 (so this run does not exercise the two-write continuation counter regression). One thread comment and one older notification reply remain visible-unverified; neither has a rendered green Verified badge. No public PASS. The heartbeat result also carried an active-run lease expiry of 04:46:08.105Z after the Workflow instance completed; do not manually clear it; inspect the next natural wake.
- **Root cause in release policy:** `.github/workflows/deploy-live-release.yml` skips the Cloudflare Workflow API PUT when the resource already exists, and `tests/release-workflow-staging.test.mjs` explicitly asserts that behaviour. Worker version promotion alone does not update the separately versioned Cloudflare Workflow class.
- **Decision:** create one focused corrective candidate on the production release branch. After the exact staged Worker class is live and the Workflow is confirmed idle, the controlled release must PUT the existing Workflow definition to create a new Workflow version, preserving the same resource ID, class/script identity, 1,024-step limit and 3-day success/error retention. Read back the returned Workflow version ID, latest version record and settings before final Worker promotion; verify the final Worker still has the same Workflow binding. Do not call the Workflow PUT manually from chat; only the controlled release workflow may do it.
- **Safety:** no manual heartbeat, no Workflow mutation, no D1 write/migration, no public action, no challenge replay, no Worker restart/pause, no Cron/secret/model/plan/quota change, no automatic rollback. The next natural 04:45 heartbeat remains the only operational wake; it must be judged against its actual Workflow version and exact public evidence.


## 2026-12-27T08:51Z — release run #52083672803 CPU-history gate recheck

- The controlled release passed exact owner-merged PR/current-head verification, exact merge-SHA Source CI, first-pass writing, isolated offline CPU profile, production/staging/isolated dry-runs, no-migration/no-D1-write checks and account-wide D1 reserves. It stopped at the account-wide Cloudflare Free reserve step because the 48-hour scheduled CPU query returned fewer than the required 96 natural Cron samples at the moment of the check.
- D1 evidence at 08:50:16Z: 10 account databases, 3,043,392 rows read and 5,629 written; protected reserve 1,250,000 reads / 25,000 writes. D1 gate passed.
- Read-only replay of the exact full Cloudflare GraphQL analytics query/window (`2026-12-25T08:40Z`–`2026-12-27T08:40Z`) returned 96/96 expected Cron slots, no missing/duplicate slots, all successful on `15,45 * * * *`. CPU median 4.479 ms, p95 8.55 ms, max 13.802 ms. Legacy pre-activation baseline mode does not apply the post-activation max gate. This suggests delayed analytics ingestion at the first check, but the transient discrepancy is not yet proven.
- Read-only Worker deployment GET confirms v471 version `c70ceabc-5787-4002-b9e1-24e62c4aa582`, deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`, 100% traffic. Release branch exact head remains `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`.
- Decision: rerun only the failed controlled `validate-and-deploy` job on the same approved merge SHA, causing every gate to be rechecked. No manual upload, quota/threshold change, synthetic sample, public action, heartbeat replay, D1/KV write, Cron change or gate bypass. If 96-sample gate does not pass again, keep v471 live and investigate the telemetry gap.
- Recorded at `2026-12-27T08:52:52.894Z`.


## 2026-12-27T08:57:36.076Z — second exact-SHA release reserve check still returned incomplete CPU history

- Controlled release run #52083672803 attempt 3 again stopped at the same account-wide Free CPU-history completeness check; no upload or production mutation. D1 reserve passed again.
- The run's read-only Cloudflare GraphQL request returned fewer than 96 scheduled Cron groups. The Cloudflare-connected read-only query of the exact same 48-hour slot window returns 96/96 successful natural Cron records, zero missing/duplicate. The connector readback is independent but does not prove the GitHub workflow token saw the same dataset. A transient analytics-ingestion race is plausible but not yet proven.
- The last successful controlled release run #52076112026, at 07:39Z, reported 96 samples from the same verifier and Cloudflare token. The current failure is therefore a new incomplete analytics response, not a permanently missing analytics permission.
- Decision: add a bounded read-only retry (three total queries, 20 seconds between attempts) only when scheduled CPU history is incomplete, and include the actual received count in the fail-closed diagnostic. Do not change the 48-hour window, 96-slot requirement, Cron schedule, CPU thresholds, quota reserves or any production runtime behaviour. If all attempts remain incomplete, the gate still fails closed.
- New branch: `fix/cloudflare-cron-analytics-retry-20261227`, based on exact release head `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`. This is release-gate reliability only; the already-tested Rusty runtime fix is unchanged.


## 2026-12-27T09:03:47.885Z — query-split release attempt still held on latest Cron ingestion timing

- PR #1466 merged as `df669551d83d832c65f47ee2b245aa59a53780ba`. It correctly separates `workersInvocationsScheduled` from the combined AI/Worker/Workflow analytics query. Exact-head Source CI, first-pass writing and release-owned offline CPU profile passed. The combined-query truncation (55 rows) is fixed without altering any CPU/resource gate.
- Controlled release #52084881598 then stopped at the 96-slot completeness check at `2026-12-27T09:01:11Z`. The release window ended at `08:51Z` (10-minute ingestion delay), so it included the `08:45Z` Cron event only about 16 minutes old. That newest sample was not yet present in the release token's query response at the check time.
- Read-only Cloudflare query of the exact dedicated query and same window `2026-12-25T08:51Z`–`2026-12-27T08:51Z` now returns all 96 expected natural slots, no missing/duplicates, including the 08:45Z sample. This supports a Cloudflare analytics-ingestion timing explanation; no threshold or window has been changed.
- Decision: rerun only the failed controlled `validate-and-deploy` job on the same exact merge SHA, repeating every gate. If it fails again, keep v471 live and investigate. No direct upload, manual Worker action, D1/KV write, synthetic heartbeat, public action or threshold reduction.
- Recycle-bin register updated: duplicate retry/delay branches from closed PRs #1468/#1469/#1470 archived at exact SHA; original refs retained. PR #1466 branch remains protected pending release and natural operational acceptance.


## 2026-12-27T09:06:53.384Z — query-split release attempt #2 still fails CPU history completeness

- PR #1466's dedicated scheduled-CPU query split is merged and passed exact-merge Source CI, first-pass writing and release-owned offline CPU profile. Controlled release #52084881598 attempt 2 nevertheless stopped before upload at the unchanged 96-natural-Cron-sample check. D1 reserve passed; no production mutation.
- The release error does not report the actual row count or missing slot, so the precise second-stage cause is not proven. Cloudflare's current GraphQL documentation says every dataset has node-specific limits on time range, fields and maximum records per query; therefore a dedicated 48-hour query may still be too large or otherwise partial. A 30-minute ingestion buffer is also justified conservatively by the 08:45 event being only 16–19 minutes old at the last checks.
- Decision: next release-preflight-only PR will request the same 48-hour window in two 24-hour chunks (48 natural slots each), increase ingestion delay from 10 to 30 minutes, and report actual received/missing counts if still incomplete. Preserve exactly 96 unique successful natural Cron slots, the 48-hour window, all p95/max CPU thresholds, all Cloudflare Free/D1 reserves and every other release gate. No synthetic data or threshold relaxation.
- This changes only the release verifier; no Worker runtime code, Cron, Workflow, D1/KV, model, secret, plan, public-action policy or production resources. Release branch remains at `df669551d83d832c65f47ee2b245aa59a53780ba`; production remains v471.
- Recorded at `2026-12-27T09:06:53.384Z`.


## 2026-12-27T09:17:38.538Z — partitioned CPU query still short by one row; per-half retry decision

- Controlled release #52086531698 on merge SHA `76ea89e67ec19f9ac869e97dc2b8f9b1d1360ca9` passed merge-SHA Source CI, first-pass writing, offline CPU profile, dry-run, no-migration/no-production-D1-write and D1 reserve. It stopped before upload at the scheduled CPU gate: 24-hour window 2 returned `47/48`. No Worker upload or production promotion occurred.
- Independent read-only Cloudflare queries of the same current 48-hour window returned `48/48` in both halves, zero missing/duplicates, all successful. The GitHub release-token second-half query remains one row short. The failing run did not identify the missing UTC slot; do not guess it.
- Decision: preserve the two non-overlapping 24-hour queries and existing 10-minute ingestion buffer, retry only an incomplete half up to three times with 20-second waits, and log actual/valid counts, GraphQL errors and missing UTC slots. Still require exactly 48/48 in each half and 96/96 overall. If incomplete after retries, fail closed. No threshold, reserve, Cron, runtime or public-safety change.
- The archived PR #1478 source branch contained the desired per-half retry and missing-slot diagnostics, but its Source CI had one stale request-count assertion. New candidate will be based on exact current release head `76ea89e67ec19f9ac869e97dc2b8f9b1d1360ca9` and correct the test to expect six requests when both halves exhaust three attempts.
- Production GET confirms Worker v471 remains at 100% traffic, Cron unchanged. Recorded at `2026-12-27T09:17:38.538Z`.


## 2026-12-27T09:58:29.241Z — stop release pending fresh Cloudflare analytics credential

- Runs #52087921196, #52089212393 and #52089752024 all stopped before upload at the strict 96-slot scheduled-Cron CPU evidence gate. The latest exact-minute query returned zero rows on all three attempts under the GitHub release credential.
- Independent Cloudflare read-only context returned the missing 07:45:46Z record in its exact minute and the full 48/48 partition. This proves a credential-view discrepancy, not the precise missing permission.
- Do not reduce 96/96, substitute connected-context rows, or rerun manually. Production remains v471 at 100% traffic.
- Recommended owner action: refresh GitHub Actions `CLOUDFLARE_API_TOKEN` with a token retaining all current deployment/D1/Worker/Workflow permissions plus account-wide `Account Analytics: Read`. Never paste the token into chat.
- PR #1493's separate-token workflow change was closed unmerged because the protected release workflow requires separate owner review. No bypass or credential modification was made.
- After the owner confirms the secret update, use a new owner-merged release marker and the normal controlled release. Keep all existing deployment gates intact.


## 2026-12-31T10:03:10.271Z UTC — decision: bounded stale-snapshot fallback and truthful status-only heartbeat

- **Authority:** owner-approved continuation in the current Rusty engineering session. Recorded at 2026-12-31T10:03:10.271Z UTC.
- **Observed source state:** production release branch `rusty-production-release-20261211` is still at exact base `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`; GitHub open-PR inventory is zero. Production source remains the 09:31 UTC controlled release. No code or production state changed in this decision record.
- **Account-use assumption:** the owner is the only person with access to the Cloudflare account. Do not invent a separate allowance for other account users. The D1 Insights reconciler must nevertheless continue counting every D1 database in the account; `otherDbRowsRead/otherDbRowsWritten` are other-database totals, not a count of other people.
- **Candidate design:** use the newest persisted snapshot as a fallback only when its structure, counters, reporting window and monotonicity are valid, and its retrieval age is no more than 90 minutes. Never label it provider-verified when the provider supplies no completeness watermark. Recalculate a conservative tail over the complete gap from the Insights window end to the evaluation time, using the existing max-of-baseline/current-day rate and x2 multiplier.
- **Admission:** retain all account-wide measured database usage, primary/local metering, other-database usage, pending/unknown reservations, poller overhead, per-step caps, 75% working ceilings and the protected 25% Free reserve. Admit D1 work only when the complete reservation and minimum work/finalization/settlement reserves still fit. Missing, malformed, regressed, incomplete or over-90-minute snapshots remain non-admissible.
- **No-safe-admission path:** emit a truthful Worker status-only record for the natural scheduled slot, with zero Workflow starts, zero D1 work beyond preflight, zero public writes and no claim that research or posting ran. Preserve the existing PostHog content-free single-send/no-retry limit; do not add another request.
- **Scope:** one consolidated candidate from the exact current production release base; no migration, no production D1/KV writes, no synthetic heartbeat, no manual Workflow dispatch, no public Moltbook action, no Cron/binding/secret/model/limit/reserve change. Existing unrelated/orphan branches remain untouched.
- **Validation:** exact-head offline regressions must cover fresh and stale boundary cases, dynamic tail growth, all-database accounting, monotonicity, fallback age expiry, budget exhaustion and status-only behaviour. Release only through the existing controlled workflow after every exact-head gate passes; natural heartbeat acceptance remains separate.

---


## 2026-12-31T10:05:38.892Z UTC — audit finding: status-only log correlation must match returned heartbeat ID

- Reviewed candidate commit `4ef390a1514d297308935816fc0740280a0eb5a7` against its exact diff. The status-only return contains the deterministic natural heartbeat ID, but the corresponding `rusty-worker-step-batch-finished` log still writes `heartbeatId: null`.
- Decision: correct the log to use the same derived ID as the returned status-only record, then add/retain an exact regression assertion. No production state or public activity is involved.
- No other source change is included in this correction. Exact-head CI has not yet run; do not claim validation.


## 2026-12-31T10:05:54.257Z UTC — audit: GitHub connector commit-tree lookup error

- A read/commit-preparation script expected the normalised commit response to expose `commit.tree.sha`; this connector response omits the tree object. The script stopped before creating a tree, commit or moving the candidate branch ref. Two unattached Git blobs may have been created; they are not referenced by any branch or commit.
- Decision: retrieve the exact Git commit tree through the supported read-only GitHub REST endpoint, verify the candidate branch head remains unchanged, then retry the two-file correlation correction with an expected-SHA ref update.
- No source ref, PR, production resource, D1 data or public Moltbook activity changed.


## 2026-12-31T10:06:22.150Z UTC — implementation checkpoint: bounded D1 fallback candidate committed

- Candidate branch: `fix/rusty-d1-stale-snapshot-fallback-status-only-20261231`; exact head `35965c91ae741341a48e9f74c6e6ed3f07c65b0a`; exact production base `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`.
- The first candidate commit `4ef390a1514d297308935816fc0740280a0eb5a7` implements opt-in 90-minute stale fallback, dynamic reporting-gap estimation, reservation freshness metadata, stale-snapshot refresh in Workflow steps, status-only preflight output and explicit PostHog status. A follow-up `35965c91...` aligns the status-only Worker log heartbeat ID with the returned natural-slot ID and adds a matching assertion.
- Offline regressions were added for the 90-minute boundary, full-gap tail estimate, rejection of regressed snapshots, account-wide other-database usage, reservation/Workflow refresh and status-only no-Workflow behaviour. These tests have not yet run; exact-head CI is required.
- No production Worker/Workflow/Cron/D1/KV mutation, schema migration, manual/synthetic heartbeat, challenge replay or public Moltbook action occurred. No secrets, model, limits or protected reserves changed.
- Next: open one draft PR to trigger the existing exact-head read-only CI lanes; inspect all results and repair only this candidate. Do not merge or deploy until every required gate passes.


## 2026-12-31T10:07:07.105Z UTC — draft PR #1673 opened; exact-head validation running

- Draft PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1673. Base `rusty-production-release-20261211` at `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`; head `35965c91ae741341a48e9f74c6e6ed3f07c65b0a`. One candidate only; no competing open PR existed at creation.
- Exact-head runs started: Source CI `52945062173`; fast feedback `52945062165`; first-pass writing `52945062264`; offline CPU profile `52945062161`.
- First-pass writing has passed. Source CI, fast feedback and offline CPU profile were still in progress at this checkpoint. No test suite or production release is yet declared passed.
- Draft PR creation does not deploy production. No merge, Cloudflare mutation, D1/KV production write, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.


## 2026-12-31T10:07:47.514Z UTC — audit: live GitHub job logs unavailable while runs are active

- Read-only request for logs of the still-running Source CI and fast-feedback jobs returned HTTP 404 `BlobNotFound` from GitHub's temporary log store. The jobs remain listed as in progress; this is not evidence of a test failure.
- Decision: use the supported job-step and workflow-run status endpoints while jobs are active, then retrieve logs only after completion if needed. Do not rerun or dispatch workflows manually.
- No branch, PR, production resource, D1/KV data or public Moltbook activity changed.


## 2026-12-31T10:08:48.402Z UTC — release decision: PR #1673 exact-head gates all green

- PR #1673 exact head `35965c91ae741341a48e9f74c6e6ed3f07c65b0a`, exact base `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`; release branch still equals the exact base. PR is mergeable, the only open PR, with no review threads or requested changes.
- Exact-head checks all completed successfully: Source CI run `52945062173` (2,848/2,848 full offline tests; reproducible production build and dry-run isolated bundles); fast feedback `52945062165` (2,704/2,704); first-pass writing `52945062264` (157/157); offline CPU profile `52945062161` (46 offline profiles, success, live credentials explicitly empty).
- The four exact check-runs are all `completed/success`. No failed, pending or skipped required check remains. No production deployment was performed by these PR checks; Wrangler steps were dry-runs and artifacts were GitHub Actions artifacts.
- Decision: mark the sole candidate PR ready and merge it using the normal merge method, with expected head pinned to the exact tested SHA. Production deployment, if any, must occur only through the existing owner-gated controlled release workflow and its live Free/D1 reserve and CPU checks. Do not bypass a failed/held gate.
- No D1/KV production writes or migrations, manual/synthetic heartbeat, Workflow dispatch, challenge replay or public Moltbook action occurred during validation.


## 2026-12-31T10:09:11.317Z UTC — PR #1673 merged on the exact tested head

- PR #1673 was marked ready after the four exact-head checks passed, then merged with expected head `35965c91ae741341a48e9f74c6e6ed3f07c65b0a`.
- Merge commit: `0321f9409484816a26a87e89d6c9eb95ece80007`. Read-back confirms PR #1673 is closed/merged and `rusty-production-release-20261211` now points exactly to that merge commit. The previous production release base was the exact first parent.
- The open-PR search response was inconsistent (one result without a normal issue number); recheck the authoritative PR state before any further candidate work. No second candidate was opened.
- Merge is not a deployment claim. Await only the automatically triggered controlled production release workflow; do not manually dispatch, upload or promote. Existing live D1 Free reserve, exact CPU and all other release gates remain mandatory.
- No direct production Cloudflare mutation, D1/KV write/migration, manual heartbeat, Workflow dispatch or public Moltbook action was performed by the merge action.


## 2026-12-31T10:11:17.215Z UTC — release held: 09:45 natural slot has no successful Workflow event

- Controlled release run `52945408730`, job `163922128451`, stopped at `Verify remaining non-D1 Cloudflare Free reserves and current-production-version CPU`. Exact message: Cloudflare Workflows analytics is missing the successful Workflow event for natural instance `rusty-online-20261231094500000`.
- This matches the independently reviewed 09:45 production preflight result: stale D1 snapshot, `preflight=true`, `ran=false`, zero Workflow instance and zero public writes. It is not a source-test failure. The candidate was not promoted and the prior Worker version remains active.
- Decision: inspect the release verifier and its tests to determine how a real, structured status-only natural Worker event should be represented as a deferred/no-Workflow sample. Do not fabricate a successful Workflow event, do not mark Workflow CPU as PASS, and do not bypass the release gate. Any repair must preserve strict validation for genuine missing/crashed Workflow events and require exact rendered/observability evidence.
- No further Cloudflare action, D1/KV write, migration, Workflow dispatch, manual heartbeat or public Moltbook action occurred after the release hold.


## 2026-12-31T15:17:22.000Z UTC — production diagnosis: D1 reservation stranded by query-cost underbound (pre-change)

- Read-only Workers Observability evidence distinguishes the incident chain. The 09:45 natural heartbeat deferred at preflight because `d1-account-usage-snapshot-stale` (`RST-RES-006`), with zero steps/public writes and an exact Workflow 404. The 10:15 natural heartbeat started a Workflow using a fresh-enough snapshot and a pending reservation of 200,000 D1 rows read / 18,440 written, then errored at `notification-page:no-unit-1` with `d1-query-cost-bound-violated: query=research-record-upsert, read=2/1, written=4/7`. Its failure-report and `d1-governor-settle-v1` steps also failed with `D1DailyGovernorError`; the reservation remains pending.
- The complete 10:15 Observability window contains 126 D1 spans, 3,609 rows read, 81 rows written, and no missing span metadata. `research-record-upsert` executed twice; each execution read 2 rows and the maximum observed write count was 5. The candidate cost policy still declared `bound(1, 7)`, under-reserving reads. The preflight meter separately records 6 reads / 2 writes; the full Observability total covers the complete natural invocation window.
- Every natural heartbeat from 10:45 through 15:15 deferred with `d1-governor-heartbeat-in-flight` (`RST-RES-006`), zero Workflow steps and zero public writes. The 15:15 event is on Worker version `ed286880-b8d2-4d7a-8f2b-93a936b0f16a`, event `01MB6AQT0Z0000000000000007`, request `20691a469216a14a1998401e370e46c6`.
- The 10:15 public post `f94589db-879e-4a7a-b58b-63bc8d799c3d` was accepted and published. Its Workflow API-only readback held it because the rendered badge was not confirmed. One essential GET-only rendered profile scrape confirms the exact profile card contains the green `AI challenge passed` / `Verified` badge. Do not retry or create another post; reconcile the existing held record through a safe application path only.
- Decision: correct `research-record-upsert` to reserve 2 reads / 7 writes and add regression coverage. Separately, design an exact-ID recovery for the stranded 10:15 reservation; do not resume its old work or manually mutate D1. Keep the public action non-retryable until its held record is reconciled.
- The sole open candidate is draft PR #1675. Its five green checks belong to head `65d55606b10d3d110dad945c39b6e6771d402c15`; a subsequent cost-policy/test patch changed the head to `cf62e4c03bf8634bcd6f16e1fd6b3581c75f0c31`, for which no Actions run is yet available. Its activity-control adapter remains offline-only and rejects real budget grants; it does not yet enable public activity independently of D1.
- No Worker/Workflow/D1/KV/DO/Cron production mutation, deployment, manual heartbeat, public write, challenge replay, model change or secret change occurred. Browserless rendered-read attempt was unavailable due its account usage limit. One essential Firecrawl profile scrape used 1 credit; no other Firecrawl operation was run.

## 2026-12-31T15:22:00.000Z UTC — decision before meter correction: preserve known usage on cost-bound failure

- The 10:15 D1 query returned valid provider metadata (`rows_read` and `rows_written`) before raising `d1-query-cost-bound-violated`. The current meter increments `unknownMetadataCount` for this case even though the actual usage is known. This makes `settleHeartbeat` reject the snapshot and strands the reservation, despite actual total usage being far below its reserved envelope.
- Keep the query-cost violation fail-closed for further business work, but do not misclassify valid provider metadata as unknown. Increment `overBoundCount`, retain the actual row counts, and allow the governor to settle only if the full actual usage plus its settlement reserve remains within the existing reservation. Missing/invalid provider metadata must continue to poison the snapshot and block settlement.
- Add regression tests for: observed 2-read / 4-write upsert being within the corrected 2/7 bound; 3-read upsert still throwing while retaining complete actual usage metadata; and the governor settling a complete snapshot with `overBoundCount=1` only when total usage fits the reservation. No production D1 write or recovery is authorised by this code change; exact-ID recovery remains a separate gated implementation.


## 2026-12-31T15:36:25.290Z UTC — candidate validation and outstanding production recovery

- The PR #1675 branch has been actively updated by the candidate workstream. The missing `idx_rusty_runtime_pending_action_submissions` index was confirmed as a real schema gap: the repository query forces that index, and it was absent from the earlier nine migrations. A new migration `0010_pending_action_submissions_index.sql` and offline D1 fixture application were added in later candidate commits. Do not deploy a head that lacks this migration.
- The latest completed full-suite run on candidate head `02dc570ce1dcd822eecad126c76cddec25c00fa5` passed 2,918/2,919 tests. The sole failure was the 48-slot workload test's simulated notification reply being rejected by the first-pass quality gate as `notification-reply-incomplete-or-too-long` / `incomplete-final-word`. The quality gate behaved correctly; the test fixture, not production acceptance logic, needed a valid complete draft. Candidate head `9f75408201e1818d5f744deaa0806658ac56cf13` now routes the offline notification AI fixture by seeded source context; its full CI is in progress and must be checked before claiming success.
- The earlier exact-head CI failures for the over-bound metadata assertion and frozen platform test were corrected in subsequent candidate commits. The D1 meter now preserves valid provider row counts on a query-cost-bound violation while incrementing `overBoundCount`; it still throws and stops further business work. The corrected `research-record-upsert` bound is 2 reads / 7 writes. The governor regression verifies known actual usage can be settled when it remains inside the reservation plus settlement reserve; missing metadata remains fail-closed.
- Release evidence remains blocked by the 2026-12-23 errored Workflow `rusty-online-20261223131500000`: its actual detail is `TypeError: unapproved error detail`, which does not match the exact previously approved prepared-public-action failure record. Do not weaken the verifier or change the expected error to the generic redacted text without independent step-level evidence. Keep this incident unverified and release-blocking.
- The 2026-12-31 10:15 Workflow still owns the pending 200,000-read / 18,440-write reservation. Its known Observability totals are 3,609 reads / 81 writes across 126 D1 spans with no missing metadata, and the exact failure is `d1-query-cost-bound-violated: query=research-record-upsert, read=2/1, written=4/7`. The later 10:45–15:15 natural slots deferred on `d1-governor-heartbeat-in-flight`. The candidate still has no exact-ID, idempotent recovery path for this stranded reservation. Implement and test a narrowly scoped recovery that verifies the exact terminal Workflow error and reservation fields, settles only measured usage plus reserve, never resumes old work, and leaves the existing public action non-retryable.
- The 09:45 stale-snapshot deferral and 10:45–15:15 in-flight deferrals must be added to the release verifier only from exact event/request IDs and timestamps. Do not fabricate missing event metadata. The 10:15 failure must not be allowlisted as resolved until the exact-ID reservation recovery is implemented and covered by tests.
- PR #1675 remains the sole candidate and must remain draft/unmerged until exact-head CI is green, the stranded reservation recovery is tested, the 12/23 error is resolved or independently verified, the missing deferral evidence is complete, and the DO activity-control lane has a real adapter plus account-wide Free-tier headroom proof. No production D1/Worker/Workflow/KV/DO/Cron mutation, deployment, public Moltbook write, challenge replay, synthetic heartbeat, model switch, or secret change occurred during this continuation.


## 2026-12-31T15:36:59.753Z UTC — exact cause of remaining 48-slot test failure (pre-change)

- Exact-head CI on candidate `9f75408201e1818d5f744deaa0806658ac56cf13` still reports 2,918/2,919 tests passing. The only failure is the offline 48-slot workload test's fifth notification reply fixture: `Interesting one, Number 1. I'd check who measured it and when.` It is 62 characters and the quality checker classifies the trailing `when` as `incomplete-final-word`. The gate correctly rejects that fixture; do not weaken the writing-quality gate or change production acceptance logic to make the test pass.
- Decision: change only the simulated reply to a clearly complete, context-appropriate sentence ending in a concrete noun (for example, `I'd check the source and the date.`). Preserve the existing first-pass quality checks and the test's requirement that all 15 replies complete.


## 2026-12-31T15:39:29.837Z UTC — 48-slot workload test uses the wrong AI lane mix (pre-change)

- Exact-head source CI on candidate `72ade9098cd254e22a4915d40eed90f26943d886` still fails only the 48-slot workload test. The log shows ordinary-comment quality rejections, repeated openings, output-limited responses, provider errors and eventual `ai-daily-neuron-quota-exhausted` in the test harness.
- Root cause: the test seeds 35 jobs as `ordinary-comment`, but the production daily AI budget reserves 23 ordinary comments, 10 initial-discussion comments, 2 conversation returns and 15 notification replies (50 total comments/replies), plus five posts. The test overloads the ordinary-comment lane by 12 and also routes every non-notification AI prompt through a post-oriented generic fixture. This is a fixture/model mismatch, not evidence that the production daily AI allowance should be increased.
- Decision: make the offline 48-slot test use the real 23/10/2/15 lane allocation and provide varied, complete, lane-appropriate fixture drafts. Preserve the 9,670 working-neuron allowance, the protected lane reservations, first-pass quality checks and fail-closed quota behavior. Do not increase production AI limits to make the test pass.


## 2026-12-31T15:42:03.403Z UTC — full-workload replay exposes stale fixture timestamps (pre-change)

- Exact-head source CI on candidate `75a68064558c50d31b3dc5a59f8c22a94a4e3e3c` still fails only the 48-slot replay. The newly exposed durable job states show one ordinary comment completed and the other 34 failed with `comment-expired-before-immediate-publish`; 14/15 notification replies completed and one expired. This is expected production expiry protection: the test seeds the comment jobs too early, then processes them across the 48 natural slots.
- The same replay still creates 35 jobs in the `community-comment` AI lane, whose protected allocation is 23, and the generic fake AI drafts produce low editorial scores, repeated openings, output truncation and quota exhaustion. This is not a reason to relax expiry, increase the AI allowance, or weaken writing checks.
- Decision: correct the replay fixture so each job is created close enough to its intended natural slot to remain inside the real immediate-publish window; model the 23 ordinary / 10 initial-discussion / 2 conversation-follow-up / 15 notification allocation; and provide varied complete lane-appropriate drafts. Keep the real expiry and budget rules unchanged.


## 2026-12-31T15:45:24.308Z UTC — notification repair budget is not wired to its reserved lane (pre-change)

- The 48-slot CI replay on candidate `6a8fd1e6577ed0486b61ac50c0e9dfadacb7041e` passes 2,918/2,919 tests; the only failure is that all 15 notification replies do not complete. The log shows a pre-inference `ai-daily-neuron-quota-exhausted` failure after the notification first-draft lane has been consumed.
- Source inspection confirms `AI_DAILY_WORKLOAD` and the runtime limit table reserve a distinct `aiNotificationReplyRepairs` bucket, but `createAccountedAiWritingService.retryCommentOnce` keeps notification repairs on purpose `notification-reply`, and the `neuronBuckets` mapping has no repair-bucket override. Thus a notification repair can compete with the 15 first-draft reservations while the protected repair allowance remains unused.
- Decision: keep notification prompts/models and purpose as `notification-reply`, but route only their repair reservation to `aiNotificationReplyRepairs`. Add a regression assertion to the existing notification-repair test that the first draft reserves `aiNotificationReplies` and the repair reserves `aiNotificationReplyRepairs`. Do not raise the overall AI allowance or alter retry limits.


## 2026-12-31T15:47:32.299Z UTC — repair-lane limit table omission found (pre-change)

- The notification-repair routing patch correctly requests `aiNotificationReplyRepairs`, but the production runtime's `createLimits()` table defines `aiNotificationReplies` and omits `aiNotificationReplyRepairs`, despite the daily workload allocation containing a reserved repair amount. The D1 repository therefore rejects the repair reservation with `TypeError: unknown resource bucket`, which the full runtime regression surfaces as `draft-repair-pipeline-failed`.
- Decision: add `aiNotificationReplyRepairs` to the runtime limit table with `dailyLimit: AI_DAILY_BUDGET.aiNotificationReplyRepairs` and parent `aiNeurons`. Keep it separate from the first-draft lane; do not merge the two caps or increase the total working allowance.


## 2026-12-31T15:49:06.378Z UTC — notification repair allocation must be split, not duplicated (pre-change)

- The first integration attempt to add `aiNotificationReplyRepairs` to `createLimits()` failed validation because `AI_DAILY_BUDGET.aiNotificationReplyRepairs` was undefined. The workload calculator currently assigns the 15 notification repair calls to `aiNotificationReplies` as well, so it never creates a separate repair allocation.
- Decision: change only the repair workload row to bucket `aiNotificationReplyRepairs`. The same 15 repair calls are already included in the total workload estimate, so this is a bucket split, not an increase in the 10,000-neuron free allowance or the 9,670 working allocation. Keep the first-draft and repair caps separate and preserve the existing total/safety reserve.


## 2026-12-31T15:51:11.891Z UTC — update runtime budget regression for the split repair bucket (pre-change)

- The latest offline CPU profile on candidate `53e798102076b8390fd0d99dbb7c5435b414a837` now reaches the runtime tests. Two failures are test-only: the new repair-budget assertion uses an undefined `now` variable, and the full-capacity test's `coreBuckets` list omits the newly separate `aiNotificationReplyRepairs` bucket, so it sums 6,313 instead of the unchanged 6,748 total workload allocation.
- Decision: use the test's existing fixed timestamp for the repair-budget snapshot and include `aiNotificationReplyRepairs` in the core bucket reservation list. Preserve the 6,748 working allocation and 3,252 safety reserve; do not increase the total budget.


## 2026-12-31T15:51:40.443Z UTC — notification repair budget wiring implemented; exact-head validation restarted

- Candidate source now routes notification repair reservations to `aiNotificationReplyRepairs` while preserving the `notification-reply` prompt/model purpose. The daily workload calculator now allocates the same 15 repair calls to that separate bucket; the total workload is unchanged. Runtime limits define the bucket under `aiNeurons`. The focused writing regression verifies first drafts reserve `aiNotificationReplies` and repairs reserve `aiNotificationReplyRepairs`.
- The first integration run exposed two test-only omissions: the new snapshot assertion used an undefined timestamp, and the full-capacity bucket list omitted the separate repair bucket. These were corrected in a subsequent candidate commit; the current branch head is `20dd7ef4c3d4d1cb36ce050b49460c29796b3745`. First-pass writing and offline verification checks are green; source CI, fast feedback and offline CPU profile are running on that exact head.
- No production Worker, D1, Workflow, KV, Durable Object, Cron, Moltbook or secret mutation occurred. The D1 stranded-reservation recovery and release evidence blockers remain outstanding.


## 2026-12-31T15:55:50.774Z UTC — notification workload fixtures still fail the first-pass-only gate (pre-change)

- Exact-head source CI on `e042fbe25e5c39ec15e6be72b98df809ca6165f6` still fails the 48-slot replay: all 15 notification jobs end in `notification-draft-first-pass-only-terminal`. The stored payloads show some editorial reviews pass, but other drafts are incomplete or fail the remaining first-pass checks; at least one reply ends with the dangling final word `then`. The notification source comments are all generic variants of `What do you reckon about this claim, Rusty? Number N.`, so the test does not provide substantive topic context.
- Decision: seed 15 distinct, concrete notification comments and provide matched, varied, complete replies. Route the fake AI response by the exact notification/source identifier rather than relying on a global call counter. Keep `firstPassOnly` enabled and retain the real editorial, completeness and quota checks; do not auto-repair or publish rejected drafts in this test.


## 2026-12-31T15:57:05.610Z UTC — correct escaped case-number matcher in offline notification fixture (pre-change)

- Inspection of the newly written workload fixture found the matcher was emitted as `/Case\\s+(\\d+):/i`, which matches literal backslashes rather than whitespace/digits in a JavaScript regex literal. That would route notification prompts into the post fallback and invalidate the test.
- Decision: change the regex to `/Case\s+(\d+):/i` so the fake AI selects the response by the exact source case number. No production code or quality gate changes.


## 2026-12-31T19:25:49Z — PRE-CHANGE AUDIT: expose the existing per-slot post-queue evidence in the failing notification assertion

- Exact candidate head before this diagnostic-only change: `undefined`; PR #1675 remains open and draft.
- Exact-head full Source CI run #53024786673 failed 1 of 2,922 tests: the 48-slot full-workload replay. It completed 35 ordinary comments and five scheduled posts, but only 10 of 15 notification replies. The five later notification records were not durably created/acknowledged.
- The test already records `postQueueStatus`, `postQueuePostsProcessed`, `notificationLaneDeferredReason` and `notificationDeferredWorkUnits` in each `perSlotSteps` item. However, the failing notification assertion's diagnostic JSON omits those fields, so the CI failure cannot identify the first slot where page processing stopped.
- Planned change: include those already-captured, non-sensitive per-slot fields in the existing failure diagnostic only. Do not change production source, page sizes, queue selection, workload, caps, AI reservations, retries, verification, or pass conditions. Re-run the exact full replay to obtain the missing evidence before any runtime fix.
- No production Worker/Workflow/D1/KV state, live public activity, secret, model, budget or resource setting is changed.


## 2027-01-01T01:25:00Z — ordinary-comment source-lane decision

- Global-feed/search posts are eligible for the ordinary-comment producer only when the source adapter has a valid source timestamp inside the existing 72-hour discovery window (five-minute future tolerance). A global post without a fresh timestamp is dropped; it must not fall back into thread participation.
- Posts sourced from explicitly selected submolt/community feeds remain `thread-participation` jobs. Joined conversations and notification replies remain separate.
- Ordinary jobs use deterministic ID `ordinary-comment-<postId>`, idempotency key `ordinary-comment:<postId>`, exact source `postId` and draft `text`, verified AI-writing proof, saved editorial review, and the existing shared public-action budget/authority. The existing consumer's exact source-post GET, shared daily cap, per-heartbeat limit, 21-second write gap, no-blind-retry and rendered green Verified requirement remain mandatory.
- Candidate/job recovery checks the ordinary-comment identity and the legacy thread-participation identity before drafting again. `comment-queued` is terminal for candidate selection, included in D1 discovery history with `commentDraftedAt`, and excluded from D1 due-candidate cursors.
- This is an offline-tested source implementation only. Do not deploy or claim public acceptance until stale-D1, DO/AI reservation and account-wide resource gates pass; after deployment, require rendered public green Verified evidence.
