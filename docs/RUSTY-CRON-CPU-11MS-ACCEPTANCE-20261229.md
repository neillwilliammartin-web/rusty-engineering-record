# Rusty Cron CPU acceptance threshold decision — 2026-12-29

**Recorded:** 2026-12-29T00:48:40.429Z UTC  
**Baseline:** `db2ff2fc04278fd0a9899fc8c1c969cae2963ba5`  
**Change branch:** `rusty-cpu-11ms-acceptance-20261229`  
**Disposition:** Offline source and test change only; no production deployment.

## Owner decision

The owner directed that measured Rusty CPU readings strictly below **11 ms** should pass the release acceptance check. A reading of exactly 11.000 ms or higher must fail.

This supersedes the previous measured-CPU acceptance ceiling of strictly below 10 ms.

## Scope and distinction

- Scheduled Rusty Cron CPU p95 and maximum acceptance: strictly below 11 ms.
- Direct Workflow per-step CPU p95 and maximum acceptance: strictly below 11 ms.
- Adaptive Cron recovery evidence: matching p95/p99.9 values strictly below 11 ms.
- Cloudflare Worker configured CPU override safeguard remains at 10 ms. This is not being raised; it continues to reject a configured override above the existing Free-plan allowance.
- All non-CPU release checks, including exact-source CI, first-pass writing, D1 reserve, account-wide Free reserve, natural-Cron completeness, Workflow inventory and production safeguards remain unchanged.

## Evidence context

The last guarded release was blocked by a measured natural Cron CPU sample of 10.780 ms. Under the owner-approved new acceptance rule, that sample is below 11 ms and no longer blocks on its own. This does not establish that a new candidate has already passed; the full guarded workflow must still run and verify all other required evidence.

## Safety

- No Worker upload, staging, Workflow activation, traffic promotion or production configuration change was performed.
- No Cron schedule, D1/KV data, secret, AI setting, public Moltbook activity or resource allowance was changed.
- No synthetic heartbeat, manual heartbeat, challenge replay or production experiment was performed.
- Automatic rollback remains disabled; manual emergency rollback only.


## CI guard correction

**Recorded:** 2026-12-29T00:50:38.961Z UTC

The first exact-PR Source CI run passed targeted research/editorial regressions, dependency installation, release-workflow YAML validation and release-approval fixture tests, then correctly stopped at the protected deployment-workflow parity guard because this PR changes the release workflow's CPU-threshold summary line. The repository requires an owner-authored PR title beginning `[Owner-approved release lifecycle]` for this explicit release-workflow exception. The PR title was updated to that exact owner-approval form. This is a repository review signal, not a change to the CPU threshold or any production state. The failing run is not treated as a code-test failure; a fresh exact-head CI run is required after the title correction.

## Validation follow-up — 2026-12-29T00:52:08.016Z UTC

Initial PR checks identified two issues in the threshold change, not in production:

1. One Workflow per-step regression still used a 10 ms sample while expecting rejection. Updated the test to use exactly 11 ms, matching the new strict boundary.
2. The protected release-workflow parity check correctly rejected a change to the guarded workflow without its explicit owner-approval title marker. The PR title now carries the repository's required `[Owner-approved release lifecycle]` marker, reflecting the owner's explicit threshold decision.

Initial check results: first-pass writing passed; offline CPU profile passed; source CI failed on the stale per-step boundary test; fast PR feedback failed on the guarded workflow approval marker. The failed runs were diagnostic only and performed no production action. Fresh checks must rerun against the corrected exact head before merge.

## Final validation — 2026-12-29T00:53:21.399Z UTC

The corrected exact PR head `93fe9197f7e73439c3378ec45995efe5b5c4d9b1` passed all four required checks:

- Rusty source CI: passed.
- Rusty fast PR feedback: passed.
- First-pass writing regression: passed.
- Offline CPU profile: passed.

The corrected Workflow per-step boundary regression uses exactly 11 ms as the failing case, and the natural 10.780 ms Cron sample is explicitly covered as passing. No production actions were part of these checks.


## Production release outcome — 2026-12-29T00:56:31.550Z UTC

The normal guarded production release completed successfully under run [52420573076](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52420573076), using merged source commit `b5b1f83b5d5cdb88c2495d358d55951b8bbd7806`.

- Exact candidate Worker version: `8670d0b1-3bd1-4166-9dad-43def9dc920f`.
- Traffic: 100% on the exact candidate version; deployment contains only that version.
- Existing Cron schedule verified unchanged: `15,45 * * * *`.
- Existing Workflow resource reused and refreshed; version `b8df2768-33d3-4208-ae8b-3579f28cc53b`.
- Exact bundle SHA-256 verified: `b0d5d802445edddffad4ab1ad95d727bfe154c7d8adb2f042d7f920138007fc2`.
- Account-wide D1 reserve, Cloudflare Free reserve and measured CPU acceptance gate passed with the below-11-ms rule.
- All pre-deployment safeguards and final deployment verifications passed.

**Operational validation remains pending.** The next natural Cron heartbeat and its live CPU evidence are required to validate runtime behaviour. No synthetic/manual heartbeat or challenge replay was used. Automatic rollback remains disabled; manual emergency rollback only.


## Gate 15 repair-forward correction

**Recorded:** 2026-12-29T01:36:00Z UTC

The 01:31:46 UTC guarded release run #759 stopped at Gate 15 with: `No successful natural Workflow instances remain for the post-activation CPU acceptance check.` The exact natural Workflow failures were already independently checked against the narrow historical-error register, but the CPU evaluator treated the absence of successful instances as an unconditional failure. That creates a repair deadlock: the broken Workflow cannot be repaired through the guarded release because it must first produce successful Workflow CPU evidence.

The correction is deliberately narrow:

- Gate 15 may continue only when **every** expected natural post-activation Workflow instance in the measurement window is independently verified as an exact registered historical failure.
- Any missing, unknown, mismatched, or unverified instance still fails closed.
- A window with no successful instances is reported as **CPU evidence unavailable**, never as a CPU pass; sample count remains zero and the measured CPU target remains null.
- Natural Cron CPU completeness and the strict below-11-ms measured CPU threshold remain unchanged. A measured value of 11.000 ms or higher still fails.
- Account-wide Cloudflare Free/D1 reserves, full Workflow inventory, exact-source CI, staging, immutable artifact and final production checks remain mandatory.
- The next genuine natural heartbeat after deployment must provide successful Workflow operation evidence. No synthetic heartbeat or live experiment is permitted.

Regression coverage proves the all-exact-failures repair-forward case and proves that leaving even one expected instance unverified still fails closed. This exception does not turn absent evidence into a pass or weaken the configured 10 ms Worker CPU override safeguard.

**Disposition at record time:** source/test candidate only. Merge, guarded deployment and next-natural-heartbeat verification must be recorded separately.


## Guarded release stopped safely at Cron-idle preflight — 2026-12-29T01:44:19Z UTC

Release run [52427098873](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52427098873) passed the exact-source, source-CI, first-pass-writing, immutable-artifact, reproducible-build, no-D1-migration, D1-reserve, Cloudflare Free reserve and current-production CPU gates. It uploaded the exact approved candidate as an **undeployed Worker version** bcbcfd2a-b16c-47c2-8535-a880104cf07f (version number 484).

The release correctly stopped before activating staging because it was too close to the natural Cron boundary at 01:45 UTC. The heartbeat-idle guard requires at least 90 seconds clear of both the previous and next Cron boundaries. No staging promotion, Workflow mutation or production traffic change occurred. All subsequent deployment steps were skipped.

Independent read-only Cloudflare API verification after the stop confirmed:
- Current production deployment remains f3866cd3-110d-49d6-abfd-e4ec7e72df27.
- Current production version remains 8670d0b1-3bd1-4166-9dad-43def9dc920f at 100% traffic.
- Candidate version 484 is present in the versions list but is not allocated to a deployment.
- The existing Workflow resource identity remains rusty-research-workflow / rusty-moltbook-live / RustyResearchWorkflow.
- Workflow instance inventory at readback: queued 0, running 0, paused 0, waiting 0, unknown 0, waiting-for-pause 0, rolling-back 0; retained errored 8 and complete 137.

This was a successful safety stop, not a production deployment. Do not delete or promote the undeployed candidate manually. Retry only through the normal owner-merged guarded release after the natural 01:45 UTC heartbeat has settled and the 90-second boundary clearance has elapsed (earliest 01:46:30 UTC). The full release gates must run again; do not assume previous checks remain sufficient. No synthetic/manual heartbeat, live experiment, Cron/Workflow change, direct Worker upload, D1/KV write, public Moltbook action, secret/model/plan/quota change or automatic rollback is authorised. Strict measured CPU below 11 ms and the configured 10 ms Worker CPU override safeguard remain unchanged.


## Production deployment verified — 2026-12-29T01:49:18Z UTC

The normal guarded release run [52427785626](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52427785626) completed successfully against exact merged release commit 324884da344dfa5780a507b6ba4e2de925b8153a. PR #1562 records the preceding safe stop at the 01:45 Cron boundary and the retry after the 90-second idle window. The retry passed all source, writing, offline CPU profile, immutable-artifact, reproducible-build, Cloudflare Free/D1 reserve, current-production CPU, idle, staging, Workflow registration, final bundle, binding and traffic checks.

Independent read-only Cloudflare API readback at 01:49:18 UTC confirmed:
- Worker version: 78890946-bde9-4ce0-9c19-e8178c7ad3bc (version number 486).
- Production deployment: ae76da50-e082-4781-a5b7-69e089213583, created 2026-12-29T01:49:12.482485Z.
- The latest deployment contains exactly that Worker version at 100% traffic.
- The guarded release's exact deployed bundle-hash comparison passed.
- Cron remains exactly 15,45 * * * *.
- Workflow binding exists and matches rusty-research-workflow / rusty-moltbook-live / RustyResearchWorkflow; the guarded Workflow registration and live-binding checks passed.
- RUSTY_LIVE_TEST_MODE=false, RUSTY_PUBLIC_ACTIONS_ENABLED=true, RUSTY_WORKFLOW_REQUIRED=true.
- No active Workflow instances at readback: queued 0, running 0, paused 0, waiting 0, unknown 0, waiting-for-pause 0, rolling-back 0. Retained errored count remains 8; completed count 137.
- The release did not modify production D1 or run historical D1 migrations. Cloudflare Free and D1 reserve checks passed.

The strict measured Cron CPU acceptance threshold remains below 11 ms; exactly 11.000 ms or higher fails. The configured Worker CPU override safeguard remains 10 ms. No automatic rollback is enabled.

**Operational validation is still pending.** The next genuine natural Cron heartbeat after this deployment, scheduled for 2026-12-29T02:15:00Z, must confirm successful Workflow execution and provide the live CPU evidence. Do not synthesize a heartbeat, manually trigger the Workflow, replay a challenge or perform public Moltbook test actions. A successful deployment is confirmed; all issues from the day are not yet declared resolved until this natural runtime evidence is reviewed.
