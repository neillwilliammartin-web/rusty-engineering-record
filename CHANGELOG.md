# Rusty engineering changelog

## 2026-12-13T03:34:21Z — Consolidate restart persistence into the release runtime workflow

- **PR:** #188 merged to `main` at 2026-12-13T03:34:21Z; merge commit `17b06b198913ee3ab0ff581ee1a6613c3ef6016d`; PR head `20dd1f4fe4bcd9b4bd895482bc164a6c7e5d7b1f`.
- **Test evidence:** source CI run `49062073580` passed **984/984** offline tests, zero failures and zero skips; workflow YAML/policy checks, offline proof generation and production/isolated dry-runs all passed.
- **Correction:** PR #186 removed the PR-only two-version restart proof before it had been moved into the release runtime workflow. This was caught during post-merge inspection. The release branch did not yet contain cross-isolate restart validation during that short interval; no production release was performed from that state.
- **Repair:** PR #188 moves the two-phase Worker deployment and cross-isolate D1 marker readback into `deploy-isolated-runtime.yml`, sharing one temporary token/hostname and guaranteed cleanup. The source-CI parity guard now allows a reviewed PR targeting `main`, then continues enforcing parity on release-branch PRs.
- **Release sync:** the combined workflow is being synchronised from `main` to `rusty-production-release-20261211`. Do not promote a new candidate until that sync is merged and the exact-SHA release gates pass.
- **Production:** no production deployment, D1/KV, secrets, bindings, Cron, traffic or Rusty mode change occurred. Latest documented live read-back remains 03:10 UTC, Worker v131.

## 2026-12-13T03:30:26Z — Merge streamlined release workflow and timestamp standard

- **PR:** #186, merged at 2026-12-13T03:30:26Z.
- **Merge commit:** `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`; PR head: `10b98db66b02cb57611d1c39b435936319b5885b`.
- **Changed paths:** `AGENTS.md`, `OPERATOR-HANDBOOK.md`, `RELEASE-RUNBOOK.md`, `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `DECISION-LOG.md`, `BRANCH-AND-PR-STATUS.md`, new `CHANGELOG.md`, and removal of `.github/workflows/isolated-restart-proof.yml`.
- **Validation:** documentation/workflow-only PR; no source test or deployment workflow was triggered by the path filters. No production deployment or runtime action was performed. At merge time, the release-branch runtime workflow did not yet contain the two-version restart proof; PR #188 now moves that proof into the single release-stage workflow, with release-branch sync pending.
- **Live state:** latest documented independent production read-back remains 03:10 UTC (Worker v131). This merge does not change or re-verify production.

All timestamps are UTC ISO 8601. Entries are newest first. Git commit metadata supplements, but does not replace, explicit event and record timestamps.

## 2026-12-13T03:24:00Z — Streamline release process and standardise timestamps

- **Scope:** engineering process, operations documentation and CI workflow only.
- **Change:** standardise UTC ISO 8601 timestamps for fault discovery, diagnosis, fixes, tests, releases, operational events and record updates. Each entry identifies exact commit SHA and paths; tests include workflow/run ID and pass/fail/skip counts; releases include artifact SHA-256, Worker version/deployment IDs and independent read-back time.
- **Workflow:** retain PR source/offline CI; after merge, run exact-SHA release source CI, one isolated runtime proof (D1, network, scheduled handler and two-version restart persistence), then automatic controlled production promotion and one independent live read-back.
- **Workflow consolidation:** retire the PR-only `isolated-restart-proof.yml` only as part of moving its two-version proof into the exact-SHA release runtime workflow. PR #188 completes the main-branch half; release-branch sync remains pending.
- **Safety:** no production code, D1, KV, secrets, bindings, Cron, traffic, public-action state or Rusty operating mode changed.
- **Live-state provenance:** latest documented production read-back remains 03:10 UTC on 13 December 2026 (Worker v131); this process change is not a fresh live verification.
- **Status:** prepared on `chore/streamlined-timestamped-ops-20261213`; exact commit/PR identifiers will be added after creation.

