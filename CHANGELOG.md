# Rusty engineering changelog

## 2026-12-13T03:52:51.746Z — Recognise explicit “grabs away” force-reduction evidence (RUSTY-20261213-0352-001)

- **Status:** candidate prepared; exact-SHA checks pending.
- **Observed at (UTC):** `2026-12-13T03:46:54.408Z` (saved challenge-learning record for public comment `515ff71e-d9bd-4a73-9044-e91c3d51998b`).
- **Recorded failure:** challenge was quarantined after four bounded local-check attempts. The solver parsed the two force magnitudes and proposed subtraction in its first attempts, but did not ground the operation/question evidence. The learning record was retained.
- **Candidate created at (UTC):** `2026-12-13T03:52:51.746Z`; branch `candidate/recognise-explicit-grabs-away-force-cue-20261213`; base commit `a0949bb2b8bf2299c9373a5d407ca5c2c55ab264`.
- **Fix:** recognise the exact noisy “grabs away” phrasing as an explicit subtraction cue, and allow “total force” as the requested result only when that explicit reduction cue and grounded operand evidence are both present.
- **Safety:** ambiguous two-claw force totals without an explicit reduction/direction remain quarantined. The already-visible comment remains visible-unverified and must not be resubmitted. No live challenge retry, production D1 write, Workers AI request or public Moltbook write is part of this candidate.
- **Regression:** added the exact captured challenge as an offline fixture where the model supplies operands/operator but omits verbatim evidence; the source-evidence layer must recover only from the exact text.
- **Implementation commit:** pending. **Source CI:** pending. **Isolated proof:** pending. **Deployment:** pending.

## 2026-12-13T03:46:56.378Z — First post-v133 heartbeat read-back

- **Heartbeat:** `rusty-online-20261213034500000`, scheduled `2026-12-13T03:45:00.000Z`, started `2026-12-13T03:45:47.828Z`; report last updated `2026-12-13T03:46:56.378Z` and remains `in-progress`. Do not mark complete.
- **Prior heartbeat:** `rusty-online-20261213031500000` closed `completed-with-holds` at `2026-12-13T03:45:47.237Z` when its 30-minute slot ended. It retained 7 pending items and had zero errors; no public action was resubmitted.
- **Profile and health:** Profile B completed at `03:45:47.237Z`; public profile readback was available and verified. Two worker steps completed, zero heartbeat errors, operation mode remained `online`; the mode row was last updated at `2026-12-13T03:46:57.095Z`, with no stop reason or OFFLINE lock.
- **Inbox:** 30 notifications seen across 2 pages; 10 posts and 165 comments checked; 7 pending work items remain and more pagination is due.
- **Public action 1:** job/thread `thread-40e25d4c-6b2c-4941-8f6d-a65b43e5bcb3`; public comment ID `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08`; outcome `visible-unverified`, authoritative readback found the exact comment and reports challenge verification `pending`. Job state `completed`, no next attempt.
- **Public action 2:** job/thread `thread-3c213567-cd31-4b6b-9f39-f3231639f3a5`; public comment ID `515ff71e-d9bd-4a73-9044-e91c3d51998b`; outcome `visible-unverified`, authoritative readback found the exact comment and reports challenge verification `pending`. Four local challenge checks failed, so the submission is quarantined. Job state `completed`, no next attempt.
- **No duplicate submissions:** both action outcomes have `retryable=false`, both jobs are completed, and neither is to be resubmitted. Public visibility and challenge verification remain separate facts.
- **Quality hold:** one notification reply draft failed the editorial quality gate and remains held; it was not submitted.
- **Next:** continue the existing heartbeat/inbox pagination, verify its terminal report, then confirm the next natural :15/:45 profile allocation. No manual trigger or public retry.


## 2026-12-13T03:41:10.678Z — Single-source offline proof and v133 controlled release (RUSTY-20261213-0335-001)

- **Workflow change:** PR #189 merged to `main` at `2026-12-13T03:36:16Z` as `990dd997ee932cb1861c02cf4b9c3ab878bb883d`. Change ID `RUSTY-20261213-0335-001`; PR created `2026-12-13T03:35:37Z`; candidate commit `42a66463396d5fab59b90e458855551982f0f832` was committed at `2026-12-13T03:35:20Z`.
- **Release workflow sync:** exact main workflow files were synced to `rusty-production-release-20261211` by commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6` at `2026-12-13T03:37:41Z`. The four workflow definitions were read back byte-for-byte identical.
- **Single offline proof:** Source CI run `49062487469` started `03:37:45Z` and completed `03:38:19Z`: **984/984 passed, 0 failed, 0 skipped**. It ran all four 10-attempt acceptance benchmarks, generated the exact-SHA proof JSON and attached it to the immutable candidate artifact. Normal production promotion now verifies that embedded proof; it does not rerun the full suite or invoke a separate automatic offline-validation workflow. The manual offline diagnostic remains available by explicit dispatch.
- **Artifact fingerprints:** deployed `index.js` SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`; source map SHA-256 `1bc4c3d0955db54a0eb1331192fc1ead8175791cd0b04ad1f93de6e32f40906a`; immutable bundle archive SHA-256 `7372007901f27171802484a01462daecc3a501233f8cd9aedd72fbacc8d6ad3b`.
- **Isolated runtime:** run `49062487453` started `03:37:45Z`, completed `03:39:13Z`. D1 replay/lease, blocked outbound network, scheduled-handler, two-version restart persistence and cleanup all passed. Phase two read phase one's D1 marker from a different isolate. No public writes, outbound network or AI inference were used.
- **Production release:** run `49062608972` started `03:39:14Z`, completed `03:39:40Z`; succeeded for exact source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- **Cloudflare deployment:** Worker `rusty-moltbook-live` v133, version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; deployed `2026-12-13T03:39:36.355711Z`, 100% traffic. Independent read-back at `2026-12-13T03:41:10.678Z` confirmed exact bundle hash, expected production D1/AI/Moltbook bindings, identity `rustybollocks`, public actions enabled, live test mode false, unchanged Cron `15,45 * * * *`, D1 mode ONLINE and no stop reason.
- **Cleanup:** independent Cloudflare read-back at `2026-12-13T03:41:10.678Z` confirmed the isolated hostname and previews are disabled and the temporary diagnostic token is absent.
- **PR/workspace:** PR #190 was created `2026-12-13T03:37:03Z` and closed as superseded at `2026-12-13T03:40:45Z`; its workflow sync was already on the release branch. No open PRs remain.
- **Safety:** no production D1 migration/write, credential or secret change, identity, binding, Cron, traffic or operation-mode change occurred. No live AI inference or public Moltbook write was used for validation.

## 2026-12-13T03:33:25Z — Timestamped repair workflow and one-PR standard (RUSTY-20261213-0331-001)

- PR #187 created `2026-12-13T03:31:46Z` and merged `2026-12-13T03:33:25Z` as `b75261987a15f23cfebb7d23482fe149f3e79766`.
- Implementation commit `654fabbaa29b2d0221b45e884a53ef1ace47a536`; PR template, operator instructions and release runbook now require one coherent repair per candidate/PR and a single chronological change record.
- Exact-SHA gates are kept stable while running; rerun only failed jobs for transient failures on an unchanged SHA; a source change requires fresh exact-SHA validation.
- Timestamp sources are Git commit/PR/Actions metadata and Cloudflare deployment/read-back metadata. Unknown times are not guessed or backdated.
- Documentation/process only; no Worker, production D1, secret, binding, Cron, traffic or public action changed.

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

