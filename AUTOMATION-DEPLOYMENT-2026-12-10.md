# Rusty isolated deployment automation and verification — 2026-12-10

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
