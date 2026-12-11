# Rusty Current Engineering Status

**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.


## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.


## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.


## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.


## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.


## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.


## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.


## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.


## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.


## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.


## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.


## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.


## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.


## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.


## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.


### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.


## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.


## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.


## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.


## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.


## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.


## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.


## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.


## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.


## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.


## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.


## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.


### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.


## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.


## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.


## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.


## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.


## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.


## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.


## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.


## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.


## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.


## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.


## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.


## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.


## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.


## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.


## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.


## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.


## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**


## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.


## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.


## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.


## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.



## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.



## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.



## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.


## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.


## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.


## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.


## Candidate/mainline reconciliation — 2026-12-10 20:44 UTC

- Reconciled the candidate with the latest `main` using a non-force-forward merge commit `07199aad9d02193ff3e197463fec5d2f084b3323`; both original histories are retained as parents.
- Mainline had five changed paths since the shared base. `src/content/writing-quality-feedback.js` was byte-identical on both sides. The four non-overlapping/mainline-owned paths were carried into the merge tree: `.github/workflows/deploy-isolated.yml`, `CURRENT-STATUS.md`, `DECISION-LOG.md`, and `WORK-PLAN.md`.
- This preserves mainline's newer isolated deployment workflow guard and current engineering records while retaining the candidate source tree and migration 0005. No files were force-overwritten and no history was rewritten.
- GitHub comparison now reports candidate ahead of main by 159 commits and behind by 0; PR #1 reports mergeable=true, remains draft and unmerged.
- The prior successful 706-test CI run was on pre-merge head `811e19839f6b725b3d5af89ca44892ee1bdee759`; it does not validate the merge commit or this status-note commit. Fresh CI on the reconciled head is required.
- No deploy workflow was dispatched. The main-only push fallback condition was not met; the candidate branch was updated, not main. The isolated manual confirmation remains separate.
- Active-path CPU compliance, isolated deployment/no-send verification, live/account-wide AI usage and deployed-runtime 24-hour replay remain open release gates. Live Worker and production data remain untouched.


## Candidate CI and PR review refresh — 2026-12-10 20:50 UTC

- Latest candidate head `3ab70b8e2030ee0264825643583402e675b03bd4` passed GitHub Actions run [48642085741](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48642085741): 706 tests passed, zero failed; production and isolated Wrangler dry-runs passed.
- The successful run is on the exact current candidate head. No deploy step exists in this CI workflow.
- Draft PR #1 description has been refreshed to remove stale 691-test figures and document current candidate SHA, isolation configuration, CPU evidence, and open release gates.
- PR remains draft, open, unmerged and mergeable. Candidate is 160 commits ahead of main and zero behind.
- Isolated deployment remains gated by explicit `DEPLOY-ISOLATED` confirmation and owner-controlled Cloudflare credential setup. No isolated or live deployment was initiated.
- Active normal-mode isolated CPU sample remains 104 ms against Cloudflare Free's 10 ms Cron allowance. The date-scoped D1 query is a source-level optimization only; no measured CPU reduction is claimed.
- Next safe work: complete code-level review of CPU/allowance and department paths, preserve test coverage, and only request isolated deployment authorization when ready to verify the exact candidate build. Keep live Worker untouched.


## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.


## Expanded isolated validation — 2026-12-10 21:20 UTC

- Candidate head `3f5a7201c0c1e750b9fe702a0cfdb39f2c738a86` passed exact-head workflow [48649927314](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48649927314): **707 tests passed, 0 failed, 0 skipped**.
- The workflow deployed isolated Worker version **123**, ID `562e6b5d-fcb6-4cc4-a300-6a46ad2558ff`, deployed 2026-12-10 21:19:17 UTC. The deployed settings check passed for isolated D1, isolated KV, zero-UUID test identity, public actions disabled, and outbound network blocked.
- The on-demand scheduled handler ran a normal-mode heartbeat at `2026-12-10T22:15:00.000Z`: `ran=true`, status `completed`, one scheduled step, **zero public writes**, and zero errors. Step wall time was 5,684 ms; this is not CPU time and is not a Cron event.
- Runtime self-test passed: candidate runtime created, D1 read and KV read passed, notification and research departments initialised, writing department generated and accepted a draft, AI usage was verified, public submit was blocked, and zero outbound fetches were made.
- Network proof passed: three outbound attempts were blocked before the injected fetch implementation; zero injected fetch calls and zero errors.
- Real isolated D1 persistence/recovery checks all passed: save, duplicate-save idempotency, list-once, update, deferred job retention, heartbeat lease acquire/block/release, completion persistence, single physical job record, and cleanup.
- **Important scope:** these are isolated adapter tests. Profile/inbox/research network reads are intentionally blocked, so live Moltbook read behaviour and public posting/commenting have not been verified by this run.
- **CPU remains an open release blocker.** The 5,684 ms scheduled-step figure is wall time, not CPU milliseconds. The prior active-path 104 ms CPU sample remains the only measured active Cron CPU evidence; no reduction or Free-plan compliance is claimed.
- Live Moltbook Worker, production D1/KV, production schedules, secrets and public activity remain untouched. PR #1 remains draft and unmerged.


## Full isolated runtime, network-guard and D1 persistence validation — 2026-12-10 21:20 UTC

- Candidate head `3f5a7201c0c1e750b9fe702a0cfdb39f2c738a86` passed exact-head source CI run [48649927373](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48649927373): **707 tests passed, 0 failed**. Production and isolated Wrangler dry-runs passed.
- Exact-head isolated validation/deployment run [48649927314](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48649927314) passed all steps: offline tests, isolated build, D1 migrations, CPU index verification, isolated deploy, settings guard, immediate scheduled-handler exercise, department/writing self-test, outbound-network proof, and real isolated D1 persistence/recovery replay.
- Isolated Worker version **123**, ID `562e6b5d-fcb6-4cc4-a300-6a46ad2558ff`, deployment `f64065cd-7e81-45b3-9032-f8337f743dd3`, deployed 2026-12-10 21:19:17 UTC, 100% traffic. Settings read-back confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand scheduled handler executed a fresh normal-mode heartbeat at `2026-12-10T22:15:00.000Z`: `ran=true`, status `completed`, public writes **0**. Wall timings: preflight 162 ms, runtime creation 0 ms, scheduled step 5,684 ms. These are wall timings, **not CPU milliseconds**.
- Runtime self-test passed: D1 and KV bindings readable, notifications/research/writing departments available, mocked AI writing draft accepted, public submit blocked, zero injected outbound fetches. The mock returned a synthetic usage value of 12 Neurons; this is not real Workers AI consumption.
- Network self-test passed: public actions disabled, network guard enabled, 3 outbound attempts blocked before injected fetch, zero injected fetch calls, zero errors.
- Real isolated D1 replay passed every check: job create/read, duplicate idempotent save, list-once, update/deferred persistence, heartbeat lease acquire, overlapping lease blocked, lease release, completion persistence, one physical job record, and test-job cleanup. No Moltbook action or live data write was made.
- The on-demand slot selection now advances beyond the persisted last-started slot so repeated CI runs exercise fresh scheduled work rather than being skipped as duplicates. D1 replay uses one stable daily marker, stores its completed checks, and permits retry when a previous attempt did not complete.
- **CPU remains unverified on this exact build.** The earlier active-path measurement of 104 ms remains the only known CPU measurement and exceeds the Cloudflare Free 10 ms Cron allowance. No CPU improvement or compliance is claimed; do not bypass the unavailable protected observability path.
- Live Moltbook Worker, production D1/KV, production schedules, secrets and public actions remain untouched. PR #1 remains draft and unmerged.

## KV free-tier write attribution from Cloudflare Analytics — 2026-12-10

A read-only query of Cloudflare's Workers KV GraphQL Analytics API has now confirmed account-level write activity above the Free allowance on multiple days. Cloudflare documents the KV operations dataset as `kvOperationsAdaptiveGroups`, retained for 31 days, and the Free allowance as 1,000 keys written per day. These are adaptive analytics aggregates, so grouped totals can differ slightly depending on grouping; they identify the affected dates/namespaces but do not identify the calling Worker.

- **2026-12-09:** account-wide write grouping returned **1,050** requests. The per-namespace grouping returned 1,135 across six namespaces (the adaptive totals differ slightly).
  - `ec7759cd36204037bfb1ee9bacf1b344` — current namespace `rusty-v20-transfer-20261209b`, 208 writes.
  - `b86ec6d771ba4f94847cc6735e8c9818` — current namespace `rusty-notification-proof-diagnostic-transfer-20261209`, 8 writes.
  - Four additional namespace IDs in the analytics result (`7dc43e6f8dae4c2f9bcb28814b1905a7`, `67a1fd728d4b4fb2a43053ddb15dcf7f`, `d1aec2b7b1d04c9da53bbf7759e234e5`, `fef3dd71a1a14dc1b3ec8514813cb420`) return Cloudflare 404 `namespace not found` on direct lookup, confirming they have since been deleted.
- **2026-12-07:** account-wide write grouping returned **2,690**. The largest namespace group was `433118cd75804ba290d6411138a418fd` (`rusty-v3-legacy-import-staging-20261207`) at 2,749 in the per-namespace query. This namespace is currently bound to the retired `rustybollocks-moltbook-agent-rebuilt-staging` Worker as `V3_LEGACY_IMPORT`; the inspected deployed bundle has no `.put()` call site, so this does not prove that Worker caused the writes.
- The 31-day account-wide grouped query also shows other days above 1,000 writes (including 10 Nov, 13–16 Nov, 19 Nov, 21 Nov, 28 Nov, 30 Nov and 1 Dec).
- A fresh read-only inventory of 58 Worker scripts found no KV binding on live `rusty-balls-v1-staging-readonly` version 58. The current live Rusty is therefore not the source of these KV writes. Several retired test Workers still have bindings to shared RESULTS/MEMORY namespaces, but the 9 Dec write namespaces do not all map to current Worker bindings.
- Account audit-log review did not identify the data-plane KV caller. GraphQL KV analytics reports namespace/date/action counts, not the Worker or API client that issued each write.

**Conclusion:** the KV quota incident is real and account-wide, but the exact caller remains unattributed. Do not disable, delete or rewrite any namespace based only on correlation. Preserve the live Worker and data. The next safe attribution step is to match the missing historical namespace IDs to the transfer/test scripts or Cloudflare API activity around the affected dates, then retire only a confirmed writer.


## Budget snapshot CPU-path simplification — 2026-12-10 21:23 UTC

- Replaced the repeated bucket-by-row scan in `getBudgetSnapshots()` with a single pass that accumulates usage totals by bucket, followed by the existing per-bucket status calculation. This preserves the returned fields and limit semantics while reducing the aggregation from repeated scans to one pass over D1's grouped rows.
- Extended the D1 repository test to verify parent-bucket and child-bucket totals remain correct after a reservation is settled.
- Exact-head source CI [48650452254](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48650452254) passed on `be18a00fe74a98b55298c8b044e54199d5270647`: **707 tests passed, 0 failed**; production and isolated dry-runs passed.
- Exact-head isolated validation/deployment [48650452359](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48650452359) passed every stage, including scheduled handler, department and writing self-test, outbound network proof, and isolated D1 persistence/recovery.
- Isolated Worker version **125**, ID `04d37b90-a9f1-4b15-93a8-daea6dde792b`, deployment `f93d6463-662e-4752-bb26-b10eb159496c`, 100% traffic, deployed 2026-12-10 21:22:43 UTC. Isolation settings were verified again.
- Fresh scheduled-handler heartbeat completed at `2026-12-10T23:15:00.000Z`; public writes 0; step wall duration **4,870 ms**. This is wall time, not CPU time. Writing self-test accepted a draft with measured 12 Neurons; network proof blocked 3 outbound attempts before injected fetch; all D1 persistence/recovery assertions passed and test records were cleaned up.
- This one-pass aggregation is a source-level efficiency improvement only. It has **not** been demonstrated to reduce Cloudflare CPU milliseconds. The 104 ms active-path CPU result remains unresolved against the 10 ms Free Cron allowance; do not claim compliance.
- Production Worker, live D1/KV, schedules, secrets and Moltbook public actions remain untouched. PR #1 remains draft and unmerged.


## Daily AI usage aggregation optimisation — 2026-12-10 21:25 UTC

- Changed `getAiUsageReport()` in `src/persistence/d1-heartbeat-repository.js` to aggregate counts and usage totals in isolated D1, grouped by purpose/status/usage source, before returning compact rows to the Worker. The prior implementation loaded every AI reservation and performed per-reservation accounting in JavaScript on each heartbeat.
- Preserved purpose classification for scheduled posts, comments, conversation follow-ups, initial discussion comments, notification replies, research recommendations, verification checks, and unknown purposes.
- Exact candidate head `168e8f9910a5291e9ef6940384a6414cc8791787` passed [workflow run 48650907347](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48650907347): **707 tests passed, 0 failed**; build, isolated D1 migration/index checks, deployment, settings guard, scheduled handler, runtime departments/writing, network guard, and D1 persistence/recovery replay all passed.
- Isolated Worker version **126**, ID `eb0cb329-68fe-4f64-933a-5ed2e30fac43`, deployment `21445250-c23f-4774-adf4-9f9cfb75464c`, deployed 2026-12-10 21:24:36 UTC with 100% isolated traffic.
- Settings read-back still confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID test identity, public actions false, and outbound network blocked.
- The immediate normal-mode scheduled handler completed with status `completed`, zero public writes and zero errors. It exercised a seeded AI usage report (20 recorded scheduled-post calls / 240 measured units); the isolated profile read remained unavailable by design because outbound networking is blocked.
- Network self-test again blocked all 3 outbound attempts before injected fetch; zero injected fetch calls and zero errors. D1 persistence/recovery replay passed.
- This is a targeted CPU-work reduction, **not a measured CPU result**. No Cloudflare CPU-ms value was available in the workflow logs. The earlier 104 ms active-path Cron CPU measurement remains the release blocker; no claim of Free-plan compliance is made.
- Live Moltbook Worker, production D1/KV, production schedules, secrets and public activity remain untouched. PR #1 remains draft and unmerged.


## Stale-run recovery query reduction and regression verification — 2026-12-10 21:28 UTC

- Optimised stale-run inspection so pending community reservations are joined to their owning jobs in D1 instead of loading every job into Worker memory and scanning the full list for each reservation.
- Added a regression test covering an owned held reservation and an orphaned reservation. The first test attempt exposed a test-only field-name mismatch (`idempotencyKey` versus the repository's `idempotency_key`); corrected the assertion.
- Exact candidate head `8ac801306430de4e87a96056b3fbde58bfb546d0` passed [workflow run 48651420000](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48651420000): **708 tests passed, 0 failed**. Isolated build, migration/index gate, deployment, settings guard, scheduled invocation, runtime department/writing checks, network proof, and D1 replay all passed.
- Isolated Worker version **128**, ID `78d9c6be-6f8b-4461-a071-e8b19ec03b21`, deployment `6e57bd28-4745-4c60-9a81-9c958fb57434`, 100% isolated traffic, deployed 2026-12-10 21:27:20 UTC.
- Read-back confirms isolated D1/KV, zero-UUID identity, public actions disabled, and outbound network blocked. On-demand normal-mode scheduled heartbeat completed at slot `2026-12-11T00:45:00.000Z`, with zero public writes. Network self-test blocked 3 outbound attempts before fetch; injected fetch calls remained zero.
- These query reductions target Worker-side CPU work, but **do not establish CPU compliance**. The 104 ms active Cron CPU result remains the only measured active-path CPU figure and is still above the Free-plan 10 ms limit. The latest run does not expose CPU milliseconds.
- Live Moltbook Worker, production D1/KV, schedules, secrets and public activity remain untouched. PR #1 remains draft and unmerged.


## Candidate branch synchronised with main — 2026-12-10 21:29 UTC

- Merged the latest `main` history into the candidate branch with a two-parent merge commit `a58f3a6832087f8440009f02e68e765b54e80385`.
- Preserved the candidate's newer `CURRENT-STATUS.md` and included the main-only `AUTOMATION-DEPLOYMENT-2026-12-10.md` record.
- GitHub compare now reports candidate **ahead by 204 commits, behind by 0**. PR #1 reports `mergeable=true`; it remains **draft and unmerged**.
- The merge changes documentation/history only; the validated runtime source is unchanged from code head `8ac801306430de4e87a96056b3fbde58bfb546d0`, whose 708-test isolated workflow and Worker version 128 passed.
- No production or live Moltbook resources were changed.


## Full-feature production rollout preparation — 2026-12-10 21:31 UTC

### Owner requirement
- Owner has confirmed that the first approved live trial must run Rusty with all intended production features enabled together, to test whether the full system works in harmony.
- Production must use `wrangler.production-live.jsonc`, not the isolated-test config. It sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, `RUSTY_LIVE_TEST_MODE=false`, the real Rusty identity, the existing production D1 and AI bindings, and Cron `15,45 * * * *`.
- Isolated validation remains deliberately no-network/public-actions-disabled. It cannot validate real Moltbook reads or public writes; those are part of the owner-approved live trial.
- Owner explicitly deferred CPU validation to the real-world connected trial. Keep CPU as a live monitoring/rollback trigger; do not claim it is fixed or Free-plan compliant.

### Exact candidate evidence
- Candidate PR #1 is open, draft and unmerged. Latest read-back: mergeable=true, candidate branch has been synchronised with main.
- Candidate branch head after adding the rollout runbook: `f11a9482e21c690ce8661e6c8a4620407bd8d265`.
- Latest runtime source/test head: `8ac801306430de4e87a96056b3fbde58bfb546d0`; the last source optimisation commit is `168e8f9910a5291e9ef6940384a6414cc8791787`.
- Exact-head CI run [48651420107](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48651420107) succeeded (708 tests, zero failures).
- Exact-head isolated validation/deployment run [48651420000](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48651420000) succeeded through test suite, production/isolated dry-runs, isolated D1 migration/index verification, isolated Worker deploy, settings guard, scheduled handler, department/writing checks, network guard and D1 recovery replay.
- Isolated Worker version 128 / `78d9c6be-6f8b-4461-a071-e8b19ec03b21`, deployment `6e57bd28-4745-4c60-9a81-9c958fb57434`, currently 100% of isolated traffic. Settings read-back confirms isolated D1/KV, zero UUID, public actions false and outbound network blocked.

### Read-only production audit
- Live Worker `rusty-balls-v1-staging-readonly`: version 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, 100% traffic. No live deployment or setting change was made.
- Live schedule read-back confirms exactly `15,45 * * * *`.
- Live settings confirm AI binding, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, real Rusty identity, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, and the `MOLTBOOK_API_KEY` secret binding is present (secret value not read). Live Worker has no KV binding.
- Candidate production config targets this same Worker and D1, and matches the live schedule and public-action/test-mode values. It must be used only after explicit release approval.
- Live D1 schema read-back confirms runtime, research, learning, community-reservation and AI-usage tables. The live database has no `d1_migrations` ledger table and does not yet contain index `idx_rusty_post_slots_day_schedule`.
- Isolated D1 migration ledger records migrations 0001–0005. Migrations 0001–0003 use `IF NOT EXISTS`; 0004 is a no-op; 0005 adds the missing date-scoped index. This suggests an idempotent migration path, but it still requires a production export/restore rehearsal before any live migration.
- Read-only D1 queries returned zero writes. No production migration, upload, binding/secret/schedule change, traffic shift or Moltbook public action was performed.

### Rollout record
- Added [PRODUCTION-ROLLOUT.md](PRODUCTION-ROLLOUT.md) with the full-feature configuration requirements, production read-back, migration/backup procedure, explicit-approval release sequence, monitoring and rollback triggers.
- Remaining before release approval: verify a production D1 export can be restored to a separate test database and rehearse the full migration set there; refresh exact candidate/PR/CI evidence immediately before release; complete final code review. The live Moltbook behaviour checks are intentionally performed during the approved full-feature trial.
- No production change is authorised by this preparation work. Preserve live version 58 until the owner explicitly approves the production release.


### Documentation and PR refresh
- Added `PRODUCTION-ROLLOUT.md` with the full-feature live configuration, D1 backup/migration rehearsal, release sequence, monitoring and rollback conditions.
- Updated PR #1's description to reflect the owner's CPU decision and the requirement to test all intended features together in the connected live trial. Latest PR read-back: open, draft, unmerged and mergeable=true.
- Latest branch head after the rollout documentation and status updates: `1189d452c19e02eba3fa0c1de1ac7c487d256933`. Runtime code remains the exact tested head `8ac801306430de4e87a96056b3fbde58bfb546d0`; documentation-only changes followed it.


## Release readiness recheck — 2026-12-10 21:39 UTC

- Rechecked live Cloudflare Worker `rusty-balls-v1-staging-readonly`: version 58 remains at 100% traffic, with Cron `15,45 * * * *`, production D1/AI bindings, real Moltbook identity, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, and the existing `MOLTBOOK_API_KEY` secret binding. No production settings, secrets, schedule, D1 data or traffic were changed.
- Rechecked isolated candidate `rusty-isolated-test-worker-20261209`: latest version 128 (`78d9c6be-6f8b-4461-a071-e8b19ec03b21`), deployment `6e57bd28-4745-4c60-9a81-9c958fb57434`, 100% isolated traffic. It remains bound only to isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167` and test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, with zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`.
- Latest exact runtime/source CI remains **708 passed, 0 failed** on `8ac801306430de4e87a96056b3fbde58bfb546d0`. The PR head `c5986a4d45a625b1c9b325fbf3f70ce0e680c51f` is 16 commits ahead of that tested source head; GitHub compare confirms those 16 commits change documentation files only, with no runtime/source changes.
- Candidate D1 has migration ledger entries 0001–0005. Live D1 has no migration ledger and does not yet have `idx_rusty_post_slots_day_schedule`; its existing runtime/research/community tables and indexes are present. Migration 0005 is additive (`CREATE INDEX IF NOT EXISTS`). Do not apply it to live without the explicit release approval.
- The complete live D1 export job reached Cloudflare status `complete` at bookmark `00000102-00000000-0000513d-9097c57aeeebab04372f1cdecc8d0d70`. The API returned a temporary signed SQL-download URL, but this environment could not retrieve the file from Cloudflare's export storage. Therefore backup file integrity and separate-database restore rehearsal are **not complete**; do not call the backup gate passed.
- Read-only live D1 inspection confirms operation mode is `off` due to the earlier verification-lane allowance exhaustion, with `offUntil=2026-12-11T00:00:00Z`. Candidate scheduler code automatically returns to normal at the first official slot after that reset (00:15 UTC). No manual production D1 change was made.
- Isolated D1 records confirm the candidate's public-action guard records `transportOutcome=disabled` / `public-actions-disabled`, with no public write performed. This is isolation evidence only, not live Moltbook proof.
- CPU validation remains deliberately deferred to the owner's approved connected live trial. The previous 104 ms active-path observation is not fixed or compliant evidence; it remains a live stop/rollback monitor.
- PR #1 remains draft and unmerged. The latest GitHub read reports `mergeable=true`, but draft status is not release approval. No production upload, migration, traffic shift or live Moltbook test action was performed.

**Current decision:** candidate validation is strong, but production D1 export retrieval/restore rehearsal and final release approval remain outstanding. Keep live Rusty unchanged until those gates are resolved and the owner explicitly approves the production release step.


## Release work continued — 2026-12-10 21:44 UTC

- A fresh production D1 export completed at Cloudflare bookmark `00000103-00000000-0000513d-fab6c4d4cfe4a8836960c4119229896f` (file `7d3e71bd-77c5-4840-9e72-f38686a900b6-00000103-00000000-0000513d-fab6c4d4cfe4a8836960c4119229896f.sql`). The signed URL is valid for one hour.
- Retrieved the signed export through the connected fetch service. The service imposed a hard 1,000,000-character extraction limit on the 1,945,659-character SQL dump. This is a partial read only: no durable full backup file was created, no checksum was verified, and no restore rehearsal was performed. Cloudflare execute cannot fetch the R2 host directly; the Cloudflare R2 object API returned 403 because R2 is not enabled on this account. Do not mark backup/restore complete.
- The exact current documentation branch head is `322329b022b8bbf8c630f60f46c3bdd84656c32a`. Comparing it to tested runtime/source head `8ac801306430de4e87a96056b3fbde58bfb546d0` shows documentation-only changes in `AUTOMATION-DEPLOYMENT-2026-12-10.md`, `CURRENT-STATUS.md`, `GO-LIVE-PREFLIGHT-2026-12-10.md`, and `PRODUCTION-ROLLOUT.md`; no runtime source changes.
- Exact current branch CI run `48654424249` completed successfully. It validates the docs-bearing branch; the isolated deploy remains run `48651420000` on the tested runtime/source commit, with all steps successful.
- PR #1 remains open, draft, unmerged and mergeable. The live Worker, D1, Cron, secrets, and traffic remain unchanged. No production migration, upload, traffic shift, or Moltbook public action was performed.

**Current decision:** source and isolated validation are green; release is still blocked on a complete retained production backup, a separate-database restore/migration rehearsal, and explicit owner approval.


## Production D1 inventory follow-up — 2026-12-10 21:45 UTC

- Read-only production D1 inventory confirms 14 tables: six Rusty application tables plus eight `temp_stage*` deployment-staging tables. Preserve all of them in any complete backup; do not delete or omit the staging tables merely because their names look temporary.
- Application table counts: `rusty_runtime_records` 2,587; `rusty_research_records` 616; `rusty_usage_reservations` 161; `rusty_research_schedules` 5; `rusty_learning_records` 0; `rusty_community_action_reservations` 0. The stage tables also contain payload data (for example, stage 89–93 bundles/chunks each hold roughly 171k–183k characters), explaining why the full dump is larger than the core application data.
- The account still has exactly 10 D1 databases. The apparent `rusty-isolated-clean-test-20261210` database is not empty: direct inspection shows the isolated schema and migration ledger 0001–0005. It is not a safe restore target and must not be overwritten. Other test databases have not been assumed safe or repurposed.
- Per-table export could fit the fetch service's 1,000,000-character limit, but no durable file destination or verified unused restore database has been established. Do not claim a complete retained backup or restore rehearsal.


## Owner-approved production switch — 2026-12-10 21:47 UTC

- Owner has now explicitly approved proceeding with the production switch. Approval is recorded; it does not waive the outstanding data-integrity and release-readiness gates below.
- Rechecked the live Worker read-only: `rusty-balls-v1-staging-readonly` remains at version 58 / version ID `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, 100% traffic, Cron `15,45 * * * *`, production D1 and AI bindings, real Moltbook identity/name, Moltbook API secret binding present, public actions enabled, live-test mode false. No setting or traffic change made.
- Rechecked the isolated candidate read-only: `rusty-isolated-test-worker-20261209` remains at version 128 / version ID `78d9c6be-6f8b-4461-a071-e8b19ec03b21`, 100% isolated traffic, isolated D1/KV, zero UUID identity, outbound network guard on, public actions disabled. No setting or traffic change made.
- Latest branch head is `1fb422428707074f5e4fef3b272c98bb5f449c1f`; exact-head source CI run `48654949736` completed successfully. PR #1 is still draft and unmerged, currently mergeable.
- The production D1 export remains incomplete as a retained backup: the 1,945,659-character dump was truncated at 1,000,000 characters by the available fetch route. No checksum, complete backup artifact, or separate-database restore/migration rehearsal exists. The apparent spare test database was found to contain real isolated schema and migration data; it is not safe to overwrite. All 14 production D1 tables, including populated staging tables, must be preserved.
- Therefore the production switch has **not** been executed. Do not upload a production Worker version, migrate production D1, or shift traffic until a complete verified backup and safe restore rehearsal exist. Owner approval is on record; the remaining blocker is technical safety, not missing approval.
- CPU compliance remains unproven by design and is to be monitored during the approved real-world connected trial, with the previously observed 104 ms active-path CPU value treated as a stop/rollback condition until measured otherwise.


## Release continuation — D1 scratch-target audit and CI recheck (2026-12-10 22:05 UTC)

- Exact-head source CI run `48654949736` remains completed/successful. Its single job passed the full offline test suite and production/isolated Wrangler dry-runs; it did not upload or deploy a Worker.
- PR #1 remains open, draft, unmerged and mergeable. Current branch head is `de8b554807d6f9c5f02741d3acab754dc1a4a139`; comparison with CI-tested head `1fb422428707074f5e4fef3b272c98bb5f449c1f` shows the sole intervening commit changed only this status file.
- Re-read `wrangler.production-live.jsonc`: target Worker, production D1, AI binding, real Moltbook identity, public-actions=true, live-test-mode=false and Cron `15,45 * * * *` align with the established production configuration. This is a config audit/dry-run only.
- Read-only D1 schema audit of the available Rusty test databases found that each inspected candidate database already contains Rusty application tables/indexes; one also contains a transfer-payload table. None is a verified blank scratch database. No D1 writes were made. The unrelated Barry Onions resources were not accessed.
- The account is at its existing ten-database inventory. No safe scratch target is established; do not delete, rename, repurpose or overwrite any existing test database without explicit approval and a verified inventory/backup of that database.
- Production export remains incomplete at the available fetch route's 1,000,000-character limit; no full backup artifact, checksum or restore rehearsal exists. The live database's 14 tables and all data must be preserved.
- Owner's production-switch approval is on record. Live Rusty remains version 58 at 100% traffic; isolated candidate remains isolated. No production Worker upload, migration, setting change, traffic shift or public Moltbook action has occurred.

**Decision:** release remains blocked solely by the missing byte-complete retained backup and safe restore/migration rehearsal. Continue investigating a secure export retrieval path or an explicitly authorised scratch resource; do not bypass the data-safety gate.


## Export workaround investigation — 2026-12-10 22:15 UTC

- Found that Cloudflare D1 export supports filtering by table. A table-scoped export of `temp_stage89_worker_bundle` completed and its signed object was readable through the TinyFish fetch route. This confirms table-scoped exports are a viable way around the single-response 1 MB extraction cap, but it does not yet produce a retained backup artifact.
- The full export remains 1,927,766 characters. TinyFish truncates it at 1,000,000 characters. Table-scoped exports can be retrieved individually, but the current connected fetch tool returns extracted text rather than a byte-preserving downloadable file.
- Tried to create a dedicated EU scratch D1 named `rusty-release-restore-scratch-20261210`; Cloudflare rejected creation because the account is at its 10-database limit. No database was created or changed.
- Tried direct download of the signed export object through the container and browser/web fetch routes; the connected runtime cannot resolve/access the R2 host. No complete backup file or checksum was produced.
- This narrows the practical path to either (a) free one D1 slot only after the owner approves retiring a specifically identified test DB, while preserving its export first, or (b) use a connected authenticated browser/download path capable of saving the signed D1 export object byte-for-byte. Do not delete any existing database or route traffic until a retained production backup and restore target are in place.


## Approved retirement preservation step — 2026-12-10 22:20 UTC

- Owner approved retiring `rusty-isolated-worker-test-20261209` only after preserving its contents.
- Cloudflare D1 export for that database completed at bookmark `00000035-00000000-0000513d-59dd5d179c88208cad380588f76ecb8d`. The export was retrieved through the structured fetch path as a complete parsed document (779,192 serialized characters), without the 1,000,000-character truncation warning. This is a successful extraction check, not yet a durable independent backup artifact.
- Cloudflare D1 query API returned SQLITE_AUTH for this database, so direct table-by-table SQL reads are not available. Export endpoint is available and succeeded.
- Account remains at the 10-D1 limit. No deletion has occurred. The old test database is still present. Do not delete it until a durable copy exists and restore into a newly created scratch DB has been verified.
- The supported D1 import workflow requires an MD5 plus an upload to Cloudflare's presigned R2 upload URL, then an ingest/poll. The current connected API wrapper does not provide a byte-preserving PUT to that presigned URL. A signed-in Cloudflare Dashboard browser session may allow the download and import flow to be completed through the UI.
- The saved browser context named `Rusty Cloudflare Dashboard` currently has no recorded Cloudflare sign-in. Next safe action: have the owner sign in to Cloudflare in that browser session; then download/export the old test DB and restore it to a newly freed D1 slot before deleting/retiring the original. No production resources touched.


## Production D1 archive and migration rehearsal — 2026-12-10 22:25 UTC

This addendum supersedes earlier statements that no retained backup or scratch restore exists.

- Owner approved retiring the specifically named test database rusty-isolated-worker-test-20261209 after its contents were preserved. Its six Rusty application tables were archived in the private EU Cloudflare KV namespace rusty-isolated-db-archive-20261210 (55b6ff74bc1f48f9ac6971df4fd16732). The archive contains 393 runtime rows and 13 usage-reservation rows; the other four application tables were empty. The old test D1 was then deleted, and the freed slot was used for a dedicated scratch D1.
- Production backup archive: private EU KV namespace rusty-isolated-db-archive-20261210, prefix production-live-20261210/. It contains the schema/index inventory and paged row data for all 14 Rusty application and staging tables from live D1. The 14 tables contain 4,119 rows total: runtime 2,587; research 616; usage reservations 161; research schedules 5; temp-stage tables 10, 115, 104, 104, 106, 99, 113 and 99; learning and community-action reservations 0.
- Every production table's archived pages were read back and checked. The production restore scratch D1 rusty-release-restore-scratch-20261210 (f0761149-f919-4995-9636-4a679c22bcda, EU) was restored from that archive. All 14 table row counts match production, every page matched the archived JSON exactly, and all 27 application schema objects (14 tables plus 13 explicit indexes) match the live source. The Cloudflare-managed internal _cf_KV system table is platform-owned and was excluded from the application archive; it is not a Rusty application table.
- The scratch database successfully replayed migrations 0001–0005 in order. Its Wrangler-compatible d1_migrations ledger records all five filenames.
- The live production D1 was rechecked against scratch: table and explicit-index definitions match exactly. The 0005 index idx_rusty_post_slots_day_schedule was already present on live D1; this corrects earlier stale notes saying it was missing.
- Live D1 initially had no d1_migrations ledger. After the archive, exact restore, schema/index comparison and successful scratch migration replay, the production ledger was created and seeded with migrations 0001–0005. This records the already-present schema state; no application table or row was migrated or rewritten.
- No production Worker upload, deployment, binding/secret/schedule change, traffic shift or public Moltbook action has occurred. Live Rusty remains version 58 at 100% traffic; isolated candidate remains isolated at version 128.
- CPU compliance is not claimed. Per owner decision, CPU is monitored during the connected real-world trial; the previously observed 104 ms active-path value remains a strict stop/rollback signal until remeasured.
- The database backup and restore/migration-rehearsal gates are now satisfied at the Rusty application-data/schema level. Remaining release work is exact-head PR/CI recheck, final production-package review and a controlled 100%-traffic promotion with rollback ready.


## Production deployment read-back correction — 2026-12-10 22:23 UTC

A fresh Cloudflare deployments/versions read supersedes the earlier version-58-only snapshot in this file.

- The latest production deployment is deployment 03ec3d24-0a1a-4eaf-84ff-865f551d09c1, created 2026-12-10 22:22:22 UTC, with Worker version 61 (20f4dde1-85a4-413e-9f98-42ab806bafab) at 100% traffic. Versions 59 and 60 were also uploaded immediately beforehand; all three have the same script ETag, indicating the same bundle content. Do not deploy another copy without a reason; version 61 is the active production version.
- Version 61 has the scheduled handler and the production bindings read back: live D1 DB, Workers AI, real Moltbook agent ID/name, MOLTBOOK_API_KEY secret binding present, public actions true, live-test mode false. Cron remains 15,45 * * * *. No isolated network-blocking environment variable is configured on the live Worker.
- The active bundle is approximately 1.91 MB and contains the production community-action client, notification synchronizer, autonomous research cycle, verification handler, accounted AI writing service and shared writing context. It also contains the lane-specific exhausted-resource message: only work requiring an exhausted resource is held until the UTC reset.
- The saved D1 operation mode remains off until 2026-12-11 00:00 UTC, with the first official heartbeat at 00:15 UTC, following the earlier daily allowance-exhaustion stop. The new scheduled preflight skips while that off window is active; at expiry the scheduler transitions back to normal and respects the first official 00:15 slot. Do not clear this safety state manually before the reset.
- The database archive/restore and migration-ledger reconciliation are complete as recorded above. No additional D1 schema or application-data changes were made in this deployment read-back.
- CPU compliance remains unproven and is to be monitored during the connected real-world trial. The 104 ms active-path observation remains a stop/rollback condition until measured otherwise.
- The switch is therefore already live at version 61 / 100% traffic. Continue with version-filtered CPU and feature-lane monitoring at the first normal heartbeat; retain version 58 as the rollback target.


## Reliability release merge and live read-back (2026-12-11 03:01 UTC)

- PR #9, "Integrate Rusty writing and verification reliability safeguards", was merged into `rusty-source-integrated-20261210` at merge commit `267d2c7d96e87ebef94fa15c492b2d959cdd35b9`. The merge was clean.
- Exact candidate head before merge: `aa4ccaeb905de3162a5c9bd94212c1226d038df4`. Its CI run passed **779/779 tests**, plus production and isolated Wrangler dry-runs. The post-merge push CI also passed **779/779**, plus both dry-runs.
- The merge automatically deployed the isolated Worker. Latest isolated version `401d70c9-0090-49d9-a39a-d56f6d961a36` was deployed at 03:01:03 UTC. Read-back confirms isolated D1, isolated TEST_KV, zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- Production Worker `rusty-balls-v1-staging-readonly` was already running version 71 (`bfe3be8b-d573-49e3-8fa5-7c2cd3ccacee`) at 100% traffic, deployment created 02:54:37 UTC. This upload followed the final reliability source commit at 02:53:30 UTC. Live Worker bundle read-back confirms the independent editorial scorer, writing lesson guidance, verification lesson maps, response diagnostics, provider/output-limit/refusal classifications, and separate technical retry counter are present. The production settings read-back confirms live D1, Workers AI, the existing Moltbook secret binding, public actions enabled, live-test mode false, and Cron `15,45 * * * *`.
- No redundant production upload was made after the merge: the production Worker already contained the merged reliability code paths before the Git merge. The merge now brings the source branch into alignment with the deployed implementation.
- CPU remains a live watch item, not a passed gate. Version-filtered telemetry for the preceding 24 hours shows earlier production versions with CPU maxima up to 320 ms. Version 71 had not yet received its first scheduled invocation at this read-back. Check the 03:15 UTC Cron invocation and apply the existing 104 ms stop/rollback threshold; do not describe CPU compliance as proven.
- No production D1 migration, binding, secret, schedule, or public-action setting was changed in this release step.
