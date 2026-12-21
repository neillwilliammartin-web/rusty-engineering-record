> **Status correction — 21 December 2026:** this is the original 9 December planning document and is retained for history. Its old blockers ("source not supplied", KV inventory unknown, no tests), proposed 48-heartbeat integrated replay, Safe Test Worker assumptions and early migration sequence are superseded. **Do not execute those old steps or use this file as deployment approval.** Current production is v327; the current work queue is issues #903, #677, #679, #481 and #901. Start with [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md) and follow [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md). The isolated Cloudflare runtime is disabled and heartbeat/challenge replay is prohibited.

---

# Historical Work Plan — superseded

This plan is ordered and deliberately cautious. No production changes occur without explicit owner approval.

---

## Immediate work (completed in this step)

Publish the five core documentation files:

1. README.md
2. FROZEN-SPECIFICATION.md
3. DECISION-LOG.md
4. RESPONSIBILITIES.md
5. WORK-PLAN.md

After publication, provide ChatGPT with the exact repository links and a list of what was created.

**No further repository changes** until ChatGPT has reviewed the published documents.

---

## Next engineering priority

1. Obtain the authoritative source of the current Rusty implementation.
2. Catalogue every routine Workers KV write and the current durable records.
3. Investigate the KV write-limit incident in the actual code (once source is available).

No source or deployment work is to be fabricated. If the source is not yet available, that fact remains recorded as an unknown.

---

## Migration plan (intended sequence)

1. Obtain and catalogue the authoritative source.
2. Catalogue all KV writes and current durable records.
3. Prepare a recoverable archive of the current state.
4. Build and test the D1-based design **offline**.
5. Run shadow reads where safe.
6. Move operational records to D1.
7. Introduce unique job IDs, idempotency, scheduled slots and action states.
8. Verify notifications and recovery behaviour.
9. Measure actual AI and CPU use under realistic load.
10. Carry out a gradual, owner-approved production cutover with a clear rollback option.

Each step requires evidence before the next is claimed complete.

---

## Testing gate (before any production deployment)

A complete offline integrated test covering the full daily cycle is required. Partial tests are insufficient.

The test suite must exercise at least the items listed in the Frozen Specification (48 heartbeats, five original posts, comment/notification limits, time-zone handling, idempotency, crash recovery, KV 429 behaviour, D1 records, AI accounting, personality constraints, empty queues, failure isolation, etc.).

Test results must record:

- Exact candidate / version under test
- Full test list
- Pass / fail counts
- Complete failure details

No production deployment proceeds without these results and owner approval.

---

## Standing rules

- £0 only. Stay inside free-tier limits.
- No unapproved production changes of any kind.
- Honest status reporting at every stage.
- A resource failure locks only the work that depends on that resource.

---

## Current open blockers

- Authoritative source not yet supplied and verified.
- Therefore current KV write inventory is unknown.
- No offline integrated test results exist yet.
- Actual free-tier consumption numbers have not been measured in this work.

These blockers must be resolved with evidence before design implementation or production work begins.

---

*Plan established 2026-12-09 with the initial documentation set.*


---

## Updated execution order (2026-12-10)

The earlier "source not supplied" blockers are stale relative to the later offline source/test workspace and Cloudflare deployment inspection. Use [CURRENT-STATUS.md](CURRENT-STATUS.md) as the latest evidence record.

1. Re-establish access to the offline source workspace (the previously used Vercel sandbox session returned not-found) and identify the exact candidate commit/source snapshot.
2. Compare the isolated candidate's scheduler/runtime core with live Worker version 58. Record exact `maxPostsPerCron` and `maxStepsPerCron` settings and meaningful code differences.
3. Find a supported Cloudflare observability source for actual per-invocation CPU milliseconds. Measure real scheduled invocations; do not treat offline Node process CPU as Cloudflare CPU evidence.
4. Audit all KV bindings and all KV read/write call paths. Prove routine operational writes no longer depend on KV; do not call the 1,000-put/day incident fixed before evidence.
5. Complete the genuine integrated 24-hour replay with all workloads, shared AI usage, timing, concurrency and recovery.
6. Measure account-wide Workers AI usage over a representative full period.
7. Finish the 45 retired verification-record checks, public-action audit, writing-route material audit and public snapshot/natural-heartbeat verification.
8. Prepare a precise promotion/rollback plan. Keep live Rusty unchanged until the owner approves a release after the evidence gates pass.

**Known offline test result:** 678/678 tests passed, 0 failed, 0 skipped. This is not a substitute for the outstanding runtime, usage or CPU measurements.


## CPU investigation follow-up (2026-12-10)

1. Trace the isolated version 86 19 ms Cron outlier through its scheduler/runtime steps; do not assume D1 is responsible because individual D1 SQL spans were each below 2 ms.
2. Collect additional current-version Cron CPU samples for both live version 58 and isolated version 86, grouped by exact script version and scheduled trigger.
3. Compare CPU distributions only after a representative sample has accumulated; four samples per Worker are not enough to establish stable p95 or compliance.
4. Keep the CPU gate open if any current-version sample exceeds 10 ms. Do not deploy or change live configuration as part of this diagnostic work.


## Source/build provenance follow-up (2026-12-10)

1. Reconcile the offline `rusty-source-clean-review` branch with the deployed live and isolated bundles. The branch has `OFFICIAL_CRON = '*/15 * * * *'`; both deployed bundles have `OFFICIAL_CRON = '15,45 * * * *'`.
2. Verify the exact build commit and deployment artifact for live version 58 and isolated version 86; do not deploy from the branch until this mismatch is resolved.
3. Preserve the verified shared bounds (`maxStepsPerCron: 2`, runtime notification `maxPosts: 1`) in the comparison record, while distinguishing the notification synchronizer's unoverridden default of 20.
4. Treat the isolated 8/7/19/6 ms and live 10/10/10/11 ms readings as small samples only. Investigate the isolated 19 ms outlier and continue version-filtered telemetry collection.


## Wrangler config safety gate (2026-12-10)

Before any deployment, reconcile all three candidate config files with the actual live Worker settings. In particular, the production config would change Cron from twice/hour to four/hour, while the observation config schedules every minute and still enables public actions. Do not deploy from the offline branch until Worker name, Cron cadence, live/test mode, public-action flag, D1/KV bindings and rollback target are verified. No deployment was run during this review.


---

## Urgent operational defect discovered and isolated fix prepared (2026-12-10)

1. Live D1 shows the `aiVerificationChecks` bucket exhausted (662.766 used against a 540 limit), while the parent AI-neuron budget and other resource buckets remained available.
2. The live operation-mode record was set to `off` until 2026-12-11 00:00 UTC. Later Cron invocations are firing but returning `stay-off`; live work has not continued since the 03:45 heartbeat.
3. Deployed code treated exhaustion of any single resource bucket as a global allowance exhaustion and disabled the whole agent. This violates the failure-isolation requirement.
4. Offline fix and regression test published to `rusty-source-clean-review` (source commit `6182aaaf79de739fc16b176dde18ddea13096522`; test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`). Full suite: 679/679 passed, zero failures.
5. Deploy the fix to the isolated Worker only, then test: exhausted verification work remains blocked; unrelated departments continue; operation mode remains normal.
6. Investigate why measured verification usage exceeded the 540 working limit by 122.766 despite the reservation system.
7. Re-measure CPU on the corrected isolated version; do not promote while samples exceed the Free 10 ms limit.
8. Do not modify live D1 mode, deploy to live, or resume public actions until the isolated proof and cutover approval are complete.

See CURRENT-STATUS.md for the underlying D1 values and exact root cause.


## Notification CPU optimisation follow-up (2026-12-10)

1. Reconcile/push local source commits `f41aa6d` and `77a9992` to the GitHub candidate branch once repository SSH host verification is available; do not confuse local commits with remote branch contents.
2. Build and deploy the optimized source to the isolated Worker only after Cron/config/source provenance is reconciled. Keep the test fixture adapter and all public actions disabled.
3. Collect version-filtered Cloudflare CPU telemetry for the isolated candidate across representative notification loads, including empty inbox, one post/two comments, and a large inbox. Compare exact deployed versions and label fixture workloads.
4. Confirm the D1 trace shows the expected reduction in lookups and that notification identity, acknowledgement and reply-job links remain unchanged.
5. Do not promote to live until CPU has sustained headroom below the Free-plan limit, public-action tests pass, and the production Wrangler configuration is reconciled. No live deployment is authorised by this offline change.


## Isolated Worker source recovery gate (2026-12-10)

The deployed isolated Worker v86 includes diagnostic HTTP routes and fixture-only runtime wrappers that are absent from the current offline workspace. Before deploying any update to that Worker, recover/export its exact source or reconstruct and test an equivalent wrapper against the deployed bundle. Record a source hash/provenance manifest tying together source commit, Wrangler config, Worker name, D1/KV bindings and deployment version. Do not overwrite the isolated Worker using the generic production entrypoint until this mismatch is resolved.

A local Wrangler dry run of `wrangler.production-live.jsonc` succeeded (631.95 KiB / 154.81 KiB gzip), but the config has the wrong Cron cadence for the live Worker (four/hour vs deployed two/hour). This is not an isolated config and must not be used to deploy. A dedicated isolated config is still needed, using only isolated D1/KV bindings, fixture-only network, no Moltbook credentials, public actions disabled, and the intended two/hour schedule.


---

## Source reconciliation and next natural-heartbeat gate (2026-12-10)

1. Treat live Worker version 58's deployed source map as the current production baseline. The old offline branch `rusty-source-clean-review` is stale in 18 of 53 source modules and must not be deployed as-is.
2. Review and publish the separate local branch `rusty-live-v58-reconciled` (commit `64ae0f3`) to GitHub. It contains the 18 live-source module reconciliations, the stronger per-lane hold behaviour, and updated tests. It is not yet published or deployed.
3. Keep live operation mode unchanged until its scheduled expiry at 00:00 UTC on 11 December.
4. At the first official heartbeat, 00:15 UTC on 11 December, verify normal operation resumes, the verification allocation is 1,620 Neurons, overall AI working budget is 8,281 with a 1,719 reserve, and the report reflects real usage.
5. Test the reconciled candidate in the isolated Worker before any production promotion.
6. Obtain a larger version-filtered CPU sample. The 10 ms Free-plan CPU threshold remains unproven; current small samples included readings above 10 ms.
7. Complete the genuine integrated 24-hour all-workload replay and actual account-wide AI usage measurement.
8. Keep the 45-record verification audit, public-action audit, writing-route research/RSS/comedy/Cockney checks and natural-heartbeat public snapshot verification as release gates.

**Latest offline test evidence:** 683/683 tests passed against the reconciled current-source workspace; zero failures or skips. This is not proof of live CPU, full-day account usage or real-runtime 24-hour behaviour.


---

## CPU measurement and preflight work (2026-12-10)

1. The live v58 CPU samples (10, 10, 10, 11, 5 ms) are off-mode invocations only. Do not treat them as active-workload evidence.
2. The isolated v86 samples (8, 7, 19, 6, 7 ms) include one 19 ms outlier. Obtain a larger sample and profile immediately after a fresh invocation.
3. Review local candidate branch `rusty-cpu-preflight` (commit `f858376`). It adds a D1-only off-mode preflight before dynamic-loading the full runtime. Its full offline suite passes 687/687.
4. Deploy the preflight to the isolated Worker only after reviewing the bundle/entrypoint differences and preparing a rollback. Verify the `preflight=true` telemetry event and actual CPU readings.
5. After the live D1 off marker expires at 00:00 UTC on 11 December, verify the 00:15 natural heartbeat resumes normal work and measure active live CPU.
6. Keep the 24-hour integrated real-runtime replay, full account-wide AI usage, 45-record verification audit, public-action audit, writing-route material checks and public snapshot verification as release gates.
7. No live deployment or setting change without the completed evidence and explicit owner approval.

**Latest offline evidence:** 687/687 tests passed; zero failures or skips. This does not establish active Cloudflare CPU compliance.


**12:45 UTC CPU follow-up:** live v58's sixth Cron measured 14 ms while `stay-off`, with no work or public writes. The six-sample live average is 10.0 ms, max 14 ms. Isolated v86's sixth sample was 8 ms; six-sample average 9.17 ms, max 19 ms. Prioritise validating the D1-only off-mode preflight in isolation; do not deploy to live yet.


## Tooling correction — Cloudflare + GitHub only (2026-12-10)

The project owner has confirmed that Rusty's current development and deployment workflow is **Cloudflare and GitHub**. Vercel is no longer in use for this project. The previous persistent Vercel sandbox has stopped, so any work plan that depends on re-establishing that sandbox is superseded.

1. Use Cloudflare APIs/Workers Observability for deployed Worker versions, bindings, schedules, D1 state, and CPU telemetry. Keep all production inspection read-only unless an explicitly approved change is being made.
2. Use GitHub as the source/evidence repository. Publish recovered deployed source artifacts and provenance records there; keep candidate source changes on a review branch.
3. The exact isolated v86 diagnostic entrypoint was archived at `recovered/isolated-v86/isolated-test-entry.bundle.js` on `rusty-source-clean-review` (commit `5ca0a028f308a0d79adcfc7ef865e9269138e228`). The archive is a recovered deployed module, not a complete reproducible source tree.
4. Selected deployed v86 modules remain materially different from the GitHub candidate branch. Recover/reconcile the remaining modules and build configuration before any isolated deployment.
5. Do not change the live Worker, live D1, KV namespaces, public-action setting, or Cron schedule during source recovery. Any deployment must first target the isolated Worker with isolated D1/KV, public actions disabled, fixture-only network, and the deployed two/hour Cron cadence.

**Current gate:** Cloudflare bundle recovery and GitHub source reconciliation; no Vercel dependency; no deployment.


## Current next actions after Cloudflare audit (2026-12-10)

1. **Do not change live Rusty for the KV alert.** Its current settings have no KV binding. Keep its D1 operation-mode stop marker intact until scheduled expiry; do not manually reset.
2. **Attribute the KV put alert to a namespace.** The account-wide Rusty Worker settings inventory found 13 retired-not-live KV-bound test Workers with no Cron triggers, plus the isolated test Worker. The strongest code-level put candidates are `rusty-readback-real-do-test` (`READBACK_KV`, 15 explicit put sites) and AI regression/recovery/rollback test Workers (shared `RESULTS` and `MEMORY` namespaces). The V3 legacy importer has no put sites. Confirm namespace-level usage from the Cloudflare quota email or billing/analytics before disabling anything.
3. **Continue deployed v86 recovery.** The GitHub archive branch now contains 38 of 53 bundle module sections. Recover the remaining 15, especially large content libraries, research cycle, verification, heartbeat platform, AI writing service, and D1 runtime. Reconstruct a reproducible source/build mapping; do not deploy the archive files as source.
4. **Reconcile candidate source with v86.** Compare all 53 recovered modules against `rusty-source-clean-review`; distinguish bundler-only differences from real source drift. Recover the two local commits from documentation only if their changes can be reimplemented and tested; do not claim the old Vercel workspace is available.
5. **CPU gate.** Current live v58 CPU samples were from idle `mode=off`; isolated v86 samples include a 19 ms fixture outlier. Await the scheduled operation-mode expiry and capture actual active-workload CPU before claiming the 10 ms target is met.
6. **Release gate.** No deployment until the full isolated build is reproducible, test suite passes on the exact branch commit, GitHub Actions is green for that commit, Cron cadence matches `15,45 * * * *`, D1/KV are isolated, public actions are false, and outbound non-GET requests remain blocked. Live production remains untouched.


## CPU evidence refresh — 13:30 UTC, 10 December 2026

1. Use raw Cloudflare Workers Observability events from dataset cloudflare-workers, filtered by exact service name, exact deployed version ID, and scheduled trigger. Do not use Worker-name-only aggregates that mix historical versions or old Cron expressions.
2. Current live v58: seven idle stay-off Cron runs measured 10, 14, 5, 11, 10, 10, 10 ms (mean 10.0; max 14). This is not active-workload evidence.
3. Current isolated v86: seven fixture Cron runs measured 5, 8, 7, 6, 19, 7, 8 ms (mean 8.57; max 19). Investigate the 19 ms run; fixture runs are not production-equivalent.
4. CPU release gate remains open. Obtain the first natural active live heartbeat after the scheduled off marker expires and collect a representative set of exact-version scheduled runs. Do not manually reset the live off marker.
5. Keep the D1-only CPU preflight offline until its source/build provenance and the isolated deployed diagnostic wrapper are reconciled. No live deployment or configuration change without explicit owner approval.


## Live D1 + source recovery update — 13:35 UTC, 10 December 2026

- Read-only live D1 shows last heartbeat 03:45 UTC ended `allowance-exhausted`; `aiVerificationChecks` used 662.77 against working limit 540, while `aiNeurons` had 5,706.37 remaining and notification replies 1,373.13 remaining. The issue is resource-specific allowance exhaustion, not evidence of a manual off marker.
- 19 notifications were seen in the 03:45 heartbeat, but zero public actions were confirmed. No D1 writes were performed during this inspection.
- Offline Vercel sandbox timed out. Latest snapshot `snap_h18q7tARW0rtSuhAoTihFTDlnMVy` exists, but restore is blocked by Vercel Hobby snapshot-storage quota (HTTP 402); stopped-session file reads return 410. No snapshot deletion or billing changes were made.
- GitHub engineering record is documentation-only; it does not contain executable source. Do not claim source is editable or deployable until restored/supplied.
- Next: restore source after owner resolves storage quota or reconnects actual source repo; reproduce per-resource exhaustion; fix only the scheduler gating; run full suite; test isolated; then obtain explicit deployment approval. Preserve live production in the meantime.


---

## Source recovery and hosting migration — 2026-12-10

1. **Source recovery is complete.** Use the persistent-drive source tree, not the incomplete bundle-map reconstruction. Current source commit: `f858376`; 57 source files, 67 test files; clean working tree.
2. **GitHub publication is complete for review.** Use branch [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), verified at `f85837601b12dba7974d06efb38a649e7a0c837c`. Do not merge or deploy it automatically.
3. **Offline suite:** `npm test` = 687/687 passed, zero failures/skips. Re-run against the exact GitHub branch in CI before release.
4. **Build gate:** production and isolated Wrangler dry-run builds succeeded. The production config still points at live D1 and enables public actions; reconcile its Cron cadence and verify every binding before any production deploy. The isolated config uses isolated D1/TEST_KV and public actions false.
5. **Isolated validation:** deploy the candidate only to the isolated Worker after comparing its entrypoint and wrapper with the deployed isolated Worker. Prove the D1-only off-mode preflight, allowance-lane isolation, and actual CPU measurements. Keep public actions disabled.
6. **Live validation:** do not manually reset the live off marker. After its scheduled expiry, observe the natural live heartbeat and collect active-workload CPU telemetry. Keep the 10 ms CPU gate open until representative version-filtered measurements show sustained headroom.
7. Continue the remaining 24-hour integrated-runtime replay, full account-wide AI usage measurement, 45-record verification audit, public-action audit, and research/RSS/comedy/Cockney writing-route checks.
8. **Move away from Vercel:** once GitHub branch integrity, CI, Cloudflare deployment and rollback have been verified, stop using Vercel for Rusty and retain only the GitHub + Cloudflare workflow.

The earlier 647/669 result from the incomplete reconstruction is superseded; the authoritative complete source tree passed 687/687.


## Wrangler schedule fix — 2026-12-10

The candidate configuration cadence mismatch is now fixed on `rusty-cpu-preflight-20261210`: both production and isolated configs declare `15,45 * * * *`. The isolated config retains isolated D1/TEST_KV and public actions false. A regression test covers both configs.

Validation after the change: **688/688 tests passed**, zero failures/skips; both production and isolated Wrangler dry-run builds succeeded. This does not authorise deployment. The production config still targets live D1 and has public actions enabled; use only the isolated config for the next safe validation stage, after reviewing its wrapper and CPU/allowance gates.


## Move deployment off Vercel — 2026-12-10

1. The manual isolated-only GitHub Actions workflow is published on `rusty-cpu-preflight-20261210`. It runs the full tests and Wrangler dry-run before deploying only the isolated config, and requires explicit `DEPLOY-ISOLATED` confirmation.
2. The owner must add a suitably scoped Cloudflare API token as GitHub Actions secret `CLOUDFLARE_API_TOKEN`. ChatGPT has not generated or stored a token.
3. Run the workflow only after the secret is added; verify the resulting isolated Worker version, D1/KV bindings, public-actions=false, and CPU telemetry.
4. Do not create or run a live deployment workflow until the isolated proof and all production release gates pass.
5. After GitHub Actions and Cloudflare deployment are independently verified, retire Vercel. Keep existing recovery snapshots/drives until the migration is complete; do not delete backups without owner approval.


## Final Vercel exit checkpoint — 2026-12-10

- Complete source and tests are on GitHub branch `rusty-cpu-preflight-20261210` (latest pointer `e5c13a302a9d43ff9811d48a387d45262af0930a)).
- Temporary Vercel sandboxes have been stopped. Persistent drive/snapshots are retained as recovery backups; no backups were deleted.
- Continue using GitHub for source/review and Cloudflare for runtime/state. Add `CLOUDFLARE_API_TOKEN` as a GitHub Actions secret, then run the manual isolated-only workflow with `DEPLOY-ISOLATED`. Verify the isolated deployment and CPU telemetry before considering any live release.


## GitHub CI and isolated deployment path — 2026-12-10

- Draft PR #1 integrates the recovered source onto the mainline; keep it unmerged pending review.
- GitHub Actions run 48571447552 completed successfully: npm ci, **688/688 tests**, production dry-run, and isolated dry-run all passed.
- Production dry-run confirms the live D1/AI and public-actions=true configuration but did not deploy. Isolated dry-run confirms isolated D1/TEST_KV, zero-UUID identity and public-actions=false.
- Manual isolated deployment workflow is restricted to `rusty-source-integrated-20261210` and requires `DEPLOY-ISOLATED`; it still needs the owner-created `CLOUDFLARE_API_TOKEN` secret.
- Next: review PR #1, add the scoped Cloudflare token through GitHub Settings, then run and verify only the isolated deployment. Keep live Rusty untouched until CPU, full-day AI usage, integrated 24-hour and remaining evidence gates are closed.


## Latest isolated scheduled-path validation — 2026-12-10

The isolated entrypoint now exports a scheduled handler and invokes the D1-only operation-mode preflight before creating the isolated runtime. A regression test proves a future off marker returns stay-off with zero runtime steps and zero public writes. The isolated runtime continues to use fake AI, blocked outbound fetch, isolated D1/TEST_KV and public-actions=false.

GitHub Actions run 48572339753 passed **689/689 tests** and both production and isolated Wrangler dry-runs. The isolated build now includes the scheduled path (733.62 KiB / 178.09 KiB gzip). Draft PR #1 is mergeable but intentionally unmerged.

Next: owner adds scoped `CLOUDFLARE_API_TOKEN`, then manually deploys only the isolated config with `DEPLOY-ISOLATED`; verify deployed bindings, scheduled execution, and actual CPU telemetry. Do not deploy live Rusty yet.


## Latest isolated-entrypoint and CI work — 2026-12-10

- Corrected the isolated entrypoint to export a scheduled handler wired to `createWorker` with the D1-only operation-mode preflight and isolated test runtime.
- Added a regression test proving an unexpired off-mode marker returns before runtime creation: preflight true, zero steps, zero public writes, exact D1 SELECT.
- Latest GitHub CI run 48572357202 passed **689/689** tests and both production and isolated Wrangler dry-runs. CI did not deploy.
- Cloudflare read-only verification confirms neither Worker has a new deployment. Exact-version telemetry showed no scheduled events in the 13:30–14:55 UTC check window; live D1 remains at the 03:45 UTC allowance-exhausted heartbeat.
- Next hard gate: add the owner-controlled `CLOUDFLARE_API_TOKEN` secret and manually dispatch the isolated-only workflow. Then verify deployed version, isolated bindings, public-actions=false, and actual CPU samples before proceeding.


## Current isolated candidate monitoring config — 2026-12-10

The isolated Wrangler config now enables Cloudflare observability (logs, traces, issues, 100% head sampling, query-string redaction), with a regression test. Current head `7d0cc6c` passed GitHub CI run 48572736355: 689/689 tests, production dry-run, isolated dry-run. No deployment occurred. Next gate remains owner-provided `CLOUDFLARE_API_TOKEN` and manual isolated-only workflow dispatch; after deploy, inspect exact-version scheduled traces and CPU before any live release.


## CPU gate update — 2026-12-10 14:55 UTC

Exact-version Cloudflare event filters now use `$workers.scriptVersion.id`. Latest 24h scheduled telemetry:
- Existing isolated v86: 10 samples, mean 8.2 ms, median 7 ms, max 19 ms; one over 10 ms.
- Live v58: 10 samples, mean 9.2 ms, median 10 ms, max 14 ms; two over 10 ms, four at 10 ms.
Neither passes a strict 10 ms CPU gate. Live events are stay-off and do not represent active-workload CPU. Isolated v86 is not the latest GitHub candidate source; new candidate CPU is still unmeasured until isolated deployment.
The 19 ms trace D1 spans were individually sub-2 ms; root CPU cause remains unresolved. Ignore inconsistent/future timestamps in old isolated D1 heartbeat-report rows as runtime proof; use Cloudflare event telemetry.
Current source head `159bba9` has successful CI: 690/690 tests and both dry-run builds. Next: isolate the 19 ms CPU cause with step instrumentation in the new candidate, obtain owner-managed Actions token, deploy only isolated candidate, then measure its exact version. Live stays untouched.


## Cron replay ID collision and observability — 2026-12-10

The isolated D1 read showed a paused state after `heartbeat event ID conflict`. The candidate now uses per-execution UUIDs in worker-run IDs, preventing a repeated Cron delivery at the same scheduledTime from reusing event IDs. A regression test proves two deliveries with the same scheduledTime receive distinct IDs. This is a mitigation for the likely collision mechanism; the exact historical conflicting payload remains unproven.

The isolated config explicitly retains full Cloudflare observability and query-string redaction. Latest CI run 48573474156 passed **690/690 tests**, plus production and isolated Wrangler dry-runs. Draft PR #1 is mergeable but intentionally unmerged.

Next: add scoped `CLOUDFLARE_API_TOKEN` to GitHub Actions, then manually deploy only the isolated config and verify scheduled CPU telemetry and safe isolation. Do not change the isolated D1 paused marker as part of this deployment; do not deploy live Rusty.


## Isolated CPU phase instrumentation — 2026-12-10

The candidate now emits one structured timing record per scheduled invocation, with preflight, runtime-construction and per-step durations. A deterministic test covers ordering and valid duration values. Latest source head `328070e` passed CI run 48573953477: **691/691 tests**, both Worker dry-runs passed. This is not deployed yet. After owner-managed Cloudflare token setup, deploy only isolated candidate and correlate its new phase timings with exact-version CPU telemetry. The deployed old isolated v86 still has one 19 ms outlier in ten samples; live v58 has two >10 ms samples but is stay-off only.
