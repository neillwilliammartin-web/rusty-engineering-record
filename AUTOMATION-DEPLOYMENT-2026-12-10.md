> **Historical deployment record — 10 December 2026.** This describes the old isolated-test-Worker deployment route, which is now disabled. Do not use its instructions or its `rusty-isolated-test-worker-20261209` deployment as current procedure. Current policy is offline source CI plus configuration dry-runs; no isolated Cloudflare test Worker is deployed. Follow [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md) and [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md).

---

# Historical: Rusty isolated deployment automation and verification — 2026-12-10

## User-facing issue and correction

The previous isolated deployment workflow required a manual GitHub Actions dispatch and a typed `DEPLOY-ISOLATED` confirmation. That was unnecessary friction for routine candidate validation and conflicted with the project's automation goal.

The workflow at `.github/workflows/deploy-isolated.yml` has now been changed on candidate branch `rusty-source-integrated-20261210`:

- Pushes to the candidate branch automatically start isolated validation/deployment when runtime source, migrations, package manifests, isolated Wrangler config, or the workflow itself changes.
- The job checks out the candidate branch, installs locked dependencies, runs the complete offline test suite, performs an isolated Wrangler dry-run, and then deploys using `wrangler.isolated-test.jsonc`.
- Manual dispatch remains available from `main` with the explicit `DEPLOY-ISOLATED` confirmation as a fallback.
- The deployment config targets only `rusty-isolated-test-worker-20261209`, its isolated D1 and test KV, uses the zero-UUID test identity, sets `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`.
- The workflow does not target the live Worker, live D1, live KV, or Moltbook public actions.

## Automated run result

- Workflow: **Rusty isolated validation and deploy**
- Run: [48644267419](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48644267419)
- Trigger: push to `rusty-source-integrated-20261210`
- Workflow commit: `023ba6655a45a72db44d3dfc6b8374ed12a964f1`
- Result: **success**
- Offline tests: **706 passed, 0 failed**
- Isolated Wrangler dry-run: **passed**
- Isolated deployment: **passed**
- Cloudflare Worker: `rusty-isolated-test-worker-20261209`
- Deployed version: **104**
- Version ID: `789a5e2b-d44f-46b1-9586-ad2237669c39`
- Deployment ID: `39cbf3fc-b46a-4eb6-be1c-9da2c0415fcc`
- Deployed at: 2026-12-10 20:49:29 UTC

Cloudflare's version list and deployment list independently confirm version 104 is assigned 100% of the isolated Worker's traffic.

## Remaining release gates

- The latest deployment is an isolated test deployment, **not a live production deployment**.
- A fresh natural Cron sample must be collected for version 104, with CPU time, outcome, phase timings and public-write count recorded.
- The previously observed active normal-mode sample was 104 ms CPU against the documented 10 ms Workers Free Cron allowance. The new date-scoped D1 post-slot query has not yet been proven to reduce active-path CPU below the limit.
- Verify the corrected disabled-action/no-send accounting on this deployed version and retain proof that public writes remain zero.
- Complete the outstanding account-wide AI usage and deployed-runtime replay checks.
- Keep PR #1 draft and unmerged. Do not promote to live until all gates pass and explicit owner approval is obtained.

## Production safety

No live Worker deployment, production D1/KV mutation, live schedule change, secret change, or Moltbook public action was performed as part of this automation change or deployment.


## Follow-up: database migration gate and corrected automated deployment — 2026-12-10 20:53 UTC

The first version-104 deployment did not apply migration 0005. A read-only D1 inspection found the index absent, so version 104's date-scoped query was deployed before its supporting index existed. This was caught before claiming a CPU improvement.

The workflow was tightened to:
1. Run tests and isolated dry-run.
2. Apply pending migrations to the isolated D1 database only.
3. Query `sqlite_master` and fail closed unless `idx_rusty_post_slots_day_schedule` exists.
4. Deploy the isolated Worker only after all preceding steps pass.

The first run of this new gate applied all five migrations successfully, but the verification step initially lacked the Cloudflare API token and stopped before deployment. The credential was added to that step. No user intervention was needed.

**Corrected final run**
- [Workflow run 48645006546](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546) — **success**.
- 706 tests passed; isolated dry-run passed; migration apply passed; explicit index check passed; deployment passed.
- Latest isolated Worker version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`.
- Deployment ID `f7b5b752-c450-407e-b9a8-6964b1931155`, 100% traffic, created 2026-12-10 20:53:31 UTC.
- D1 ledger records migrations 0001–0005; index `idx_rusty_post_slots_day_schedule` independently confirmed present.
- Settings still point only to isolated D1/KV; public actions false; outbound network isolation true; zero-UUID test identity retained.

The workflow now automatically applies and verifies D1 migrations on each relevant candidate push. No manual Actions interaction is required for routine isolated updates.

**Still not release-ready:** version 105 needs a natural scheduled CPU measurement after the 21:15 UTC Cron boundary, plus no-send accounting confirmation and remaining AI usage/replay/department gates. The previous 104 ms active-path CPU sample remains the current measured active-path reference against the 10 ms Workers Free Cron limit. Do not promote to live.

The earlier version-104 deployment record above is retained as historical evidence. This follow-up supersedes it as the latest isolated deployment state.


## Version 105 runtime checks and next CPU sample

- `/health`: passed; isolated candidate runtime responded healthy.
- `/self-test`: passed. D1 repository read and isolated KV read succeeded; notification, research and writing ports were present; writing draft accepted with fixture usage verification; public submit was blocked; public writes false; injected network fetch calls zero.
- `/network-self-test`: passed. Network guard enabled; 17 outbound attempts rejected before the injected fetch; zero injected fetch calls; community actions unavailable; no errors. Profile and inbox reads being unavailable is expected in this no-network test worker.
- `/d1-replay`: reported the daily replay marker already exists; no duplicate replay was forced.
- D1 query planner confirms the new post-slot lookup uses `idx_rusty_post_slots_day_schedule`. Budget and AI usage report queries use `idx_rusty_usage_day_status`; both currently show a temporary B-tree operation (grouping / ordering) and are retained as future profiling leads, not yet proven CPU hotspots.
- The isolated operation mode had been intentionally paused after the earlier controlled 20:15 CPU run. The prior logical heartbeat report was already `completed-with-holds` and the heartbeat lock was clear. The stale logical-heartbeat pointer was closed with a version-checked update and the isolated operation mode returned to `normal` (version 18), ready for the next natural scheduled CPU sample.
- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the 21:15 Cron event for exact version 105. It must not trigger a Worker or touch live resources, and it must not retry the declined protected trace-access path.
- Live Worker, production D1/KV, secrets, schedule and Moltbook public actions remain untouched.
