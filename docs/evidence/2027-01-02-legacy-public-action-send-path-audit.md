# 2027-01-02 — legacy public-action send-path audit

## Current result

**The previously suspected unmarked D1 community POST path is no longer present in the current candidate source.** The earlier finding below is retained as history but is superseded by the marker lifecycle implementation and actual-D1 fence regressions.

This is an offline source and fixture audit only. No production resources were read or changed.

## Current proven call path

1. The heartbeat engine invokes `executeCommunityActionJob` for normal `follow-agent` / `thread-participation` work and GET-only recovery.
2. The executor requires durable preparation, receipt and readback repository methods. It saves the immutable intent and reservation, persists the running job, and requires `beginPublicActionSubmission(...)` to return `started` before calling `communityActions.submit(intent)`.
3. If preparation or start is denied, the executor holds the job and returns zero public writes. Reused/started work goes through the GET-only recovery path; it is not POSTed again.
4. The central heartbeat/Cron and Workflow path uses `submitPublicActionWorkUnit`, which requires the same durable marker methods and a newly authorised started marker before calling the platform submit adapter. An already-started marker is not a second POST permit.
5. The platform community-action client contains the HTTP write implementation; callers reach it through the guarded executor or shared submission work unit.

The `storage.claimAction` guard remains relevant to the separate Activity-Control/DO adapter: that adapter fails closed until its atomic claim lifecycle is integrated. It is not evidence that the D1 adapter bypasses the D1 submission marker.

## D1 fixture evidence

- The one-way fixture blocks new submission markers and prepared→started transitions after activation; it preserves already-started evidence for terminal receipt/readback handling and prevents forged transitions or deletion.
- The actual D1 repository/executor regression proves a marker-backed `thread-participation` action is held before the external submit call when the fence is active.
- A second actual-D1 regression has now been added for `follow-agent`, using the same repository methods and fixture. It asserts a held result, zero public writes and zero calls to `communityActions.submit`. The regression passed in the exact-head Source CI suite (3,299 offline tests, 0 failures).
- Application-level tests separately prove the DO-backed follow route fails closed while atomic Activity-Control claims are unavailable.

## Remaining correction and cutover proof

- Complete the direct network-write inventory across normal Cron/heartbeat, Workflow, retry, recovery, and legacy scheduled entrypoints; confirm there is no second caller or alternate transport path.
- Prove exact no-send retry identity and that an already-started action can only be reconciled by GET/readback.
- Run the actual-D1 follow-agent and thread-participation fence regressions on the final exact candidate SHA.
- Design and review the production fence migration, including atomic trigger coverage for every submission state transition and all relevant write aliases.
- Reconcile pre-fence started sends from immutable snapshot evidence; quarantine ambiguous outcomes and never replay POSTs.
- Prove target D1→DO import parity, durable restart/readback, old Workflow drain and no post-fence write bypass.
- Production migration, fence activation and live validation require separate explicit authorisation.


## Source files reviewed

- `src/application/heartbeat-engine.js`
- `src/application/community-action-executor.js`
- `src/persistence/d1-heartbeat-repository.js`
- `src/worker/public-action-workflow-coordinator.js`
- `tests/fixtures/d1/public-action-authority-fence.sql`
- `tests/persistence/d1-public-action-authority-fence.test.js`
- `tests/application/community-action-executor.test.js`

## Status

- Legacy direct-send route identified: **PASS**.
- Existing fence fixture protects marker-backed submissions: **PASS**.
- Legacy follow/thread route covered by marker-backed fence: **PASS in offline fixture tests on exact PR head**.
- Production migration, fence activation, started-send drain and production parity: **NOT RUN**.


## 2027-01-02T00:31:00Z UTC — exact thread-listing regression found and corrected in source

- CPU-profile run 53223130798 failed one test: stale recovery keeps a page-only green-badge comment held without exact thread listing.
- The failure showed hasExactPublicVisibilityProof() accepted a rendered page-card badge with a matching comment ID even when no exact thread listing or parent relationship existed. That could incorrectly settle a public comment as visible.
- Corrected the proof rule: comment/reply/thread-participation visibility now requires an allowed authoritative thread-listing source plus threadListed === true, or a profile listing with an explicit confirmed parent relation. A rendered badge/card by itself is not publication proof.
- Removed the now-unused rendered-card source allowlist.
- The existing regression test is the acceptance check for this distinction. The fix is not yet validated on the exact latest SHA; no progress percentage is increased.
- Last known candidate before this fix: 16a78c6d5e2caa013c60db7fe9d74cdb2e0e8b5f. Fix commits: 582e4dbe816d600fc12fd7a4ab3d9db688083e3c and ecce4bf957479d81a325bb24044d308c79eab832.
- No production resources or public actions were used.


## 2027-01-02T00:33:00Z UTC — publication visibility policy clarified

- The 00:31 change that removed exact rendered-card acceptance was superseded after reconciling the test with the platform readback contract and the standing publication rule.
- The platform readback only emits the page-card evidence after matching the expected comment ID, content and author on the public target-post page. That is positive public-visibility evidence even when the exact thread API is unavailable and the green Verified badge is absent.
- Stale recovery therefore accepts either (a) an exact authoritative thread listing / confirmed profile-parent relation, or (b) the exact rendered public target-post comment card with matching remote ID. The badge remains separate metadata and is not required for publication PASS.
- The regression test was updated to assert this positive visibility path, including settled reservation, completed job, preserved unverified badge metadata and zero public writes during recovery.
- Current source-policy commit: 4c8687c0a8b1ac4944aa551ea93e5a947ee43f80. The earlier 00:31 strict-thread-only note is superseded by this clarification. Exact-head CI remains pending; percentages unchanged.


## 2027-01-02T00:47:15Z UTC — candidate public POST path audit and exact-head validation checkpoint

- Reviewed the two HTTP POST implementations in the candidate platform clients and their application/Workflow callers.
- The community-action client POST is reached from `executeCommunityActionJob`. That executor now requires a durable preparation marker, saves the owning job as running, then requires the atomic `beginPublicActionSubmission` transition to return `started` before calling `communityActions.submit`. Missing/denied preparation or start returns held with zero public writes. Existing started work is routed through GET-only recovery; it is not POSTed again.
- The heartbeat platform POST is reached through `submitPublicActionWorkUnit`. That helper rejects storage adapters without both durable marker methods, writes preparation before start, and only invokes `platform.submit` after a successful `started` result. An `already-started` result returns an unknown receipt for later GET-only reconciliation and does not invoke the platform POST. The Cron/heartbeat path and Workflow coordinator both use this helper.
- The fixture fence test covers the legacy unmarked community start: it blocks normal start, relabelled readback start, same-update reservation-key removal, and insertion already running. It allows terminal GET-only state persistence. A marker-backed job can be set running, but its prepared→started submission transition is blocked after fence activation.
- The actual D1 repository/executor regression also activates the fixture fence and proves the marker-backed follow/thread-participation executor is held before `communityActions.submit` (zero public writes).
- Exact candidate SHA at this checkpoint: `210cf52f3771749cb304f419d47e8e7086ee45b8`. First-pass writing, offline verification, fast PR feedback and isolated CPU profile passed on this SHA. Full Source CI was queued/running and had not yet returned; no all-five exact-head pass is claimed.
- This closes the offline call-path review slice but does not close Job 9. The production migration, production D1 fence activation, full deployed old Worker/Workflow inventory, pre-fence started-send drain/quarantine, immutable production snapshot/import acknowledgement and production parity remain outstanding. No live resources or public actions were used.
- Job 9 remains **65% offline / 0% production** pending exact-head Source CI and remaining cutover evidence. Overall release remains **39% — BLOCKED**.


## 2027-01-02T00:50:00Z UTC — actual-D1 follow-agent fence regression added

- Added `actual D1 repository fence stops follow-agent executor before direct POST` to `tests/persistence/d1-heartbeat-repository.test.js`.
- The test persists a follow-agent job and immutable per-attempt intent using the actual D1 repository, activates the local one-way fence fixture, then calls the real community executor. Acceptance: held at preparation, zero public writes, zero `communityActions.submit` calls, and no submission marker created.
- Existing actual-D1 thread-participation regression remains in place. Both community action kinds now have direct executor/fence regression coverage in the fixture suite; this is not production migration evidence.
- Exact candidate code commit containing the new test: `4fd3015eb92a64ae1f8c7b7c40e6f7dbd145653e`. Exact-head CI has not yet returned for this commit.
- No percentage increase: Job 9 remains **65% offline / 0% production** pending test validation and remaining all-entrypoint, migration, started-send drain and production-parity proof.


## 2027-01-02T00:54:26Z UTC — follow-agent actual-D1 fence regression passed

- Candidate code commit: `4fd3015eb92a64ae1f8c7b7c40e6f7dbd145653e`.
- Added the matching actual-D1 repository/executor fence regression for `follow-agent`, complementing the existing `thread-participation` case. Both seed an immutable attempt intent, activate the local one-way fence, invoke the real community executor and assert held-before-POST, zero public writes, zero submit calls and no new submission marker.
- On this exact code commit, first-pass writing, offline verification, isolated CPU profile and fast PR feedback all passed. Fast PR feedback selected the full offline test suite and reported **3,299 passed, 0 failed**. This includes the new follow-agent fence regression.
- Source CI run `53225364897` was cancelled before completing its release build/proof stages. The cancellation is not recorded as a test failure; Source CI remains outstanding. No five-of-five exact-head pass is claimed.
- Job 9 offline acceptance evidence therefore advances **65% → 70%**; production remains **0%**. The remaining Job 9 work is production fence migration/activation approval, deployed legacy Worker/Workflow inventory, immutable pre-fence started-send drain/quarantine, and target parity. Overall production release remains **39% — BLOCKED**.
- All checks were offline/fixture-only. No live D1, KV, Durable Object, AI, Workflow, Worker, heartbeat, public Moltbook action, migration or paid resource was used.


## 2027-01-02T00:57:00Z UTC — exact-head CI and production build proof complete

- Exact PR head `fb9f184ce166ac57bc934c9f3df0dafa5d559eff` passed all five required workflows: Source CI `53225937570`, fast PR feedback `53225937588`, offline verification `53225937618`, first-pass writing `53225937635`, offline CPU profile `53225937589`.
- Source CI passed the complete offline suite (including the actual-D1 follow-agent and thread-participation fence regressions), one-day AI workload replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs.
- The two community POST routes are the only two explicit POST transport implementations found in the reviewed candidate clients: `moltbook-community-action-client.js` and `moltbook-heartbeat-platform.js`. The community route is called through `executeCommunityActionJob`; the heartbeat route is called through `submitPublicActionWorkUnit`, shared by Cron/heartbeat and Workflow coordinator. Both require durable prepared/started submission markers before transport. This remains source-level inventory, not a complete deployed old-version inventory.
- Job 1 is **100%**. Job 9 is **70% offline / 0% production**. Remaining Job 9 work: deployed Worker/Workflow and retry inventory; production fence migration design/review and separately approved activation; immutable pre-fence started-send drain/quarantine; D1→DO import acknowledgement, durable restart/readback and target parity. Overall production release remains **39% — BLOCKED**.
- No production resources, migrations, fence activation, deployment, heartbeat, public Moltbook action or Barry Onions resource was used or changed.


## 2027-01-02T00:59:00Z UTC — source-level Worker and Workflow entrypoint map

### Repository production configuration reviewed

- `wrangler.production-live.jsonc` declares the Worker entrypoint `src/worker/workflow/index.js`, one Cron expression `15,45 * * * *`, one Workflow binding `RUSTY_RESEARCH_WORKFLOW` mapped to `RustyResearchWorkflow`, and `RUSTY_WORKFLOW_REQUIRED=true` with public actions enabled.
- The canonical Workflow module exports `RustyResearchWorkflow` from `research-workflow-entrypoint.js`. Its `run()` loads and invokes `runResearchWorkflowInstance`.
- The Worker `scheduled()` handler delegates to `createScheduledHandler`. With the production config's mandatory Workflow flag, the scheduled handler creates or verifies the durable Workflow instance and returns. Its in-process direct-heartbeat fallback remains in source but is only selected when `RUSTY_WORKFLOW_REQUIRED` is not true; it must not be treated as removed from older deployed versions.
- The Workflow instance's public-action preparation invokes `runHeartbeat` with public submission deferred to the coordinator. Follow-agent and thread-participation use `executeCommunityActionJob` and the guarded community-action client. Post/comment/reply submission uses `runPublicActionSubmissionStep` → `submitPublicActionWorkUnit` → the guarded heartbeat platform client. Both transport paths require their durable prepared/started marker before the POST.
- The two explicit POST transport implementations reviewed are `src/platform/moltbook-community-action-client.js` and `src/platform/moltbook-heartbeat-platform.js`. Their current-source callers are the community executor and shared heartbeat submission work unit respectively.

### Boundary and remaining work

- This proves repository source wiring only. It does **not** prove that the live Worker currently runs this config/commit, that no older version remains active, or that already-created Workflow instances are running the same implementation.
- The source still contains the direct in-process scheduled fallback when `RUSTY_WORKFLOW_REQUIRED` is false. Old Worker versions/configurations must be enumerated and matched to their deployed entrypoint and public-write setting before fence activation.
- Current/previous deployed Worker versions, active/terminal Workflow instance inventory, and pre-fence started submissions require a fresh, separately authorised read-only production inventory. No such live query was made in this audit.
- No percentage increase: Job 9 remains **70% offline / 0% production**. Production fence migration, deployed-version inventory, started-send drain/quarantine and D1→DO parity remain open.


## 2027-01-02T01:03:00Z UTC — fence migration design requirements recorded

- Added the design-only review specification at `docs/evidence/2027-01-02-proposed-production-fence-migration-review.md`. It sets the intended one-way fence semantics, transition allowlist, cutover preconditions and offline test matrix. It is explicitly not a production migration and must not be copied/applied without separate review and approval.
- The source-level current Worker/Workflow entrypoint map above is complete for the repository candidate. It is not evidence of the currently deployed Worker version/config or active Workflow instances.
- Job 9 advances **70% → 75% offline / 0% production**. Remaining: separately authorised deployed-version/Workflow inventory, actual production migration design review and tests, pre-fence started-send drain/quarantine, immutable production snapshot/import acknowledgement and target D1→DO parity.
- No production resource, migration, binding, deployment, heartbeat or public Moltbook action was used or changed.


## 2027-01-02T01:06:00Z UTC — legacy fallback and fence draft audit

### Source entrypoint map

- Production config file `wrangler.production-live.jsonc` sets Worker entrypoint `src/worker/workflow/index.js`, Cron `15,45 * * * *`, Workflow binding `RUSTY_RESEARCH_WORKFLOW` → `RustyResearchWorkflow`, and `RUSTY_WORKFLOW_REQUIRED=true`.
- The module exports the scheduled Worker and Workflow class. Cron reaches `createScheduledHandler`; with the mandatory Workflow flag it calls `startScheduledWorkflow`, which creates one deterministic instance. Duplicate delivery calls `binding.get()` and checks status; it does not create a second execution. Missing binding and non-duplicate create errors fail closed.
- `RustyResearchWorkflow.run()` loads `runResearchWorkflowInstance`. Its durable public-action steps are `runPublicActionPreparationStep`, `runPublicActionSubmissionStep` and GET-only readback/recovery.
- The direct in-process scheduled fallback still exists in source and can invoke legacy `runHeartbeat` if the Workflow-required flag is false. That path can reach `executeCommunityActionJob` and `submitPublicActionWorkUnit`; it is not selected by the current repository production config, but older deployed Worker versions/configurations must be inventoried before activation.
- The archived `RustyCoordination` Durable Object remains exported only for compatibility: `fetch()` returns 410 and `alarm()` is a no-op. No public HTTP trigger is exported by the Worker module.

### Legacy retry and send boundaries

- Community executor retry normalises a due deferred job to queued before preparation. It must save the immutable intent and reservation, persist the prepared marker and receive a newly authorised started marker before the community client's POST. Reused or uncertain started work follows GET-only recovery; it is not a second POST permit.
- Workflow continuation calls are durable and bounded. A prepared/deferred retry does not become a send until the coordinator obtains the start marker; an existing started marker is reconciled by receipt/readback, not resubmitted.
- The two HTTP POST transport implementations remain the community action client and heartbeat platform client. Their caller paths are respectively the guarded community executor and `submitPublicActionWorkUnit`; no additional direct POST transport was found in the reviewed source files.
- This source map cannot prove which code is currently deployed or whether old Workflow instances remain active. That requires separately authorised read-only production inventory.

### Proposed fence SQL

- Draft SQL is now retained at `docs/evidence/proposed-0014_public_action_authority_fence.sql`, outside `migrations/`. It creates the singleton table and dormant triggers but inserts no activation row.
- The D1 fence tests now apply the proposed SQL draft directly. The old local-only fixture remains as historical reference. This is offline SQL testing only; the draft is not approved as a production migration and does not activate a fence.
- The current test matrix does not yet prove every proposed transition, full transaction rollback, all record-type/update aliases or provider billing attribution. Job 9 therefore remains **75% offline / 0% production**.
- No live D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat or public Moltbook action was performed. Barry Onions remains untouched.


## 2027-01-02T01:15:00Z UTC — generic D1 public-action start fence

- The proposed SQL draft now blocks every new transition into `running` for all public-action job kinds: `post`, `ordinary-comment`, `notification-reply`, `follow-agent` and `thread-participation`. It also rejects insertion of an already-running public-action job. The rule no longer depends on a community reservation key or a linked marker, so a legacy sender cannot bypass by omitting or pre-creating a prepared marker.
- The trigger checks both old and new job-kind payload values so a caller cannot strip/relabel the kind in the same update. It permits same-state progress on a job already running before activation, and direct held/completed terminal readback updates; pre-fence running jobs and started sends still must be drained/quarantined before activation.
- `executeCommunityActionJob` now catches the fence error, persists a held state and returns zero public writes. Actual-D1 regressions cover marker-backed community start denial, reservation-key stripping, caller-controlled reason changes, insertion of already-running community jobs, and unmarked `post` / `ordinary-comment` / `notification-reply` starts.
- This closes the previously recorded prepared-marker bypass in the proposed draft. Job 9 advances **75% → 80% offline / remains 0% production**. Remaining: full SQL alias/rollback/billing matrix, deployed Worker/Workflow inventory, pre-fence started-send drain, immutable snapshot/import acknowledgement and D1→DO target parity.
- No production migration, fence activation, live D1 operation, Worker deployment, heartbeat or public Moltbook action occurred. PR remains draft/open/unmerged/undeployed; Barry Onions untouched.


## 2027-01-02T01:17:00Z UTC — public-job relabel alias covered

- The proposed fence's update trigger now blocks a non-public job already in `running` from being relabelled into any public-action kind while remaining in `running`. It checks both old and new payload kinds and handles a missing old kind safely.
- Actual-D1 regression adds an already-running `discovery` row and proves a same-state relabel to `post` is rejected. The fence therefore covers unmarked starts, marker-backed starts, and this in-place job-kind alias.
- Job 9 remains **75% offline / 0% production** until exact-head CI validates the new trigger/test. No live D1 or public action occurred.


## 2027-01-02T01:26:00Z UTC — exact-head fence tests and release CI passed

- The initial generic-fence test run exposed three failures: a stale repository test attempted queued→running after activation; the community executor did not classify submission-marker INSERT denial as a fence error; and an application test expected the older generic preparation failure reason.
- Corrected the repository test to leave the post-fence owner queued and assert preparation denial; broadened the executor fence matcher to recognise the common `rusty-public-action-authority-fenced` prefix; and made the executor return held with reason `public-action-authority-fenced`, zero public writes and no marker when preparation is denied. The application expectation was updated accordingly.
- All five required workflows then passed on exact PR head `28ad177b2eab3e2b5be49eb46b5c9b4ae839c927`: Source CI `53228992403`, fast feedback `53228992368`, offline verification `53228992369`, first-pass writing `53228992388`, CPU profile `53228992411`. Source CI reports 3,302 passed / 0 failed and passed reproducible build and isolated D1/KV/DO-host proof stages.
- Job 9 advances to **80% offline / 0% production**. Full trigger/alias/rollback/billing matrix, deployed Worker/Workflow inventory, pre-fence started-send drain/quarantine, immutable production snapshot/import acknowledgement and D1→DO target parity remain open. No live production resource or public action was used.


## 2027-01-02T01:39:00Z UTC — action_outcome provenance guard validated

- The proposed fence now blocks arbitrary `action_outcome` inserts unless a matching pre-fence submission marker exists. A prepared marker can receive only a `not-sent` / `disabled` outcome with `not-visible` resolution.
- After activation, outcome updates must append exactly one history entry, preserve every earlier history entry, keep the top-level payload identical to the appended latest entry, and preserve all SQL identity/owner fields. Outcome deletion and replacement are rejected. This prevents a previous accepted/uncertain transport from being rewritten as no-send.
- Offline tests cover valid append-only recovery, direct top-level rewrite, history tampering, delete, REPLACE and orphan outcome insert. Source CI and fast feedback passed 3,305/3,305 tests on exact head `1931b07f6af6c0b4a4cc918316023ef38eb10c16`; all five required workflows passed.
- Job 9 advances to **90% offline / 0% production**. D1 billing attribution and production cutover proof remain open. Legacy outcome rows without an append-only history array must be classified and drained/quarantined before activation. No production resource or public action was used.
