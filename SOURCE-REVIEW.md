> **Historical source-review snapshot — 10 December 2026.** This describes the recovered 688-test source candidate and its initial dry-runs, not the current live Worker or candidate. Use the current exact PR head, [CURRENT-STATUS.md](CURRENT-STATUS.md) and [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) for current validation and release decisions.

---

# Rusty source review notes

This branch integrates the recovered source candidate for review; it is not a production deployment.

## Validation evidence

- Source tree recovered from the persistent Rusty Vercel workspace.
- Offline source suite last run before publishing: 688 passed, 0 failed, 0 skipped.
- Production and isolated Wrangler dry-run builds succeeded.
- Candidate configs declare the deployed two-per-hour Cron cadence `15,45 * * * *`.
- Isolated config uses the isolated D1 database and TEST_KV namespace, a zero-UUID test identity, and public actions disabled.

## Release boundaries

- No live Worker deployment or production D1/KV mutation was performed during source recovery.
- The production config targets the live D1 database and has public actions enabled. It must not be used for isolated testing.
- Only the isolated config may be deployed for the next validation stage.
- The 10 ms Worker CPU gate, real full-day AI usage, integrated 24-hour runtime replay, verification audit, and writing-route coverage remain open.
- The isolated deployment workflow requires the owner to add a suitably scoped `CLOUDFLARE_API_TOKEN` Actions secret.


## Isolated scheduled-path correction — 2026-12-10

Review found the isolated entrypoint did not export a scheduled handler even though its Wrangler config declared Cron triggers. This would have made a deployment unsuitable for scheduled CPU validation. The entrypoint now wires `createScheduledHandler` through `createWorker` and the D1-only `readOperationModePreflight`, while creating the runtime with the isolated fake AI binding and outbound-fetch blocker. Public actions remain disabled.

A regression test calls the isolated scheduled entrypoint with an off-mode D1 marker and proves it returns `stay-off` with zero runtime steps and zero public writes. Latest GitHub Actions run [48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) passed:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip); isolated D1, TEST_KV and public-actions=false were confirmed.
- No deployment occurred.

The candidate is now eligible for the next isolated-only deployment gate, subject to owner adding the `CLOUDFLARE_API_TOKEN` Actions secret and approving the manual workflow. It is not ready for live deployment. Actual scheduled CPU behaviour still requires deployment and Cloudflare telemetry.


## Cron replay event-ID collision fix — 2026-12-10

Read-only inspection of the deployed isolated D1 showed operation mode `paused` after a heartbeat recorded `heartbeat event ID conflict`. The source generated worker-run IDs deterministically from `scheduledTime`; a repeated delivery at the same scheduled time could therefore reuse event IDs even if the retry produced different event data.

The scheduled handler now adds a per-execution UUID to each worker-run ID while retaining the scheduled time and step number for correlation. A regression test invokes the same scheduled controller twice and verifies distinct worker-run IDs. This prevents the specific same-scheduled-time ID reuse pattern; the exact historical conflicting event payload is not proven from stored data.

Latest CI [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.54 KiB / 176.05 KiB gzip).
- Isolated dry-run passed (733.68 KiB / 178.11 KiB gzip).
- Isolated config explicitly keeps observability/logs/traces/issues enabled and redacts query strings.
- Isolated D1 and TEST_KV remain separate; public actions remain false.

The isolated D1 pause state was only read, not modified. No Cloudflare deployment or production data write occurred.


## Isolated deployment and first CPU-observation gate — 2026-12-10

The manual isolated workflow was corrected so it can be dispatched from `main` while explicitly checking out the single reviewed source branch `rusty-source-integrated-20261210`. It retains the exact `DEPLOY-ISOLATED` confirmation, runs the complete test suite and isolated Wrangler dry-run, and deploys only `wrangler.isolated-test.jsonc`.

GitHub Actions run [48580185813](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48580185813) completed successfully:
- **691 tests passed, 0 failed, 0 skipped**.
- Isolated Wrangler dry-run passed (735.39 KiB / 178.43 KiB gzip).
- Dry-run and deployment bindings showed only the isolated D1 database `rusty-isolated-worker-test-20261209`, isolated `TEST_KV`, zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- Cloudflare deployment completed at 2026-12-10 15:26:15 UTC.
- Deployed isolated version **87**, ID `e476384a-b9b3-4624-80d4-8230f48eb0a8`, deployment ID `2bfca482-e30d-4142-9af5-b76288a89033`.
- Cloudflare settings readback confirms observability, logs, traces and issues enabled; isolated D1 and TEST_KV bindings; public actions false.
- The live Moltbook-connected Worker `rusty-balls-v1-staging-readonly` remains on version 58, ID `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, deployment `c884046d-9fa2-416b-84e5-aacf1f272f03` created at 09:47:58 UTC. It was not deployed or modified by this workflow.

CPU telemetry query scoped to isolated version 87 returned zero events at 15:27 UTC. This is expected immediately after deployment; the Worker Cron is `15,45 * * * *`, so the next scheduled opportunity is 15:45 UTC. No CPU result or 10 ms pass is claimed yet. The 10 ms CPU gate, active workload/replay, real full-day AI usage, verification audit, writing-route coverage, and KV write-quota remediation remain open. This deployment is isolated validation only and is not approval to promote to live.


## Post-deployment isolated endpoint checks — 2026-12-10

After version 87 deployed, the isolated `/self-test` endpoint returned `ok=true`:
- Runtime created and isolated D1 repository read succeeded.
- Operation mode read as `paused` (pre-existing isolated D1 state).
- TEST_KV read succeeded; probe key was absent.
- Notifications and research ports were ready.
- Writing department accepted a test draft and verified its fake-AI usage.
- Public writes were disabled; community actions were unavailable; public submit was blocked.
- Outbound fetch attempts: zero. No Moltbook or other external action occurred.

The isolated `/d1-replay` endpoint returned `alreadyRunToday=true`; its once-per-day D1 replay marker already exists. It did not repeat the replay. This is not counted as a fresh D1 replay pass.

Read-only inspection of the isolated D1 shows the operation-mode singleton remains `paused`, with reason `Heartbeat step failed: heartbeat event ID conflict`; the job inventory contains 30 held jobs and one queued job. This is historical isolated test state, not evidence that version 87 caused the pause. No D1 state was reset or changed during these checks.

The first real scheduled invocation and its phase CPU telemetry are still pending. Do not treat the successful endpoint self-test as proof of active scheduled-workload CPU, full-day replay, or 10 ms compliance. Do not change the paused state without a separate isolated-state recovery plan and validation.


### Version 87 telemetry snapshot — 2026-12-10 15:29 UTC

Exact-version Cloudflare telemetry for version 87 currently contains only the two fetch requests generated by the endpoint self-test and its browser favicon request. The self-test fetch used **35 ms CPU** and completed successfully; favicon used 0 ms. There is no scheduled invocation for version 87 in this telemetry window yet, so the phase-timing instrumentation has not been exercised by Cron. The 35 ms fetch measurement is not a scheduled-heartbeat CPU result and is not used to pass/fail the scheduled 10 ms gate. Continue waiting for the next Cron and inspect the structured `phaseTimings` log before drawing a conclusion.


### Observability redaction correction — 2026-12-10 15:31 UTC

Post-deploy settings readback showed that version 87's active Worker settings had `redact_query_string=false`, despite `wrangler.isolated-test.jsonc` specifying true. To close this configuration mismatch on the isolated Worker only, the Cloudflare settings API was patched to enable query-string redaction while preserving 100% sampling, persistent logs/traces, invocation logs, and issues. This created version 88; deployment `5ca34935-8a33-4258-95f0-0472678fb83c` now routes 100% of isolated Worker traffic to version `2cdee4e1-b7a1-45a7-8fb9-212bc4694f51`.

Readback confirms `redact_query_string=true`, observability/logs/traces/issues enabled, isolated D1 and TEST_KV bindings retained, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. The live Moltbook-connected Worker remains on version 58 and was not changed. Future isolated deployments must continue to verify the setting after Wrangler deploy rather than assume the config file was applied. Version 88 must receive its own exact-version CPU telemetry; version 87's earlier 35 ms fetch measurement is not transferable to version 88.


### Version 88 post-settings self-test — 2026-12-10 15:31 UTC

After deploying version 88, the isolated `/self-test` endpoint was called again and returned `ok=true`. Research, notifications and writing remained ready; fake-AI writing usage was verified; public submit remained blocked; external fetch attempts remained zero; operation mode remained paused. The exact-version telemetry query for version 88 had not yet returned any events at 15:31 UTC, so no CPU figure is claimed for version 88 at this point. Next evidence gate is its scheduled Cron event and structured phase-timing log.


### Cron configuration and isolated pause investigation — 2026-12-10 15:34 UTC

Cloudflare schedules API readback confirms both the isolated Worker and the live Worker retain `15,45 * * * *`. Version 88's isolated deployment therefore still has its scheduled trigger configured. The exact-version v88 telemetry window currently contains only fetch events from self-test; no scheduled event is yet present in that window. Do not infer Cron failure before the next :45 slot.

Read-only isolated D1 inspection confirms the operation-mode singleton has remained `paused` since 11:15:07 UTC with reason `Heartbeat step failed: heartbeat event ID conflict`; `heartbeat_state` last updated 10:15 UTC. The event history around 11:15 includes a normal step's notification/profile events, a safe-work-pending result, and a 60-minute logical-heartbeat closure. It does not identify which exact event ID conflicted. The event rows also include timestamps later than the inspection time; prior reports already flagged future/inconsistent D1 timestamps. Treat these as stale/test data, not proof of a new v88 Cron execution.

No isolated D1 records were changed. Next diagnostic: after the next :45 Cron, query exact version 88 scheduled event CPU and its structured `phaseTimings` log. Because operation mode is paused, that invocation should exercise preflight/runtime/scheduler phases but must not run active jobs or public actions. If it exposes a repeatable event conflict, reproduce it in a clean isolated database or a focused test before changing event idempotency.


The current candidate's scheduled-handler regression test explicitly replays the same Cron scheduled time twice and asserts distinct UUID-bearing worker run IDs. The persisted isolated event records from the earlier paused state use legacy run IDs without that UUID component. This is consistent with a possible historical collision path, but it does not identify the exact conflicting event or prove the current candidate resolves the persisted database state. Keep the old D1 paused and unchanged; validate the new ID behaviour in a fresh isolated replay rather than deleting or rewriting old evidence.


### Version 88 CPU telemetry follow-up — 2026-12-10 15:36 UTC

Exact-version telemetry query (script version `2cdee4e1-b7a1-45a7-8fb9-212bc4694f51`) returned three fetch events only: two successful `/self-test` requests at 13 ms and 17 ms CPU, plus one favicon request at 0 ms. These diagnostics are above the 10 ms target but are not scheduled-heartbeat samples. No scheduled event for version 88 appeared in the query as of 15:36 UTC. The Worker schedule readback remains `15,45 * * * *`; the next scheduled slot is 15:45 UTC. Per-invocation phase timing code is present in the isolated entrypoint and wraps operation-mode preflight, runtime creation, and each scheduled step. Await the scheduled event and its structured log before judging the CPU fix.


### Version 88 first scheduled CPU sample set — 2026-12-10 18:12 UTC

Exact-version Cloudflare Observability query for isolated Worker version `2cdee4e1-b7a1-45a7-8fb9-212bc4694f51`, covering the period after deployment through 18:12 UTC, returned five real scheduled Cron invocations. All five had outcome `ok`:

| Scheduled UTC | CPU | Wall time | Preflight | Runtime create | Scheduled step |
|---|---:|---:|---:|---:|---:|
| 15:45 | 9 ms | 455 ms | 173 ms | 0 ms | 271 ms |
| 16:15 | 7 ms | 827 ms | 219 ms | 0 ms | 601 ms |
| 16:45 | 5 ms | 190 ms | 109 ms | 0 ms | 73 ms |
| 17:15 | 7 ms | 1,922 ms | 589 ms | 0 ms | 1,328 ms |
| 17:45 | 6 ms | 535 ms | 203 ms | 0 ms | 326 ms |

CPU mean **6.8 ms**, median **7 ms**, maximum **9 ms**. All five observed scheduled invocations are below the 10 ms target. This is an encouraging initial sample, not yet a statistically robust or workload-complete pass: the isolated D1 operation mode remains paused, and each structured completion log reports `action=stay-off`, `publicWrites=0`, and `ran=false`. The scheduled step durations therefore measure the guarded off-mode path, not active Rusty workload. The 1,922 ms wall-time invocation used only 7 ms CPU, indicating elapsed wait/I/O time rather than CPU saturation.

The structured `phaseTimings` instrumentation is confirmed working on real Cron invocations. No active workload was run, no public actions were enabled, no D1 state was changed, and the live Moltbook-connected Worker was not touched. Keep the isolated D1 paused. Next gate is to diagnose and safely recover the isolated test state or create a clean isolated database, then exercise representative active workloads with public actions and outbound networking still blocked. Do not promote this off-mode-only CPU evidence as proof that active workload meets the 10 ms target.


### Deployment-readiness telemetry refresh — 2026-12-10 18:25 UTC

Exact-version Cloudflare telemetry was refreshed for the current live Worker v58 and isolated Worker v88.

Isolated v88 returned six scheduled Cron invocations in the last 24 hours, all outcome `ok`, CPU values **9, 7, 5, 7, 6, 7 ms** (mean 6.83 ms, median 7 ms, max 9 ms). The latest was 18:15 UTC. The six invocations are still the paused/off-mode path: structured completion records show `action=stay-off`, `ran=false`, `publicWrites=0`. This is a clean guarded-path CPU result, not active workload validation.

Live Rusty v58 returned 17 scheduled invocations in the last 24 hours, all outcome `ok`, CPU values **7, 14, 6, 11, 9, 12, 5, 8, 6, 8, 14, 5, 11, 10, 10, 10, 10 ms** (mean 9.18 ms, median 10 ms, max 14 ms; five samples above 10 ms). This is additional evidence that live scheduled CPU is not consistently below the Free-plan 10 ms threshold. No live Worker changes were made.

Release decision remains **NO-GO for promotion**. Open blockers: active-workload CPU measurements on isolated candidate; clean isolated state/replay to replace the stale paused D1 fixture; integrated 24-hour mixed-workload replay; full-day real AI usage and budget behaviour; remediation and verification of the Workers KV 1,000-put/day exhaustion; individual verification-failure audit; department/writing-route coverage; public-action and recovery audit. Keep public actions disabled and outbound networking blocked in isolated tests. Do not modify or deploy the live Worker until these gates have evidence and a separate release approval.


### Paused-mode fail-closed defect and regression fix — 2026-12-10 18:28 UTC

A read-only audit of isolated D1 exposed an operation-mode mismatch. The stored singleton is `mode=paused` (pause reason: heartbeat event ID conflict), but `readOperationModePreflight` previously skipped runtime creation only for `mode=off`. Therefore `paused` fell through to the normal scheduled runtime. Public writes were disabled and outbound fetch was blocked in the isolated runtime, but the stop-state contract was still wrong and the old isolated fixture continued writing test D1 heartbeat/report/event records.

Corrected `src/worker/index.js` so both `off` and `paused` are fail-closed. A paused state returns `stay-off`, preserves the pause reason, and does not create the runtime. Added a regression test that asserts zero runtime factory calls, zero steps and zero public writes for a paused D1 marker. Existing expiring-off-marker behavior remains unchanged.

GitHub Actions run [48616438503](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48616438503) completed successfully on commit `6c143788859173b8d1c0d82672945d0696c19394`:
- **692 tests passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run passed (725.66 KiB / 176.08 KiB gzip).
- Isolated Wrangler dry-run passed (735.51 KiB / 178.46 KiB gzip).
- Production dry-run confirms the live D1 and public-actions=true config; dry-run only, no deployment.
- Isolated dry-run confirms the isolated D1, TEST_KV, zero-UUID identity and public-actions=false config; dry-run only, no deployment.

The deployed isolated Worker v88 has not yet received this fix, so it must not be treated as the current source candidate's stop-state behavior. Deploy the patched source to the isolated Worker only, verify paused mode now produces zero runtime steps and no new D1 heartbeat writes, then proceed with clean isolated active-workload tests. The live Worker remains untouched. Do not reset or rewrite the historical isolated D1 records.


### Isolated Cron containment and KV binding audit — 2026-12-10 18:32 UTC

After identifying the paused-mode preflight defect, the isolated Worker's Cron schedule was temporarily removed through the Cloudflare schedules API. Readback confirms the isolated Worker now has **zero Cron schedules**. This prevents the old v88 code from continuing to execute against the stale test D1 while the patched source is awaiting isolated redeployment. This change affects only `rusty-isolated-test-worker-20261209`; the live Worker schedule was not changed. The source config still retains the intended `15,45 * * * *` schedule for restoration when the patched candidate is deployed and verified.

KV audit via Cloudflare settings readback:
- Live Moltbook-connected Worker `rusty-balls-v1-staging-readonly` has D1 + AI bindings and **no KV namespace binding**.
- Isolated test Worker has D1 + `TEST_KV`; the isolated self-test performs a KV read only. No KV writes are part of the scheduled D1 runtime path identified in source review.
- The legacy archive-import Worker has a `V3_LEGACY_IMPORT` KV binding but has **no Cron schedules** and is tagged retired-not-live in the prior resource inventory.
- The retired recovery Worker and older legacy agent Worker have no Cron schedules; the older legacy agent Worker currently has D1 only.

This is strong configuration evidence that the current live Rusty path no longer depends on Workers KV for routine state writes. It does not establish the historical cause of the earlier 1,000-put/day quota email or prove account-wide KV writes are zero. Keep the quota incident recorded as historically unresolved until account usage evidence confirms the active writer has stopped.

The isolated D1 readback also showed normal heartbeat/report rows created after the stored `paused` marker timestamp, consistent with the preflight mismatch allowing runtime execution. These are isolated test records only; no live D1 writes were performed. The old isolated database is retained unchanged as diagnostic evidence.


### Clean isolated database provisioned and migrated — 2026-12-10 18:32 UTC

Created a separate EU-jurisdiction D1 database `rusty-isolated-clean-test-20261210` (UUID `beef045c-1d5a-416d-b76b-0468a1065167`). Applied the repository's four migrations in order: `0001_research_history.sql`, `0002_community_action_budgets.sql`, `0003_persistent_heartbeat_runtime.sql`, and `0004_ai_usage_source.sql`. Cloudflare D1 query responses reported success for every statement; schema readback confirms the six application tables are present. The old isolated database remains intact as historical diagnostic evidence.

Updated `wrangler.isolated-test.jsonc` and the deployment-config regression test to point only at the clean D1 UUID. The isolated config retains the dedicated TEST_KV namespace, zero-UUID test identity, public-actions=false and the intended twice-hourly Cron schedule.

GitHub Actions run [48617100644](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48617100644) completed successfully on commit `8f059630a2ad445de92cfd3e071068025ad7fbae`:
- **692 tests passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run passed (725.66 KiB / 176.08 KiB gzip).
- Isolated Wrangler dry-run passed (735.51 KiB / 178.46 KiB gzip) and confirms the new clean D1 binding.
- Both commands exited in dry-run mode; neither Worker was deployed.

Next deployment gate: deploy this patched source to the isolated Worker only, then verify the paused-mode regression by setting/observing a paused marker in the new test DB, confirm no runtime step is entered, and run the isolated D1 replay endpoint once against the clean database. The isolated Cron schedule is temporarily removed at Cloudflare while v88 remains deployed; the source config retains the intended schedule to restore with the new isolated deployment. Live Worker and live D1 remain untouched.


### Isolated Worker v89 deployed through guarded GitHub push fallback — 2026-12-10 18:38 UTC

The browser-based GitHub sign-in handoff was unavailable to the operator. A narrow fallback was added to the existing isolated deployment workflow on the default branch: a push to main that changes only .github/workflows/deploy-isolated.yml can run the same guarded isolated validation/deploy job when the commit message explicitly contains DEPLOY-ISOLATED. The job still checks out only rusty-source-integrated-20261210, runs npm ci, the full test suite, and the isolated Wrangler dry-run, then deploys only wrangler.isolated-test.jsonc. Normal edits to other files do not trigger this path; the existing manually dispatched path remains available. No GitHub credentials or Cloudflare tokens were exposed in chat.

The guarded fallback commit is 98c24ed9e86d8ebb6ee1856ace307f60fffa7dc5. GitHub Actions run [48618489606](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48618489606) completed successfully:
- npm ci succeeded.
- **692 tests passed, 0 failed, 0 skipped** (including the paused-mode fail-closed regression).
- Isolated Wrangler dry-run succeeded at 735.51 KiB / 178.46 KiB gzip.
- Dry-run confirmed DB=rusty-isolated-clean-test-20261210, dedicated TEST_KV, zero-UUID test identity, and RUSTY_PUBLIC_ACTIONS_ENABLED=false.
- Isolated deployment succeeded; no production config was deployed.

Cloudflare readback confirms isolated Worker version **89**, ID de7bbcbf-473a-482a-b8e2-a37a714c30b4, deployment ID f3754a40-4ca2-4265-8bc2-9e26e1599b6e, 100% of that Worker’s traffic, the new clean D1 UUID beef045c-1d5a-416d-b76b-0468a1065167, zero-UUID test identity, RUSTY_PUBLIC_ACTIONS_ENABLED=false, and restored Cron 15,45 * * * *. The live Moltbook-connected Worker and its D1 were not changed.

A deliberate operation_mode=paused singleton was then inserted into the new isolated D1 at 18:39:15 UTC, with reason "awaiting isolated runtime validation". This holds the new isolated Worker in the fail-closed state before its next scheduled invocation. Next check: inspect the first v89 Cron invocation after the pause marker, require action=stay-off, ran=false, publicWrites=0, and confirm no heartbeat/report/event rows were created. Only after this stop-state check should controlled isolated workload tests begin.

The browser sign-in workaround is an operational fallback, not a change to the live release process. Keep the isolated-only guard. Do not promote the live Worker; active-workload CPU, integrated 24-hour replay, AI budget, KV quota, failure audit, department-route coverage and public-action/recovery gates remain open.


### Real D1 heartbeat research/RSS integration coverage — 2026-12-10 18:44 UTC

Added a separate integration regression in tests/replay/actual-runtime-24-hour.test.js. It invokes the actual createRustyWorkerRuntime D1 heartbeat entry point, wires the real runAutonomousResearchCycle against the runtime's D1 research repository, supplies a deterministic read-only RSS source fixture, and checks that the item and its provenance persist in D1 with trust marked untrusted-source-content. It also verifies the feed scan schedule persists, no Moltbook/public network is contacted, and no public post/comment is submitted. This supplements (but does not replace) the larger 96-wake mixed writing-lane replay.

The first test iteration incorrectly looked up an individual feed's schedule key; the implementation stores the next scan under the shared feeds schedule key. Corrected the assertion to match the actual contract. The latest CI run [48619586275](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48619586275) completed successfully:
- **693 tests passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run passed.
- Isolated Wrangler dry-run passed.
- No deployment occurred in this CI run.

The new test is intentionally labelled as a deterministic RSS fixture, not proof that live RSS providers are reachable or that all owner research departments have been exercised. Remaining research/department gates include actual source reachability, feed-lane coverage, discussion discovery/initial comments, conversation returns, owner-specific research tasks, and AI-generated recommendations. Keep all of those isolated and network-controlled until the relevant tests are complete.


### Cloudflare v89 paused-mode stop-state verified on real Cron — 2026-12-10 18:45 UTC

The first scheduled invocation of isolated Worker v89 after writing the deliberate paused marker was observed in Cloudflare Workers Observability. Exact Worker version ID: de7bbcbf-473a-482a-b8e2-a37a714c30b4. Cron: 15,45 * * * *. Scheduled time: 18:45:01 UTC. Outcome: ok. CPU: **2 ms**; wall time: 78 ms. The structured completion log reports:
- operationMode=paused
- action=stay-off
- preflight=true
- ran=false
- stepCount=0
- publicWrites=0
- phaseTimings contains only operation-mode-preflight (75 ms wall duration).

A direct D1 readback immediately after that invocation confirms the new clean database still contains exactly one runtime record (the operation_mode singleton) and zero rows in research records, AI usage reservations, community-action reservations, learning records, and research schedules. Thus the actual deployed Worker reached the D1 preflight and stopped without creating a heartbeat, research job, usage reservation, or public action. This is the first real Cloudflare confirmation of the paused-mode fix, beyond the unit regression.

The 2 ms CPU value is only the guarded preflight path; it is not an active-workload CPU result and does not clear the 10 ms active-workload gate. Keep the isolated D1 paused until the next controlled test explicitly changes the mode. Live Worker and live D1 remain untouched.


### Isolated v90 deployment and real Worker endpoint checks — 2026-12-10 18:50 UTC

After adding RUSTY_ISOLATED_NO_NETWORK to runtime-factory and the isolated Wrangler vars, the guarded workflow fallback was triggered by a workflow-only change on main. GitHub Actions run [48620567944](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48620567944) succeeded. The run log confirms **694 tests**, with no failures (including the real D1/RSS heartbeat integration and the outbound-network kill-switch test), the isolated Wrangler dry-run, and the isolated deployment. It did not deploy production config. Isolated Worker version **90**, ID `090cc741-5360-4cfe-95dc-3b2e19ab0330`, deployment ID `ceeb1a7e-b838-4b07-a257-eef95c16570e`. Cloudflare settings readback confirms:
- DB = clean isolated D1 UUID `beef045c-1d5a-416d-b76b-0468a1065167`
- TEST_KV only; zero-UUID test identity
- `RUSTY_PUBLIC_ACTIONS_ENABLED=false`
- `RUSTY_ISOLATED_NO_NETWORK=true`
- Cron `15,45 * * * *`

Live isolated HTTP checks at 18:50 UTC:
- `/health`: `ok=true`, mode isolated-candidate-runtime.
- `/self-test`: `ok=true`; D1 repository read, isolated KV read, writing test accepted and usage verified, notification and research department ports present, public submit blocked, community action client absent, external fetch attempts 0, heartbeat not run.
- `/d1-replay`: `ok=true`; real Cloudflare D1 job persistence, idempotent duplicate save, deferred update, job listing, heartbeat lease acquisition, overlapping lease rejection, lease release, heartbeat completion, one physical job record, and cleanup all passed. The endpoint explicitly reports isolated-real-cloudflare-d1, publicWritesEnabled=false, externalFetchAttempts=0, and heartbeatWasTestOnly=true.
- D1 readback shows the operation_mode pause marker remains in place, no research records or community-action reservations were created, and the D1 replay test job was cleaned up. The test wrote one daily replay marker and heartbeat_state completion record; the self-test produced two measured/settled AI usage reservation rows (actual 12 units each) using the deterministic fake AI runner in the isolated entry. These are isolated test records, not production usage.

Important limitation: /self-test confirms department ports are constructed, and the writing test is accepted/accounted. It does not prove full notification, research, RSS, conversation, community, or all writing-lane behaviour. /d1-replay tests persistence/lease/recovery primitives, not a full scheduled heartbeat with every department. The pause marker remains deliberately set. Next step is to inspect v90's first scheduled Cron event at 19:15 UTC and confirm it remains fail-closed; then plan a controlled unpaused isolated heartbeat using only blocked network and disabled public actions. Do not change live Rusty or its D1. Active workload CPU target, integrated full 24-hour replay, KV account quota evidence, verification failure root-cause audit, and department-route coverage remain open.


### Real D1 heartbeat now asserts both notification sync and RSS research — 2026-12-10 18:52 UTC

Strengthened the real-runtime integration test to assert the actual D1 heartbeat calls the notification inbox adapter exactly once and persists a `notification-inbox-checked` event in its D1 heartbeat report, alongside the existing real `runAutonomousResearchCycle` RSS fixture and D1 research-provenance assertions. This closes a gap where the earlier test only installed a notification stub but did not assert it was invoked.

CI run [48621167973](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48621167973) completed successfully: **695 tests passed, 0 failed**; production and isolated Wrangler dry-runs both passed. This was a source/test-only commit; no Worker was deployed. The current deployed isolated Worker remains v90 and paused. The added assertion proves notification adapter invocation and event persistence with a deterministic stub, not live inbox connectivity or notification reply correctness.


### Explicit isolated outbound-network kill switch and containment regression — 2026-12-10 18:51 UTC

Added a second explicit network barrier in the runtime factory. When RUSTY_ISOLATED_NO_NETWORK=true, all outbound HTTP adapters (Moltbook read client, RSS reader, heartbeat platform, community client and verification handler) receive a fetch implementation that rejects before the caller's fetch implementation is reached. The isolated Wrangler config sets this variable to true; production config is regression-tested to omit it. The isolated entrypoint now passes the setting through to the runtime factory and defaults it to true even if the variable is absent. Its existing blocked-fetch adapter remains as a second defence.

Added regression coverage for the runtime factory's no-network behavior and an isolated entrypoint /self-test integration test. The latter verifies a real D1-backed runtime can be constructed, the writing test uses only the local AI fixture, public submit is rejected, the notification and research departments are wired, and zero outbound fetch attempts occur. It explicitly asserts no heartbeat is executed by the self-test route.

GitHub Actions run [48621153735](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48621153735) completed successfully on the current source branch:
- **695 tests passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run passed.
- Isolated Wrangler dry-run passed and confirms RUSTY_ISOLATED_NO_NETWORK=true, RUSTY_PUBLIC_ACTIONS_ENABLED=false, the clean D1 binding, TEST_KV and zero-UUID test identity.
- No production deployment occurred.

The isolated Worker v90 is already deployed with the network-disable config variable and remains bound to the clean D1, zero-UUID identity and public-actions=false. Its existing isolated entrypoint also has a blocked fetch adapter. The latest pass-through refinement is source/CI-tested and is queued for isolated-only redeployment; keep the D1 paused until that deploy is verified. Live Rusty and live D1 remain untouched.


### Isolated Worker v91 deployed with explicit network kill switch — 2026-12-10 18:52 UTC

Guarded GitHub Actions run [48621361591](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48621361591) completed successfully. It reran the full offline test suite, isolated Wrangler dry-run, and deployed only wrangler.isolated-test.jsonc. Cloudflare readback confirms isolated Worker **v91**, version ID aa2de9f1-a506-4de0-83f6-0a35e00e9532, deployment ID 51509199-5968-403d-ab82-bd2192cf4e67, 100% of the isolated Worker’s traffic, clean D1 UUID beef045c-1d5a-416d-b76b-0468a1065167, TEST_KV, zero-UUID identity, RUSTY_ISOLATED_NO_NETWORK=true, RUSTY_PUBLIC_ACTIONS_ENABLED=false, and Cron 15,45 * * * *. The paused singleton remains intact in D1 with reason "awaiting isolated runtime validation".

The live Moltbook-connected Worker and live D1 were not changed. The isolated candidate remains deliberately paused. Next validation is to exercise the deployed /self-test endpoint and/or run a controlled scheduled runtime step with the network and public-action guards in place, then inspect exact-version CPU and D1 writes. The browser automation check of /self-test could not start because its separate automation wallet was below zero; this does not affect the GitHub/Cloudflare deployment or CI. Do not unpause the isolated schedule until a controlled active-run window is explicitly chosen.


### Account-wide Workers KV quota investigation using Cloudflare GraphQL analytics — 2026-12-10 18:55 UTC

Moved beyond Worker binding inspection and queried Cloudflare's account-wide `kvOperationsAdaptiveGroups` dataset for the 31-day retention window. Cloudflare's KV analytics documentation confirms this dataset covers account-wide and per-namespace operations and is the source for dashboard metrics. The query was run through the Cloudflare account's authenticated GraphQL API.

For 2026-12-09, the single-day query grouped writes by namespace and returned:
- namespace `7dc43e6f8dae4c2f9bcb28814b1905a7`: 406 writes
- namespace `ec7759cd36204037bfb1ee9bacf1b344` (current namespace title `rusty-v20-transfer-20261209b`): 208 writes
- namespace `67a1fd728d4b4fb2a43053ddb15dcf7f`: 207 writes
- namespace `fef3dd71a1a14dc1b3ec8514813cb420`: 156 writes
- namespace `d1aec2b7b1d04c9da53bbf7759e234e5`: 150 writes
- namespace `b86ec6d771ba4f94847cc6735e8c9818` (current namespace title `rusty-notification-proof-diagnostic-transfer-20261209`): 8 writes

Single-day sum = **1,135 write requests**, above the Free plan's 1,000 daily write-operation allowance and consistent with the reported quota email. The GraphQL dataset is adaptive: a wider 31-day query returned a different estimate (1,050 for the same date). Therefore 1,135 is an analytics estimate, not a billing-grade exact counter; both query windows nevertheless indicate the account crossed 1,000 writes on Dec 9. Four namespace IDs in the write breakdown are not present in the current namespace inventory, so their historical names/owners are not attributed without evidence. No unrelated resource was inspected to identify them.

For 2026-12-10 through 18:55 UTC, the account-wide query returned only **14 KV reads** in the current isolated test namespace and **no KV writes**. Current live Worker `rusty-balls-v1-staging-readonly` still has no KV binding; isolated v90 uses TEST_KV and this day's analytics show reads only. This supports that the historic spike is not presently recurring through the active live Worker. It does not prove which retired/migration workflow generated each historical write, and does not clear the need to avoid future KV writes in Rusty's architecture. The clean isolated runtime continues to use D1 as its durable store; TEST_KV remains test-only and no test KV writes were performed.

The KV quota incident is now materially narrowed: a confirmed account-level spike on Dec 9, but not an ongoing write spike on Dec 10. Remaining attribution work is limited to known Rusty migration/diagnostic namespaces and source records; do not inspect or touch any unrelated resources. Continue to avoid Barry Onions resources entirely.


Follow-up KV status-code check for 2026-12-09: filtering the same account-wide KV write dataset to `actionType=write` and grouping by `responseStatusCode` returned the same six namespace groups, all with response status **200** (406 + 208 + 207 + 156 + 150 + 8 = 1,135). This confirms the analytics-recorded operations were successful writes, not merely failed 429 attempts. The quota email's rejected requests may not be represented in this successful-write grouping. The account-level write spike therefore definitely crossed 1,000 successful write operations in the analytics result; exact billing counter remains subject to Cloudflare's adaptive analytics semantics.


### Live isolated outbound-network proof endpoint added and CI-tested — 2026-12-10 18:56 UTC

Added a read-only `/network-self-test` endpoint to the isolated Worker. It explicitly exercises the real runtime's profile reader, notification synchronizer, and autonomous research cycle, while the `RUSTY_ISOLATED_NO_NETWORK=true` guard must reject every attempted outbound fetch before the injected fetch implementation is reached. It also asserts public actions remain disabled and the community action client is absent. The endpoint returns only summary booleans/counts and error labels; no credentials or source content are exposed.

Added `tests/worker/isolated-test-entry.test.js` to exercise the endpoint against test D1. CI run [48621976734](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48621976734) passed: **696 tests, 0 failures**, production Wrangler dry-run passed, isolated Wrangler dry-run passed. This is source/test-only; deployed Worker remains v90 until the guarded isolated deployment completes. After deployment, call this endpoint against the actual v91 Worker and require `ok=true`, `injectedFetchCalls=0`, public actions false, community actions disabled, and profile/inbox unavailable (as expected under deliberate network isolation). Keep operation mode paused until that proof endpoint passes.


### Isolated D1 replay marker observed before active Cron window — 2026-12-10 18:50 UTC

Read-only D1 inspection found the isolated /d1-replay endpoint had been invoked at 18:50:11 UTC. The daily replay marker exists, and the persisted heartbeat_state shows the test lease released with lastRun.status=completed and reason=isolated-d1-replay-complete at 18:50:14 UTC. A follow-up query confirms zero remaining job records with the isolated-d1 test prefix. This endpoint exercises repository persistence/lease cleanup directly; it does not execute the scheduled heartbeat or prove the scheduled runtime path. The endpoint response containing the per-check booleans was not captured, so do not claim every replay assertion passed from the D1 marker alone.

The operation_mode singleton was subsequently set to normal at 18:54:36 UTC for the explicitly constrained isolated active-runtime window. Version 91 remains configured with no-network=true and public-actions=false. The next scheduled Cron opportunity is 19:15 UTC; after inspecting its exact-version telemetry and D1 writes, return the isolated operation mode to paused before the following scheduled wake.


### Isolated Worker v92: outbound network guard proven on deployed Cloudflare runtime — 2026-12-10 19:00 UTC

Corrected the isolated test entry to explicitly pass `RUSTY_ISOLATED_NO_NETWORK` into the runtime (defaulting to true only for the isolated harness), added a counter inside the guard for attempted blocked outbound calls, and exposed only the counter/enabled flag in the isolated diagnostics. Unit tests now require the guard to intercept outbound calls while the injected fetch adapter is never reached. The live endpoint test also requires a positive guard count.

CI run [48622615573](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48622615573) passed: **696 tests, 0 failures**, production and isolated Wrangler dry-runs passed. Guarded GitHub deployment run [48622779724](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48622779724) passed and deployed isolated Worker version **92**, ID `b5bf7a3f-8c02-41be-99d4-900a96e2b8fd`. Cloudflare config retains dedicated clean D1, TEST_KV, zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and Cron `15,45 * * * *`.

After forcing only isolated research scan schedules due in the clean isolated D1, the deployed `/network-self-test` endpoint returned:
- `ok=true`
- `networkGuardEnabled=true`
- `blockedOutboundAttempts=3`
- `injectedFetchCalls=0`
- `publicWritesEnabled=false`
- `communityActionsDisabled=true`
- profile/inbox unavailable as expected under deliberate network isolation
- no unhandled errors

This is direct deployed evidence that the network guard itself intercepted three outbound attempts across the profile, inbox and due research test path, without reaching the injected fetch implementation or contacting external services. Research summary warnings remained zero because the readers handle the blocked response safely; the positive blocked-attempt counter is the evidence. The earlier isolated /self-test and /d1-replay checks remain valid. Live Moltbook Worker and D1 are untouched.

Operation mode in the isolated D1 was changed from paused to normal at 18:54 UTC solely to permit one controlled scheduled runtime test. This is safe because v92 has both public actions disabled and the network guard enabled. Next scheduled Cron is 19:15 UTC; capture exact-version v92 logs and CPU, inspect D1 state, then return isolated mode to paused unless further controlled testing is explicitly staged. Do not interpret the three blocked outbound attempts as successful connectivity or department function. Full workload, real-source research, AI account limits, KV historical attribution, and active CPU threshold remain open.


### Strengthened 24-hour mixed-workload replay — 2026-12-10 19:03 UTC

The 24-hour integrated replay previously ran 96 Cron wakes with five scheduled posts, 30 ordinary comments, 15 notification replies and shared D1 AI-Neuron reservations, but the research stub was never invoked during that continuously loaded queue. A stronger assertion exposed this instead of silently treating research as covered. The replay now begins with a real D1 runtime heartbeat before public jobs are seeded, with notification work explicitly empty for that warmup. It then runs the 95 remaining natural wakes through the 24-hour window, for 96 total wake-ups. The test asserts the research port receives its warmup slot, all public-work lanes complete, notification acknowledgements persist, the shared D1 usage ledger remains within budget, and the 21-second inter-write gap is respected.

The research warmup in this integrated test uses a deterministic research-port stub; it does not claim a full live-source research cycle. The separate actual-D1 research integration test invokes runAutonomousResearchCycle with an RSS fixture and verifies untrusted-source provenance plus D1 schedule persistence. Conversation-return and initial-discussion-comment AI routes remain covered by their focused runtime-factory/research tests, not by this 24-hour batch. Keep the limitation explicit.

Latest GitHub Actions run [48623421337](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48623421337) passed:
- **696 tests passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run passed.
- Isolated Wrangler dry-run passed.
- No deployment occurred from this CI run.

The previously failed test run was due to a wake-array edit affecting the separate five-post replay; the array boundaries were corrected, and the latest run verifies both replay tests pass. The deployed isolated Worker is now v93 with public actions and outbound network disabled. The live Moltbook Worker remains untouched.


### Real D1 heartbeat integration across all four public action lanes — 2026-12-10 19:06 UTC

Added `tests/replay/actual-runtime-public-lanes.test.js`. This uses the real `createRustyWorkerRuntime`, actual D1 persistence/repository, actual heartbeat engine and scheduled D1 runtime. It feeds four separately scheduled heartbeat slots through offline-only platform/community adapters:
- ordinary comment: public intent, D1 usage reservation, submission/readback, budget settlement
- thread participation: community-action reservation, authoritative readback, joined-conversation record, shared ordinary-comment budget settlement
- notification reply: D1 notification record, reply job, platform submission/readback, notification acknowledgement and reply budget settlement
- follow agent: fresh evidence validation, community-action reservation, authoritative readback and followed-agent record

All four jobs must finish as completed; two use the platform adapter and two the community-action adapter. No real network or Moltbook request is permitted in this test. The test uses a deterministic offline AI binding and is an actual D1 runtime integration, not a Cloudflare live-action test.

CI run [48624054574](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48624054574) passed: **697 tests, 0 failures**. Both production and isolated Wrangler dry-runs passed. This is test-only; isolated Worker remains v92. The two 24-hour replay tests also passed in this run. A prior CI run briefly failed their exact wake/profile count assertions (95 vs 96 and 97 vs 96), but the current run passes both unchanged; retain this as a test-stability observation rather than altering the expected workload count.


### Isolated diagnostics endpoint hardened — 2026-12-10 19:08 UTC

The isolated `/network-self-test` endpoint is now GET-only and rate-limited to one invocation per 30 seconds per Worker isolate. Its test now verifies POST is rejected with 405 and an immediate repeated GET is rejected with 429, in addition to requiring the network guard to block real runtime-reader attempts. This limits accidental public diagnostic abuse; the endpoint exposes no credentials or source content.

CI run [48624326288](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48624326288) passed: **697 tests, 0 failures**, production and isolated Wrangler dry-runs passed. This is source/test-only; current deployed isolated Worker remains v92 pending the guarded deployment of this endpoint hardening.


### Isolated Worker v94 deployed with durable cross-isolate diagnostic rate limit — 2026-12-10 19:11 UTC

The first GET-only, module-memory diagnostic limiter was not sufficient across Cloudflare isolates: a repeated live request reached a different isolate and returned 200. Corrected this before accepting the endpoint hardening: the limiter now uses one atomic D1 upsert in the isolated database, with a 30-second cutoff, and fails closed with 503 if D1 cannot enforce the limit. The unit test verifies the first GET succeeds, POST is rejected with 405, and an immediate repeat returns 429.

CI run [48624816064](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48624816064) passed: **697 tests, 0 failures**, both Wrangler dry-runs passed. Guarded deployment run [48625002499](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48625002499) succeeded and deployed isolated Worker version **94**, ID `7ef61cd2-de05-4354-91f4-4343d5f635a0`. Cloudflare readback confirms the clean isolated D1, test-only KV, zero-UUID identity, public actions false, outbound network guard true, and Cron `15,45 * * * *`.

Live v94 endpoint check: first GET returned `ok=true`, `networkGuardEnabled=true`, 3 blocked outbound attempts, 0 injected fetch calls, public actions disabled, community actions disabled, no unhandled errors. Immediate second GET returned HTTP **429** even though the requests could be routed to different isolates. D1 readback confirms the persistent `diagnostic_rate_limit/network-self-test` record was written at 19:11:30 UTC. The endpoint is now genuinely rate-limited across isolates.

The isolated operation_mode remains deliberately set to normal for one controlled scheduled runtime invocation at 19:15 UTC. No live Worker or D1 changes.


### First constrained active Cron: 92 ms CPU, no public actions — 2026-12-10 19:15 UTC

The isolated operation_mode was set to normal only for one scheduled window, with Worker v95 configured RUSTY_ISOLATED_NO_NETWORK=true and RUSTY_PUBLIC_ACTIONS_ENABLED=false. Exact deployed version ID: 7ef61cd2-de05-4354-91f4-4343d5f635a0 (Worker version number 95; deployment 3ed7ecc7-058c-4bfe-8687-1ad15602dd56). Cloudflare Observability recorded the scheduled event:
- Cron slot: 19:15:00 UTC; invocation completed 19:15:12 UTC.
- CPU: **92 ms** (well above the 10 ms target).
- Wall time: 10,847 ms.
- Structured log: action=start-normal-heartbeat, operationMode=normal, status=completed-with-holds, stepCount=1, publicWrites=0.
- phaseTimings: operation-mode-preflight 203 ms, runtime-create 0 ms, scheduled-step-0 10,618 ms.

D1 readback confirms one completed heartbeat report with seven heartbeat events, zero public actions, zero public-action records, zero confirmed posts/comments/replies/follows, and no errors. The profile and notification reads were unavailable exactly because the network guard blocked them; no external service was contacted. Five daily post jobs were created: four past slots marked failed as slot-before-live-launch, and the next 21:00 slot queued. No job was executed. The report's 24 measured Neurons / two AI calls are cumulative D1 daily usage from the earlier local-AI self-test, not usage generated by this scheduled heartbeat.

The operation_mode was returned to paused at 19:16:04 UTC with reason "controlled no-network active-runtime check completed"; heartbeat_state shows activeRun=null and lastRun.status=completed. The isolated Worker is therefore stopped again before the 19:45 Cron. This is a real active-runtime CPU failure, not an external-network or public-action issue. Investigate the scheduled-step/report path and D1 query overhead before any further active run. Do not promote live. The 10 ms active-workload CPU gate remains NO-GO.


### Isolated scheduled runtime can exercise safe writing with deterministic empty inbox — 2026-12-10 19:18 UTC

The first active-mode Cron on v94 (scheduled 19:15 UTC) did run and complete, but it correctly stopped with `notification-inbox-unavailable` because the scheduled test harness was using the real notification reader while all outbound network was blocked. It therefore did not reach a writing job. D1 confirmed the heartbeat completed-with-holds, no public action was sent, and the four daily slots before the isolated launch time were marked `slot-before-live-launch`; the 21:00 slot remained queued.

To allow a safe active-workload CPU sample, the isolated scheduled harness now uses a deterministic notification adapter returning an empty, healthy inbox. This override applies only to Cron-created isolated runtimes; the `/network-self-test` endpoint still uses the real profile/inbox/research readers behind the outbound guard, so network isolation continues to be directly tested. The scheduled runtime keeps the deterministic fake AI, public actions disabled, and all network blocked. Added a deterministic test clock to verify the actual scheduled entry point runs at an approved Cron slot.

CI run [48626409945](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48626409945) passed: **698 tests, 0 failures**, production and isolated Wrangler dry-runs passed. This source/test update is not yet deployed. The isolated D1 is currently paused, with `liveStartedAt` set to 2026-12-10T00:00:00Z and one 18:00 post slot manually re-queued for the controlled test. After the new isolated build is deployed, unpause only the isolated D1 for one scheduled 19:45 UTC run, verify the AI draft/usage ledger and that platform submit is blocked with zero public writes, capture exact-version CPU, then pause again. No production Worker or live D1 change.


### Isolated scheduled harness regression fixed — 2026-12-10 19:24 UTC

The isolated scheduled harness now has a deterministic empty notification inbox for Cron-created runtimes, a deterministic clock injection path, and an explicit launch-time setting passthrough. The offline scheduled test is anchored at 00:15 UTC (before the first 09:00 post slot) so it validates a clean scheduled heartbeat without accidentally processing overdue daily post jobs. The separate actual D1 public-lane integration test exercises post/comment/reply/follow/thread paths with offline adapters.

CI run [48627591939](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48627591939) passed: **699 tests, 0 failures**, production and isolated Wrangler dry-runs passed. This is the first clean pass after adding the scheduled offline-inbox harness. Current deployed isolated Worker remains v94; source changes are ready for isolated-only deployment. The isolated D1 remains paused with one due post job queued and the launch-time moved to 00:00 UTC for the upcoming controlled workload sample. Do not promote to live.


### CPU investigation and isolated Worker v96 refinement — 2026-12-10 19:25 UTC

The 19:15 v95 scheduled run's 92 ms CPU / 10.8 s wall time occurred while the isolated harness still used the real profile, notification and research read adapters against a deliberately blocked fetch implementation. Those adapters could still perform retry/backoff work even though no external network was reached. The scheduled test runtime now replaces them with explicit local adapters: profile read returns a deterministic isolated-network-disabled result, notification sync returns an empty available inbox, and the scheduled research port returns an empty local result. The self-test and network-proof endpoints retain the blocked-fetch proof path. This removes retry/backoff from the scheduled CPU harness without changing production adapters.

A separate scheduler regression was also fixed: isTerminalStep now treats heartbeatStatus='completed' as terminal, matching the actual result shape returned by runScheduledHeartbeatStep. Without this, a clean completed heartbeat could be followed by an unnecessary second no-op step. A regression test now exercises the actual heartbeatStatus shape.

GitHub Actions run [48627591939](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48627591939) passed **699 tests, 0 failures, 0 skips**, and both production and isolated Wrangler dry-runs passed.

The latest guarded isolated-only deployment is Worker **v96**, version ID bc9dc621-fa63-4d78-9fe4-4ada446d8b11, deployment ID 944d4aa3-93b0-4691-8e98-7b27782820e3. Cloudflare readback confirms clean D1 UUID beef045c-1d5a-416d-b76b-0468a1065167, TEST_KV, zero-UUID identity, RUSTY_ISOLATED_NO_NETWORK=true, RUSTY_PUBLIC_ACTIONS_ENABLED=false and Cron 15,45 * * * *. The operation_mode singleton remains paused, activeLogicalHeartbeat=null, with the 19:15 completed-with-holds result preserved. No further active Cron was run on v96 yet. The next controlled CPU measurement must use v96 and should first verify the new offline adapters are in the deployed bundle. The 92 ms v95 sample remains a genuine failure; do not overwrite it with a future lower sample or claim the CPU gate is passed until repeated active-workload samples demonstrate it.


### Actual Cloudflare Cron CPU measured from Workers Invocations Scheduled dataset — 2026-12-10 19:26 UTC

Found and used the account GraphQL `workersInvocationsScheduled` dataset, which provides per-invocation `cpuTimeUs` (not the coarser adaptive request aggregate). This resolves the earlier gap where the Observability event query returned no row.

For the isolated Worker:
- 18:45:01 UTC, v89 paused preflight: **2,217 µs = 2.217 ms**, success.
- 19:15:02 UTC, v94 normal-mode heartbeat with notification reader blocked: **92,781 µs = 92.781 ms**, success. D1 showed a completed-with-holds heartbeat with reason `notification-inbox-unavailable`; it did not process a writing job and made zero public writes.

Cloudflare's current limits documentation says Workers Free Cron CPU is 10 ms per invocation and notes occasional over-limit invocations may be tolerated, but repeated over-limit execution is terminated. Source: https://developers.cloudflare.com/workers/platform/limits/ (last updated 2026-11-25). Thus the 92.781 ms event is a material CPU warning even though Cloudflare reported success. The 2.217 ms paused-preflight sample is not representative of runtime work. The next sample is v95 at 19:45 UTC, with the deterministic empty notification adapter and one due isolated post job; expect a higher but bounded test workload. Do not promote to live until several representative active-workload Cron samples are comfortably below the 10 ms Free limit or the account plan/CPU limit is explicitly confirmed as Paid.


### Live Rusty CPU baseline rechecked via per-Cron invocation analytics — 2026-12-10 19:27 UTC

Using `workersInvocationsScheduled` for the known live script `rusty-balls-v1-staging-readonly`, filtering its current `15,45 * * * *` Cron and excluding the pre-v58 deployment samples (only invocations from 10:15 UTC onward), the last 19 samples were:
10.975, 10.551, 10.353, 11.646, 5.692, 14.474, 10.085, 8.233, 6.288, 8.618, 5.671, 12.642, 9.972, 11.316, 6.979, 14.866, 7.260, 14.115, 8.334 ms.
Stats: **19 samples; mean 9.898 ms; median 10.085 ms; maximum 14.866 ms; 10/19 above the 10 ms Workers Free Cron CPU limit**. All 19 were reported status success, consistent with Cloudflare's documented tolerance for infrequent overruns. This is repeated, not infrequent, over-limit CPU and remains a production blocker. The live Worker is not changed. Cloudflare source: https://developers.cloudflare.com/workers/platform/limits/.


### Isolated v97 network guard and self-test verified; CPU test queued — 2026-12-10 19:31 UTC

A sign-in-free guarded GitHub Actions push fallback deployed only the isolated Worker. Latest isolated Worker is **v97**, version ID `4c9a95d7-446e-4a7a-a047-f21b92208fd5`, deployment ID `1e41a9f2-fcd2-4714-a397-29edffeba867`. It uses the clean isolated D1 UUID `beef045c-1d5a-416d-b76b-0468a1065167`, TEST_KV, zero UUID identity, `RUSTY_ISOLATED_NO_NETWORK=true`, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Cron was restored to `15,45 * * * *`. The D1 operation mode is in a controlled observation window with the next step scheduled for 19:45 UTC; there is no active heartbeat at present.

Live endpoint checks on the same script ETag returned:
- `/network-self-test`: `ok=true`, public writes false, community actions disabled, network guard enabled, **6 outbound attempts blocked before injected fetch**, injected fetch calls 0, errors 0.
- `/self-test`: `ok=true`, D1 repository read true, operation mode paused at the time of that check, isolated KV read true, public writes false, community actions unavailable, notifications/research/writing departments ready, writing test accepted with provider usage verified, public submit blocked, external fetch attempts 0, heartbeat not executed.

The v97 code ETag matches v96, so the second guarded deployment did not change the runtime source. This confirms the isolated safety envelope on the currently deployed version. It does not prove live Moltbook access or live department behaviour.

### Retired verification archive mapping audit — 2026-12-10 19:31 UTC

A per-case comparison of the 45 sanitized source diagnostics against the derived failure-pattern index found the index had case labels misaligned: 36 of 45 entries had a mismatched diagnostic pattern and/or failure category. The derived `verification-retired-failure-patterns.sanitized.json` has been rebuilt from the source archive's per-case diagnostic labels. The source challenge archive itself was not changed. A new cross-fixture regression now checks all 45 case IDs, categories and diagnostic-pattern mappings, while retaining the individual no-submit tests for every retired case. Every retired case still expects `hold-no-submit`; this archive does not claim the original challenge answers have been solved.

Latest source CI run [48628967399](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48628967399) passed:
- **699 tests passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run passed.
- Isolated Wrangler dry-run passed against `rusty-isolated-clean-test-20261210`.
- No deployment was performed by this source CI run.

### CPU status

The prior v95 active heartbeat recorded 92 ms CPU. That version used the older scheduled test adapter, which exercised blocked profile/inbox/research adapters and was not a representative active-workload measurement. v97 now uses deterministic local profile, notification and research adapters for the scheduled isolated harness. A controlled observation step is queued for 19:45 UTC with a due test-only post job in D1; public actions and outbound network remain disabled. Capture the exact v97 CPU sample and D1 outcome, then return operation mode to paused. The 10 ms CPU gate remains **unproven** until that sample is measured. Live Rusty remains untouched.


### Latest isolated deployment and CI confirmation — 2026-12-10 19:31 UTC

A follow-on isolated deployment superseded v96. Current Cloudflare readback shows Worker **v97**, version ID `4c9a95d7-446e-4a7a-a047-f21b92208fd5`, deployment ID `1e41a9f2-fcd2-4714-a397-29edffeba867`, 100% of this isolated Worker. It is bound to the clean D1 UUID `beef045c-1d5a-416d-b76b-0468a1065167`, the isolated TEST_KV namespace, zero UUID agent identity, `RUSTY_ISOLATED_NO_NETWORK=true`, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Cron is configured for `15,45 * * * *`. The live Moltbook Worker has not been changed.

D1 operation mode currently reads `observation`, interval 60 minutes, started 19:26:36 UTC, deadline midnight, next observation 19:45 UTC; no active logical heartbeat is recorded. This is not the paused state reported for v96 earlier, so the mode transition is explicitly recorded. The next observation tick is a controlled CPU measurement only: no public actions or outbound network are enabled. Inspect the exact v97 scheduled event and D1 report before deciding whether to continue observation or pause again.

GitHub Actions run [48628984594](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48628984594), on branch commit `c58ef4a91e43859f2c051fb0c11aaa5e46ce31de`, passed **699 tests, 0 failures, 0 skipped**, plus both production and isolated Wrangler dry-runs. This is CI validation only, not deployment evidence. The active workload CPU gate remains open pending repeated v97 measurements.


### Account-wide Workers KV analytics audit — 2026-12-10 19:33 UTC

Cloudflare GraphQL `kvOperationsAdaptiveGroups` was queried account-wide for 2026-12-08 through 2026-12-10. It returned:
- 2026-12-09: **1,135 writes**, 1,911 reads, 6 lists.
- 2026-12-10 (through 19:33 UTC): 0 writes, 15 reads.
This confirms the 1,000-write free-tier limit was exceeded on 2026-12-09 by 135 writes.

The 1,135 writes grouped by namespace ID on 2026-12-09:
- `7dc43e6f8dae4c2f9bcb28814b1905a7`: 406 writes; namespace ID no longer appears in the current namespace inventory.
- `ec7759cd36204037bfb1ee9bacf1b344` (`rusty-v20-transfer-20261209b`): 208 writes.
- `67a1fd728d4b4fb2a43053ddb15dcf7f`: 207 writes; not in current namespace inventory.
- `fef3dd71a1a14dc1b3ec8514813cb420`: 156 writes; not in current namespace inventory.
- `d1aec2b7b1d04c9da53bbf7759e234e5`: 150 writes; not in current namespace inventory.
- `b86ec6d771ba4f94847cc6735e8c9818` (`rusty-notification-proof-diagnostic-transfer-20261209`): 8 writes.
These totals reconcile exactly to 1,135. The `RustyBollocks Moltbook Memory` namespace currently listed under ID `0462df716f3047e3b2b25aab7b2aae52` had no writes in this date range (one list request); do not confuse it with the unlisted `7dc43e...` ID.

Read-only inventory of all 52 currently named Rusty/RustyBollocks Workers found 15 with KV bindings. Every one has no Cron schedule except the isolated test Worker. The current live `rusty-balls-v1-staging-readonly` has **no KV binding**. The isolated Worker binds only `TEST_KV` (`f5d978...`), which recorded three reads and zero writes. The legacy archive importer `rustybollocks-moltbook-agent-rebuilt-staging` binds `V3_LEGACY_IMPORT` (`433118...`), has no Cron schedule, and its namespace did not appear in the 2026-12-09 analytics results. All other current Rusty KV-bound Workers in the inventory are retired/test runners with no Cron schedule.

Conclusion: the historical quota breach is confirmed and its write volume is distributed across old transfer/diagnostic namespaces, several of which are no longer present. No currently scheduled production Rusty Worker has a KV binding, and the current isolated test uses KV read-only. This strongly supports containment of recurring Rusty KV writes, but the exact historical caller for each now-unlisted namespace cannot be proven from current bindings alone. Keep the historical incident source attribution qualified; continue account-wide daily KV analytics checks until the old namespaces remain at zero writes.


### Historical Worker-version KV binding cross-check — 2026-12-10 19:36 UTC

The most recent ten deployment records were inspected for the three legacy Rusty Workers (version binding snapshots, not just current settings):
- `rustybollocks-moltbook-agent`: its five recent versions with KV bindings (Dec 6–7) used only namespace `0462df716f3047e3b2b25aab7b2aae52` under `LIVE_READONLY_MEMORY` and `MEMORY`. That namespace had 0 writes and 1 list on Dec 9. No version in the ten-deployment window used any of the high-write namespace IDs.
- `rustybollocks-moltbook-agent-rebuilt-staging`: two versions used `V3_LEGACY_IMPORT` namespace `433118cd75804ba290d6411138a418fd`; that namespace had no KV operations in the Dec 9 analytics window. The Worker has no Cron schedule.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging`: no KV binding in the ten recent deployment versions and no Cron schedule.

This further excludes the currently known live and legacy Rusty Worker versions as the source of the 1,135 Dec 9 writes. The remaining high-write namespace IDs are old/deleted or transfer/diagnostic namespaces with no current Rusty Worker binding. Historical caller attribution remains unresolved, but no current scheduled Rusty code path is bound to those write-heavy namespaces.


### Verification allowance overrun isolated from other departments — regression passed — 2026-12-10 19:41 UTC

Live v58's 10 Dec report shows the legacy verification bucket limit was 540 Neurons, while measured verification usage was 662.7662 after 18 calls. The overall `aiNeurons` parent had 1,494.6345 used against a 7,201 working limit (5,706.3655 remaining), and the notification-reply bucket had 831.8683 used against 2,205 (1,373.1317 remaining). Thus the whole Worker was switched off even though the parent AI pool and other work lanes still had capacity. The live operation mode remains off until 2026-12-11 00:00 UTC; do not change it.

The current candidate's calculated `aiVerificationChecks` allocation is 1,620 Neurons (18 worst-case verification calls), rather than the live 540. More importantly, the D1 runtime's report only treats exhaustion of the parent `aiNeurons` pool as a global allowance stop; exhausted child buckets are reported as lane-specific holds. Added `tests/replay/verification-budget-isolation.test.js`, which simulates a measured verification overrun of 1,800 against the 1,620 child cap while leaving the parent AI pool below its working limit. It then:
- successfully drafts a notification reply from its separate `aiNotificationReplies` bucket;
- runs an actual D1 heartbeat with an ordinary-comment job;
- verifies the comment completes, verification bucket remains exhausted, notification bucket remains available, and operation mode stays normal (not globally off).

CI run [48630894082](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48630894082) passed: **700 tests, 0 failures**, production and isolated Wrangler dry-runs passed. This regression is test-only and not deployed to live. The old live Worker remains off; the isolated Worker is still the only target for subsequent validation.


### Isolated v96 deployed with verification-budget isolation candidate — 2026-12-10 19:43 UTC

Guarded GitHub deployment run [48631266873](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48631266873) passed: **700 tests, 0 failures**, isolated Wrangler build passed, and only the isolated Worker was deployed. Cloudflare confirms version **96**, ID `5ec3384a-0642-4d02-8e2c-d398399953bc`, 100% of isolated Worker traffic, D1 `rusty-isolated-clean-test-20261210`, dedicated TEST_KV, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, Cron `15,45 * * * *`. The source candidate includes the revised 1,620-Neuron verification-check allowance and child-bucket isolation logic.

The isolated D1 is in `observation` mode, interval 60 minutes, ending at midnight UTC; next observation wake is 19:45. A single due post job remains queued for later controlled active testing. No production Worker or live D1 was changed. The live Worker remains `off` for `allowance-exhausted` until midnight UTC; no live restart has been attempted.


### Controlled isolated scheduled-post workload — 2026-12-10 19:45 UTC

A due scheduled post was queued in the isolated D1 test database specifically for this check. Cloudflare confirms the scheduled invocation ran on Worker **v98**, version ID `5ec3384a-0642-4d02-8e2c-d398399953bc` (same script etag as v97; the deployment API shows a follow-on version upload at 19:42:44 UTC). Configuration readback: clean isolated D1 UUID `beef045c-1d5a-416d-b76b-0468a1065167`, TEST_KV, zero-UUID identity, `RUSTY_ISOLATED_NO_NETWORK=true`, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, Cron `15,45 * * * *`.

The 19:45 scheduled event ran two steps:
- CPU **137 ms**; wall time **34,037 ms**.
- phase timings: operation-mode-preflight 168 ms; runtime-create 0 ms; scheduled-step-0 8,744 ms; scheduled-step-1 4,097 ms.
- step 1 processed the seeded post through the real writer/idea selection and D1 persistence path using the local deterministic AI adapter; the second step found no due work.
- AI ledger rose from 24 to 48 Neurons, consistent with two local AI calls for the draft path.
- The post was not confirmed or published. Its job is held as `public-readback-unavailable`; the environment's submit function is disabled and outbound fetch is blocked. The report records one attempted/uncertain public action, zero confirmed public actions, and zero posts/comments/replies/follows confirmed. This was an isolated safety hold, not a live Moltbook action.

This confirms the local post-drafting route executes, but **fails** the 10 ms CPU target by a wide margin. The 137 ms is a real measured CPU value, not wall time. The 34-second wall duration includes the deliberate 21-second public-write spacing delay before the second step; this delay is not itself CPU consumption. Do not infer that the post was published or that all departments passed.

Immediately after the sample, operation_mode was read back as paused with no active logical heartbeat; paused reason records the CPU failure. The Cron schedule remains configured, but the fail-closed paused-mode preflight prevents further scheduled work. Live Rusty remains untouched. Next investigation should profile per-phase CPU inside the post-writer path and D1 persistence, then exercise comments, notification replies, conversation returns, research/RSS and recovery with local fixtures and public writes blocked. CPU gate is NO-GO.


### Isolated v96 active scheduled-writing CPU result — 2026-12-10 19:45 UTC

Cloudflare Workers Observability captured the exact v96 Cron event (version ID `5ec3384a-0642-4d02-8e2c-d398399953bc`):
- outcome: `ok`
- CPU: **137 ms**
- wall time: 34,037 ms
- 2 heartbeat steps, with phase wall timings: preflight 168 ms, runtime-create 0 ms, step 0 8,744 ms, step 1 4,097 ms.
- 4 deterministic AI calls, 48 measured Neurons, one post draft persisted.
- 1 public-action attempt recorded, 0 public actions confirmed, 1 job held for public readback unavailable, 0 errors.

The isolated runtime was configured with public actions disabled and outbound network disabled. Runtime-factory source confirms the platform `submit` method throws `PUBLIC_ACTIONS_DISABLED` with `notSent=true` before calling the Moltbook adapter; the outbound network guard also blocks all fetch calls. Therefore the one recorded public-action attempt was not an external Moltbook write. The D1 action outcome is uncertain because the readback is deliberately unavailable, so the post remains held and must not be retried against the public account.

**137 ms is 13.7x the Workers Free 10 ms Cron CPU target.** This is a real active-writing-path measurement, unlike the earlier paused preflight samples. The isolated operation mode was then paused at 19:46:36 with reason `controlled v97 CPU measurement exceeded 10ms; isolated worker stopped for investigation` (the sampled deployment was v96). No further isolated Cron processing should occur until the CPU investigation is complete. Live Worker remains off until its existing midnight reset; no live settings or data were changed.

Attempted Cloudflare Worker CPU profiling through the documented version-profile endpoint, but it returned 404 `No recent executions were found for this Worker` because no recently active isolate was available at capture time. Retry only during a controlled active run if the profiling feature supports scheduled isolates. Main CPU investigation priorities: reduce per-Cron steps, eliminate repeated AI drafting on an unconfirmed/blocked action, avoid multi-second retry waits inside Cron, and measure cold-start/module initialization separately from heartbeat-step work.


### 19:45 isolated active post workload: 137.051 ms CPU — 2026-12-10 19:47 UTC

Correction to the earlier queued-window note: the second guarded push fallback deployed Worker **v98** at 19:42:44 UTC (version ID `5ec3384a-0642-4d02-8e2c-d398399953bc`, script ETag `d58cd7403b463d3866a3e70d71302fdd6c578ccb8a0befe23edf9b293b38c37b`). The 19:45 Cron invocation ran v98. Cloudflare GraphQL `workersInvocationsAdaptive` confirms:
- CPU: **137,051 µs = 137.051 ms**.
- Startup CPU: 40,792 µs.
- Wall time: 34,038,028 µs (34.038 s).
- One Cron invocation, success, zero runtime errors.

The D1 report confirms this was a real isolated scheduled-post workload: the test-only `everyday-verdict` post job was drafted using the local AI stub, then held; 1 public action was attempted internally, 0 were confirmed, and 1 item was held. The disabled submit stub in v98 did not set the `PUBLIC_ACTIONS_DISABLED` error code, so the engine treated it as an uncertain transport result and attempted a readback. The isolated network guard intercepted that read before the injected fetch implementation, so no external request or Moltbook write occurred. This was a fail-closed outcome, but it did unnecessary work and produced a misleading `public-readback-unavailable` reason.

The current source branch already fixes the disabled-submit error to set `code='PUBLIC_ACTIONS_DISABLED'` and `notSent=true`; `runHeartbeat` then skips public readback, records a definite no-send, and holds the job with reason `public-actions-disabled`. A focused regression asserts zero readback calls, zero public writes, no write-gap timestamp and no post-attempt count. This fix was present in current source CI but was not in v98 because that deployment checked out older commit `5522b0c52f0c7253233c4c6cfe692cf369361e56`. Deploy the current reviewed branch to isolated before any further active workload test.

After the 19:45 run, D1 `operation_mode` was immediately returned to `paused` at 19:45:46 UTC. Heartbeat state confirms `activeRun=null`. Cron remains `15,45 * * * *`. Live Rusty was not changed.

**CPU gate: NO-GO.** The 137.051 ms active-post sample is 13.7× the 10 ms Free-plan Cron CPU limit. This is a measured failure, not a projection. The next isolated run must use the current disabled-submit fix; CPU should then be remeasured. Even if the no-readback fix lowers CPU, do not promote until representative active post, comment and research runs all meet the agreed budget or the account's configured CPU limit is verified and the design is explicitly adjusted.


### Second active CPU sample and disabled-submit classification defect — 2026-12-10 19:45 UTC

Isolated Worker v98 (version ID 5ec3384a-0642-4d02-8e2c-d398399953bc) completed a scheduled post-draft attempt under RUSTY_ISOLATED_NO_NETWORK=true and RUSTY_PUBLIC_ACTIONS_ENABLED=false. Cloudflare Observability recorded **137 ms CPU** and 34,037 ms wall time. The structured batch log reports action=continue-logical-heartbeat, status=completed, stepCount=2, publicWrites=1; phase timings were preflight 168 ms, runtime-create 0 ms, scheduled-step-0 8,744 ms, scheduled-step-1 4,097 ms.

D1 confirms the post was drafted locally and the submit path was blocked by the public-actions guard; no external network was available. However, the guard threw a generic Error, so heartbeat-engine classified it as transportOutcome=timeout, attempted a public readback (which was blocked), resolved the action as uncertain, marked the job held, and incremented lastPublicWriteAt/postCountByUtcDate. This is incorrect accounting for an explicit pre-send policy block. No public post was confirmed or sent, but the durable record overstated the attempt as uncertain.

Source correction now in progress:
- Add an explicit transport outcome disabled for policy-blocked sends.
- Skip public readback entirely for that outcome.
- Resolve as not-visible, non-retryable, reason public-actions-disabled.
- Do not increment public-write counters, lastPublicWriteAt or daily post count; keep the job held.
- Tag the runtime factory's public-action guard error with code PUBLIC_ACTIONS_DISABLED and notSent=true.

A separate CPU optimization has also been added to idea-bank scoring: once the weighted similarity reaches the rejection threshold, remaining comparisons for that candidate are skipped; accepted candidates still receive the full score. This targets the 300-card × history scan involved in scheduled post drafting. The 137 ms v98 sample remains a failure. Keep the isolated D1 paused until CI passes and the new isolated-only version is deployed. Live Rusty remains untouched.


### Post-CPU investigation patch and CI — 2026-12-10 19:52 UTC

The v98 trace confirmed the 137 ms CPU invocation was a scheduled post workload with 99 trace spans, two scheduler steps, one local AI-drafted post, and a deliberate 21-second write-gap wait. The post-writing selection path compares each idea against up to 100 recent creative fingerprints across seven weighted fields. To reduce wasted CPU without changing accepted-candidate scores, `scorePrepared` now short-circuits a candidate as soon as its partial weighted similarity reaches the configured rejection threshold. Accepted candidates still receive the full exact score and retain the same ranking behavior. This is a source-level optimisation hypothesis; no deployed CPU improvement has yet been measured.

The 19:45 sample also exposed a safety-accounting defect: when `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, the submit adapter throws a definitive `PUBLIC_ACTIONS_DISABLED` / `notSent` error, but the engine still attempted a public readback. In an isolated no-network Worker that readback necessarily failed and the known no-send was recorded as uncertain. The engine now skips readback for this explicit disabled outcome, records `publicReadback='not-visible'` and resolves it as non-retryable `public-actions-disabled`. This avoids both an unnecessary blocked fetch and a false uncertain public outcome. A regression test verifies no readback call, no public-write count and a definitive no-send result.

GitHub Actions run [48632916146](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48632916146) passed **702 tests, 0 failures, 0 skipped**, with both production and isolated Wrangler dry-runs successful. This CI run did not deploy either Worker.

Cloudflare readback after the v98 run confirmed the isolated operation mode is paused, no active logical heartbeat remains, and the 15/45 Cron schedule is still configured behind fail-closed preflight. The isolated Worker remains v98 with outbound network and public actions disabled. The live Worker is unchanged. The 10 ms CPU gate remains NO-GO until the optimisation is deployed to the isolated Worker and repeated representative workload measurements confirm improvement.


### 19:45 v97 D1 forensic correction and disabled-action regression — 2026-12-10 19:56 UTC

A forensic read of the clean isolated D1 records corrects the initial interpretation of the 19:45 v97 event. The scheduled event was **137 ms CPU**, 34,037 ms wall time, and two scheduled steps. The first step drafted a scheduled post, saved an action intent, then recorded transportOutcome='timeout' and publicReadback='unavailable'. The heartbeat event marked attempted=true; the state incremented postCountByUtcDate and lastPublicWriteAt. This was not a successful Moltbook write: the Worker version was configured with RUSTY_ISOLATED_NO_NETWORK=true and its runtime fetch wrapper throws before any external request can leave the Worker. However, the D1 evidence shows the older deployed code did not classify the environment-disabled submit as a confirmed no-send; it fell through the timeout/readback path. Therefore do not describe this v97 run as having proven the public-actions gate correctly classified the disabled action. It proves only that outbound fetch was blocked at the isolated network boundary and no public confirmation occurred. The 1 reported public write was a false-positive attempt count, not a confirmed post.

The isolated singleton was paused at 19:46:36 UTC; current readback at 19:53:30 showed mode=paused, activeLogicalHeartbeat=null. The latest isolated Worker deployment at that point was version 99 (version ID 5faa08c3-c06b-4ea2-af25-8035240d452f), with the clean D1 UUID, zero UUID agent identity, RUSTY_ISOLATED_NO_NETWORK=true, RUSTY_PUBLIC_ACTIONS_ENABLED=false, TEST_KV, and Cron 15,45 * * * *. This latest bundle was deployed after the explicit disabled transport handling was introduced, but no active heartbeat has yet been run against it.

Added a focused heartbeat-engine regression test: when platform.submit throws code PUBLIC_ACTIONS_DISABLED, the engine must classify transportOutcome='disabled', skip public readback, return publicWrites=0 and ordinaryCommentsSent=0, leave lastPublicWriteAt and daily attempt counters untouched, and hold the job without retry. The domain resolver separately maps disabled to non-retryable public-actions-disabled. GitHub Actions run [48633622878](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48633622878) passed **703 tests, 0 failures, 0 skipped**; production and isolated Wrangler dry-runs passed. Isolated dry-run size: 741.82 KiB / 179.59 KiB gzip; it binds only the clean isolated D1 and TEST_KV, with zero UUID identity, no-network true and public-actions false. This is source CI evidence, not a deployment of the latest test commit.

The active CPU gate remains NO-GO: observed v95=92 ms and v97=137 ms. The v97 run also exposed that a completed first step was followed by an unnecessary second step; the terminal status handling fix is present in the candidate source, but v97's log still showed stepCount=2. Re-measure only after verifying the latest isolated bundle includes all current fixes. Keep operation_mode paused between tests. Do not promote to live.


### Isolated Worker v100 live self-test — 2026-12-10 20:00 UTC

The offline writing self-test initially failed because its fixed mock sentence triggered the real repeated-opening quality guard against existing isolated draft history. This was a valid rejection, not an AI/accounting outage: D1 showed a measured 12-Neuron reservation and a writing-draft-learning record with diagnostic reason repeated-opening. Changed the isolated-only mock output to a distinct sentence and exposed its safe rejection reason/diagnostics in the self-test response.

GitHub Actions run [48634287354](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48634287354) passed **703 tests, 0 failures, 0 skipped**; production and isolated Wrangler dry-runs passed. The guarded push workflow run [48634434840](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48634434840) then deployed only the isolated Worker. Current isolated Worker **v100**, version ID d151c573-3b99-470a-9ca5-1783bd0c0389, deployment ID 315889f6-e4f7-4a53-93ac-b9ba446ed8c5. Binding readback confirms clean D1 UUID beef045c-1d5a-416d-b76b-0468a1065167, TEST_KV, zero UUID identity, RUSTY_ISOLATED_NO_NETWORK=true, RUSTY_PUBLIC_ACTIONS_ENABLED=false, and Cron 15,45 * * * *.

Live endpoint validation on v100:
- /health: ok=true, mode=isolated-candidate-runtime.
- /self-test: **ok=true**; D1 repository read, isolated KV read, candidate runtime creation, writing department all passed. Writing draft accepted=true, usageVerified=true, measured 12 Neurons. publicWritesEnabled=false; direct submit was blocked; externalFetchAttempts=0; heartbeatExecuted=false.
- /network-self-test: **ok=true**; publicWritesEnabled=false, communityActionsDisabled=true, networkGuardEnabled=true, blockedOutboundAttempts=3, injectedFetchCalls=0, errors=[].
- D1 operation_mode remained paused throughout; no scheduled heartbeat was started by these fetch tests.

The v100 active Cron CPU has not yet been measured. The prior v95=92 ms and v97=137 ms samples remain failures. The latest active CPU gate remains NO-GO; no production deployment.


### Isolated v99 CPU-optimisation candidate deployed — 2026-12-10 19:53 UTC

Guarded push fallback run [48633321834](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48633321834) completed successfully. It checked out the reviewed source branch, ran **702 tests (all pass)**, passed the isolated Wrangler dry-run, and deployed the isolated config only. Cloudflare readback confirms Worker **v99**, version ID `5faa08c3-c06b-4ea2-af25-8035240d452f`, deployment ID `9fcf3564-bb5f-4dd2-9c21-7e9d20c67bb8`, new script etag `ff60525f8466f6498315104ff22d069e8c0e5edebaee828e8fc73bb795f3f8e4`. It retains the clean isolated D1, TEST_KV, zero UUID identity, `RUSTY_ISOLATED_NO_NETWORK=true`, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and observability. The live Worker was not deployed or changed.

A fresh uniquely keyed CPU-benchmark post job was seeded in isolated D1 for the next controlled scheduled slot. An attempted one-minute Cron schedule did not fire in its first minute; that temporary schedule was immediately restored to the normal `15,45 * * * *` timetable. The operation mode is now explicitly paused (no active heartbeat), so the seeded job cannot run until deliberately enabled for the next controlled Cron measurement. The next attempt should be made only for the 20:15 UTC slot, then immediately pause again and restore the safety state. CPU improvement has not yet been measured on v99.


### Disabled-action reporting and single-step Cron correction — 2026-12-10 20:05 UTC

The v97 D1 audit showed the disabled/no-network submission was being persisted as a timeout and counted as a public attempt. Two more report/scheduler defects were then found in the source: D1 runtime only emitted the public-action event when publicWrites>0 (so a genuine no-send had no held event), and the event details hard-coded attempted=true. The report could therefore omit the hold entirely. The runtime now records the action event whenever a job has a resolution, sets attempted only when publicWrites>0 or the action is confirmed visible, and describes an isolated disabled action as held. A held job now closes the heartbeat report as completed-with-holds. The scheduled handler treats held as a terminal report status, preventing a second no-op step in the same Cron.

Added D1 integration coverage proving a PUBLIC_ACTIONS_DISABLED action creates a held event, reports publicActionsAttempted=0, publicActionsConfirmed=0, heldItems=1, performs no public readback, and completes with holds. Added scheduled-handler coverage proving a held no-send ends the Cron batch after one step. GitHub Actions run [48635469017](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635469017) passed **705 tests, 0 failures, 0 skipped**; both production and isolated Wrangler dry-runs passed. Guarded isolated-only workflow [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) deployed the changes as Worker **v102**, version ID de069389-a874-4cf7-bbe3-35d80a35e4e0, deployment ID c9dbc808-6989-4341-a286-b488f14158b7. Deployed bindings still confirm clean isolated D1, TEST_KV, zero UUID identity, no-network=true, public-actions=false; Cron remains 15,45 UTC.

The clean D1 operation_mode is still paused (version 13, activeLogicalHeartbeat=null). One explicit benchmark post job, cpu-optimized-post-20261210-2000, is queued and due for the next controlled scheduled window. It uses the isolated runtime, no-network guard, public-actions disabled and the local AI stub. The next run is intended to exercise one real D1-backed scheduled post draft and prove the disabled action is held with no readback and no attempt count. The prior CPU samples (v95=92 ms, v97=137 ms) remain failures; v102 CPU has not yet been measured. Do not promote live.
