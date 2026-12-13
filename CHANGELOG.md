# Rusty engineering changelog

## 2026-12-13T03:39:40Z — Consolidated pipeline deployed successfully

- **Release source:** `c3b9dd46928584607443a3ccd58ff9abc7aec7c6` (release-workflow sync commit; commit timestamp 03:37:41 UTC).
- **Source CI:** run `49062487469`, 03:37:45–03:38:19 UTC; **984/984 passed**, zero failed, zero skipped. Exact-SHA build and artifact checks passed.
- **Isolated runtime:** run `49062487453`, 03:37:45–03:39:13 UTC; D1, network, scheduled-handler and two-version cross-isolate restart-persistence checks all passed. Temporary hostname/token cleanup passed.
- **Production release:** run `49062608972`, 03:39:14–03:39:40 UTC; successful. Exact source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; artifact `index.js` SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- **Cloudflare read-back:** `rusty-moltbook-live` v133, version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, 100% traffic. Cron remains `15,45 * * * *`. The controlled release verified the deployed bundle hash, production bindings and traffic/Cron configuration.
- **Runtime read-back:** D1 mode is `online`, with no stop reason or OFFLINE resource lock. The latest D1 snapshot shows heartbeat `rusty-online-20261213031500000` still in progress with 2 confirmed comments, 7 pending notification items and zero heartbeat errors. This heartbeat began before v133 deployment; the first post-deployment Cron wake is due at 03:45 UTC and remains to be checked.
- **PR/workspace:** PR #188 merged to `main`; workflow parity was synchronised to the release branch by commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`. PR #190 was closed without merge at 03:40:45 UTC because its workflow changes had already been synchronised; no functional changes were lost. No open PRs remain.
- **Safety:** no production D1 migration or Cron change. Isolated test hostname and one-time token were removed. No real Workers AI inference or public Moltbook write was used by isolated validation.

## 2026-12-13T03:30:26Z — Merge streamlined release workflow and timestamp standard

- **PR:** #186, merged at 2026-12-13T03:30:26Z.
- **Merge commit:** `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`; PR head: `10b98db66b02cb57611d1c39b435936319b5885b`.
- **Changed paths:** `AGENTS.md`, `OPERATOR-HANDBOOK.md`, `RELEASE-RUNBOOK.md`, `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `DECISION-LOG.md`, `BRANCH-AND-PR-STATUS.md`, new `CHANGELOG.md`, and removal of `.github/workflows/isolated-restart-proof.yml`.
- **Validation:** documentation/workflow-only PR; no source test or deployment workflow was triggered by the path filters. No production deployment or runtime action was performed. The release-branch `deploy-isolated-runtime.yml` still contains the exact-SHA two-version restart-persistence proof.
- **Live state:** latest documented independent production read-back remains 03:10 UTC (Worker v131). This merge does not change or re-verify production.

All timestamps are UTC ISO 8601. Entries are newest first. Git commit metadata supplements, but does not replace, explicit event and record timestamps.

## 2026-12-13T03:24:00Z — Streamline release process and standardise timestamps

- **Scope:** engineering process, operations documentation and CI workflow only.
- **Change:** standardise UTC ISO 8601 timestamps for fault discovery, diagnosis, fixes, tests, releases, operational events and record updates. Each entry identifies exact commit SHA and paths; tests include workflow/run ID and pass/fail/skip counts; releases include artifact SHA-256, Worker version/deployment IDs and independent read-back time.
- **Workflow:** retain PR source/offline CI; after merge, run exact-SHA release source CI, one isolated runtime proof (D1, network, scheduled handler and two-version restart persistence), then automatic controlled production promotion and one independent live read-back.
- **Redundancy removed:** retire the PR-only `isolated-restart-proof.yml` because the release-branch isolated runtime workflow already performs the two-version restart proof for the exact deployable SHA. The release gate remains mandatory.
- **Safety:** no production code, D1, KV, secrets, bindings, Cron, traffic, public-action state or Rusty operating mode changed.
- **Live-state provenance:** latest documented production read-back remains 03:10 UTC on 13 December 2026 (Worker v131); this process change is not a fresh live verification.
- **Status:** prepared on `chore/streamlined-timestamped-ops-20261213`; exact commit/PR identifiers will be added after creation.

