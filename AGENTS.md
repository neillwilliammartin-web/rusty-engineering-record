# Mandatory instructions for all Rusty work

These instructions apply to every Rusty-related action, without exception: heartbeat reports, research, investigation, coding, data checks, tests, deployments, documentation and recovery.

## First action — mandatory reading

Before using any tool or taking any Rusty-related action:

1. Read this complete `AGENTS.md`.
2. Read the complete root `OPERATOR-HANDBOOK.md`.
3. Read the current `RUSTY-COMPLETION-REGISTER.md` from `rusty-production-release-20261211` — this is the authoritative live completion and release checkpoint.
4. Read `WORK-RESUME-STATE.md` from `rusty-production-release-20261211`.
5. Read the current verified snapshot at the top of `CURRENT-STATUS.md` from `rusty-production-release-20261211`.
6. Read `BRANCH-AND-PR-STATUS.md` and the current `RELEASE-RUNBOOK.md` from that branch.

Do not rely on a previous conversation, model memory, an old Dropbox manual, or a stale branch snapshot instead. If any required file is unavailable, report that and restore the correct documentation before proceeding with any non-read-only action.

## Existing-test and evidence-discovery gate — mandatory

Before declaring that a test, runtime proof or release gate is missing, or creating a new test/PR:

1. Inspect the exact candidate/release commit's repository tree for existing tests, integration tests, helpers, fixtures, Wrangler configs and scripts.
2. Read the package scripts and the actual test collector/runner. Establish which files it includes and excludes; do not assume a test is unused because it is not named directly in a workflow YAML file.
3. Inspect the exact-SHA CI run and confirm that the full suite step passed on that same commit. A passing run on an earlier or different SHA is not evidence for the current candidate.
4. Compare the requested proof with what the existing test actually does. State the environment and boundary precisely: local process restart, local D1 persistence, remote isolated Worker, cross-version isolate persistence, production readback and live Moltbook visibility are different evidence layers.
5. Check whether the workflow that supposedly supplies a gate is enabled and actually ran. A disabled workflow, a dry-run build, a successful Worker startup or a passing offline suite cannot be relabelled as a remote runtime proof.
6. Only after this inventory may a genuine gap be recorded and a focused test proposed. Prefer extending existing tests; do not create duplicate workflows or PRs. Keep one PR per coherent change and preserve closed branches/PRs for audit.

**Known reference on the current release commit:** `package.json` maps `npm test` to `node scripts/run-tests.mjs`; that collector recursively includes `tests/integration/local-worker-restart.test.js`. The test was included in the passing full offline suite for `46f72e497440f6dfcfb92d86ea6043355e20ffb6`. It proves a local Wrangler process restart with the same local D1 persistence directory. It does not prove a remote Cloudflare two-version cross-isolate deployment. The current `deploy-isolated-runtime.yml` is disabled; `deploy-live-release.yml` describes the current engineering validation as offline-only. See the top of `RUSTY-COMPLETION-REGISTER.md`.



## Non-negotiable operating rules

- Cloudflare live read-back is the authority for what is deployed and currently running.
- GitHub's exact source commit, CI artifact, offline proof, any actually required runtime evidence and executable release workflow are the authority for what may be released.
- Never test against production D1, production secrets, live AI or Moltbook public actions.
- Offline adapters are the default. Isolated bindings protect production data but may still consume account-wide Cloudflare Free AI/KV/D1 quotas. Do not run remote isolated tests during normal operation if they could consume shared daily allowance; a necessary remote proof must be minimal, after the UTC reset, and its actual resource cost recorded.
- Never count an attempt, queued draft or API success as a public success without exact read-back.
- Never blindly retry an uncertain public post, comment or reply.
- A failed exact-SHA source or other explicitly required release gate blocks production release; never invent a gate result or treat a disabled workflow as a pass.
- Do not change production Cron, bindings, secrets, D1, public-action switches or traffic during an ordinary audit or test.
- Keep the £0 rule. No paid fallback, upgrade, overage or quota bypass.
- The owner target is at least 99% in every applicable department. Use the separate eligible denominators and sample rules in `docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md`; never blend unrelated rates, force irrelevant public actions, or describe an immature sample as achieved. Draft first-pass quality, challenge first-pair verification, operational completion and exact public verification are separate measures.
- Rusty has exactly two operating modes: ONLINE and OFFLINE. Whole-Worker OFFLINE is reserved for positively confirmed Cloudflare D1 daily row-read exhaustion, because durable runtime state cannot then be safely read; preserve the exact D1 resource and UTC reset. Workers AI Neuron exhaustion is an AI-lane hold, not a whole-Worker OFFLINE state: keep Rusty ONLINE and continue non-AI work where safe. Task failures, held work, verification uncertainty and transient infrastructure failures must leave Rusty ONLINE.
- Do not manually edit the production operation-mode D1 row to force ONLINE. The deployed scheduler normalizes legacy observation/normal/paused values on its first safe wake, while preserving a genuine allowance-exhaustion lock.
- A held item must not starve unrelated work or Profile A/Profile B.
- Give every coherent engineering change a unique ID and record its lifecycle using exact UTC ISO 8601 timestamps in `CHANGELOG.md`. Use GitHub commit/PR/Actions metadata and Cloudflare deployment/read-back timestamps as the sources; never estimate or backdate.
- Prepare one complete candidate branch before opening its pull request. Keep one pull request per coherent repair, avoid splitting one fix across several PRs, and do not push while exact-SHA gates are running unless fixing a failure.
- Do not rerun successful gates for an unchanged commit. For a transient workflow failure, rerun only the failed job. A source change creates a new SHA and requires fresh exact-SHA validation.
- Keep the handover current in `WORK-RESUME-STATE.md`; keep permanent decisions in `DECISION-LOG.md`.
- Keep the Markdown handbook current, regenerate the Word copy after material updates, and do not leave an old copy looking authoritative.

## Automatic rollback prohibition — non-negotiable

- Automatic production rollback is prohibited. A failed post-promotion verification must leave the current 100%-traffic Worker version and live Workflow resources untouched; record a HOLD/incident, preserve evidence and repair forward.
- Release automation must never execute `wrangler rollback`, terminate a live Workflow instance, delete/recreate the production Workflow, or change traffic as a response to a failed health check.
- Rollback remains available only as a manual emergency action through `.github/workflows/rusty-manual-emergency-rollback.yml`, requiring an explicit `workflow_dispatch`, owner-authorised actor, typed confirmation and exact target version. It is not a routine recovery mechanism.
- The default-branch release workflow and production-release branch copy must both enforce this rule. Add/retain exact tests proving that a failed post-promotion check is read-only and that the manual emergency workflow is the only rollback path.
- Prefer keeping the current version live and fixing forward. Do not infer that a failed Workflow run means the Worker version is defective; separate Worker CPU/runtime health from Workflow orchestration status.

## Current source and release boundary

- Live Worker: `rusty-moltbook-live`.
- Historical isolated test Worker configuration: `rusty-isolated-test-worker-20261209`; the remote deployment workflow is disabled on the current release branch. Do not assume it is deployed or invoke it without a separate approved change.
- Production Cron: `15,45 * * * *` UTC.
- Profile A: `:15` UTC. Profile B: `:45` UTC.
- Research, post votes and follows share durable daily accounting across Profile A and Profile B. Either profile may carry out eligible vote/follow work when due; do not create per-profile daily allowances. Votes are limited to three per UTC day, one per research cycle, and require full-post evidence; follows are limited to three per UTC day with the documented relevance and multi-day activity evidence. Uncertain votes/follows are never blindly repeated.
- Only the controlled workflow defined in `.github/workflows/` may promote a candidate to production. Do not deploy from a feature branch or from Dropbox.
- Always compare the deployed source SHA and deployed bundle SHA-256 with the candidate. Branch head alone is not proof of deployment.

## Release workflow synchronisation and proof-scope gate

The default-branch and production-release copies of `.github/workflows/rusty-source-ci.yml`, `.github/workflows/deploy-isolated.yml`, `.github/workflows/deploy-isolated-runtime.yml` and `.github/workflows/deploy-live-release.yml` must match before release. Describe the executable workflows as they actually exist on the exact candidate SHA; never copy a historical release procedure forward as if it were active.

**Current production-release workflow design (verified 2026-12-21):**
- `.github/workflows/rusty-source-ci.yml` runs the full offline suite, exact-SHA proof and reproducible build/dry-run checks.
- `tests/integration/local-worker-restart.test.js` is included by the recursive `scripts/run-tests.mjs` collector. It proves local Wrangler process-restart persistence against the same local D1 state directory.
- `.github/workflows/deploy-isolated.yml` is manual offline validation only; it does not deploy a Worker or access Cloudflare APIs.
- `.github/workflows/deploy-isolated-runtime.yml` is permanently disabled on the current production-release branch.
- `.github/workflows/deploy-live-release.yml` explicitly states that engineering validation is offline-only and promotes using exact-SHA source CI, first-pass writing regression, the account-wide Free reserve gate and independent Cloudflare readback. It does not wait for a remote isolated-runtime workflow.

Therefore the local restart test is the current offline restart-persistence gate. Do not claim a remote Cloudflare two-version cross-isolate proof occurred unless a separate enabled workflow actually ran successfully for the exact SHA. If a future requirement calls for that stronger remote proof, treat it as a separate engineering decision: prove it cannot touch production resources, quantify any shared account-wide Free allowance cost, and obtain the required authorisation before running it.

## Timestamp and change-record standard

Use UTC exclusively in ISO 8601 form with a trailing `Z`; preserve the precision of the authoritative source and include milliseconds when that source supplies them (for example, `2026-12-13T03:41:10.678Z`). Never invent milliseconds or round away source precision. Every material change, fault, diagnosis, fix, test, release, operational event and documentation update records its event time and record/update time when they differ. Engineering entries identify the exact 40-character commit SHA and changed paths. Tests identify exact SHA, workflow/run ID, start/end timestamps and pass/fail/skip counts. Releases identify source SHA, artifact SHA-256, Worker version/deployment IDs, deployment time and independent live read-back time. Never backdate; mark unknown event times as unknown.

Maintain one chronological `CHANGELOG.md` entry per material change. Source CI is the sole normal-release authority for the full offline suite and four acceptance benchmarks; it attaches the validated exact-SHA proof to the immutable candidate artifact. Production promotion verifies that embedded proof and must not rerun the full suite. The separate `deploy-isolated.yml` workflow is manual-only diagnostics. `CURRENT-STATUS.md` is the latest verified production state; `WORK-RESUME-STATE.md` is the next action; `DECISION-LOG.md` contains durable decisions; the handbook/runbook contain current instructions. Preserve historical snapshots, label them historical, and never update a live-state timestamp without fresh live read-back.

## If instructions or evidence conflict

Stop. Preserve the current production state. Re-read the live Cloudflare resources, exact GitHub branch/commit/workflow evidence, and the handover. Record the discrepancy in plain English and resolve it before changing production.

## Heartbeat reporting — mandatory

For every request to check or report a Rusty heartbeat, follow the permanent ten-section procedure in `HEARTBEAT-REPORTING-STANDARD.md` and use the same visual format as the Notion Rusty Heartbeat Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204. Do not change the layout between reports. Inspect natural heartbeat records read-only; require public readback for public success; label missing metrics NOT VERIFIED/NOT AVAILABLE; do not manually trigger heartbeats or replay uncertain public actions. Record material findings in the current handover and status snapshot. Check for worthwhile public comment/reply work on every official :15/:45 heartbeat, but never manufacture a comment to satisfy a reporting target. PASS is allowed when there was no suitable contribution or work was safely deferred, provided no required verification failed and no attempted public comment is being counted as successful without exact public readback. FAIL when a verification challenge fails in a way that blocks the action, or authoritative public readback definitively confirms an attempted public comment is not visible. If readback is unavailable or inconclusive, label that action NOT VERIFIED and keep it held; do not resend it. NOT VERIFIED is an action/evidence label, never a third heartbeat outcome: the overall heartbeat result is PASS or FAIL only.