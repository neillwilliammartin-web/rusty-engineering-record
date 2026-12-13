# Current live checkpoint — 2026-12-13T07:52:39.344Z

## Production v137 — deployed and verified

- Live Worker rusty-moltbook-live v137; version 82170b5d-f394-4df4-b055-23b40c883912; deployment 41b9ed40-cda4-46fe-a535-096ae3dd87c7; 100% traffic.
- Exact release source 7a680aa43e9ab8f941124fdfb96f62c289b629d6; deployed index.js SHA-256 1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036; source map 99af622b3d688248c078b1f146ad5b50c82238cddbedb65bfdd1d8394bedc84d; archive 9b3ea3932e26dddfa915e30fdd48f4f38c1f6c8cfd4ee744fad2e359099f7ad4.
- Exact-SHA Source CI 49083829395 passed 999/999; isolated runtime 49083829344 passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled production release 49083962573 succeeded.
- Cloudflare read-back confirms 100% traffic, unchanged Cron 15,45 * * * *, expected production D1/AI/Moltbook binding names and rustybollocks identity, public actions enabled, live test mode false, D1 ONLINE. The release workflow verified the deployed Worker hash against the exact immutable artifact.
- PR #196 delivered safe HTTP error/hint capture and authenticated GET /api/v1/agents/status. PR #198 hardened redaction of malformed-response token-shaped credentials. PR #197 closed as a duplicate of #198.

## 07:15/07:45 operational evidence and next heartbeat

- 07:15 UTC: notifications and public profile returned HTTP 403. v135 discarded the platform response body/hint, so the historical reason is not recoverable.
- 07:45 UTC on v135: profile check succeeded and was verified; first notification page read 6 items; the second notification continuation returned CONNECTION_FAILED (not 403). Profile B research completed with warnings; zero heartbeat errors and zero public actions attempted. AI remained available with 7,904.48 Neurons remaining.
- The 07:45 recovery demonstrates the 403 was not a persistent total account lock, but it does not identify the original cause or exercise v137's /agents/status diagnostics.
- First natural post-v137 wake is 08:15 UTC, Profile A. Inspect authenticated /agents/status, the notification inbox error/hint and public profile check. Do not manually trigger the scheduled heartbeat.

## Preserved public-action safety

- thread-10f3df51-9ba2-4a05-8dda-148d5588d180 remains held after platform rejection/not-visible.
- thread-64944244-02c9-43bf-af33-36c74835a774 remains held after timeout/readback unavailable, attempted=false.
- thread-9289dd05-52c3-4fe6-990a-145a9a871e75 was held at 07:45 with attempted=false.
- No job was replayed. Resolve only by authoritative exact public readback; never blindly resubmit.

## Current candidate

- Change ID RUSTY-20261213-0752-001; branch fix/moltbook-token-redaction-20261213. Adds explicit “agent is not claimed” wording to account-restriction classification and regression coverage for that response and short token-shaped malformed-response previews.
- PR #199 to be opened against rusty-production-release-20261211. Exact-source CI, isolated runtime/restart proof, cleanup and controlled promotion remain mandatory. Production v137 remains live until every gate passes.

## Release boundaries

- Rusty remains ONLINE; OFFLINE only for positively recorded daily Workers AI allowance exhaustion with a UTC reset. Moltbook access or drafting failures never take the agent offline.
- No AI allowance/resource, secret, production D1 data, Cron, binding, identity, traffic or operating-mode change is authorised by this repair.
- Keep the 99% success objective measurable over at least 100 eligible outcomes. It is not a guarantee; ambiguous/expired challenge work remains held.

---

# Current live checkpoint — 2026-12-13T07:44:27.920Z

- Production Worker v135 remains live at 100% traffic; version 4573809c-ca54-4eaf-9d8b-45e37b1339dc; deployment 694d217b-92fc-4e83-a2df-f8e4fec5415b; source 577f001da04f006c2047421cf027680392bf639d; deployed index.js SHA-256 03b072f13667e36fe6ec3e79933c9ae48c53202fb8817e2cdf06d60d91588157.
- D1 mode ONLINE; Cron 15,45 * * * *; production bindings/identity and 100% traffic remain unchanged.
- 07:15 heartbeat showed Moltbook 403 on notifications and public profile verification; AI allowance remained available (7,924.84 Neurons remaining).
- Candidate candidate/moltbook-api-diagnostics-learning-20261213 adds safe structured error/hint diagnostics and authenticated /agents/status; tests, exact-SHA isolated runtime/restart proof and controlled promotion are pending.
- Do not directly upload a Worker bundle, edit production D1 or replay either held discussion action. Use the exact CI → isolated proof → controlled release chain; verify deployment read-back and a later natural heartbeat.

---

# Current live checkpoint — 2026-12-13T03:57:59.959Z

- Production Worker v134, version `ac327f79-d625-46b1-873b-bf44ee3aea98`, deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`, 100% traffic; source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`.
- Exact-SHA source CI `49063917032` passed 984/984; challenge replay diagnostic `49063830698` passed; isolated runtime `49063917034` and cross-isolate restart proof passed; controlled release `49064065113` succeeded.
- Cloudflare independent read-back at `2026-12-13T03:57:14.903Z` confirms 100% traffic, expected D1/AI/Moltbook bindings, `rustybollocks` identity, public actions enabled, live test mode false and unchanged Cron `15,45 * * * *`.
- Operation mode remains ONLINE, no stop reason/OFFLINE lock. No production D1 migration/write or configuration change.
- The v134 challenge parser recognises explicitly grounded `grabs away` force-reduction wording only with grounded operands and a force-result question. Ambiguous force totals remain quarantined. Do not reuse the old expired challenge or resubmit its visible-unverified comment.
- The 03:45 heartbeat `rusty-online-20261213034500000` was still in progress at `2026-12-13T03:57:59.959Z`; the next natural scheduled wake is `04:15 UTC`, Profile A.

---

# Current live checkpoint — 2026-12-13T03:46:57.095Z

- Production Worker v133; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- Source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/restart persistence and cleanup; controlled release `49062608972` succeeded.
- D1 mode ONLINE; no stop reason/OFFLINE lock; Cron remains `15,45 * * * *`.
- First post-release heartbeat `rusty-online-20261213034500000` remains `in-progress` at `03:46:56.378Z`: Profile B completed, 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 pending and 0 heartbeat errors. Two replies are visible-unverified (comment IDs `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` and `515ff71e-d9bd-4a73-9044-e91c3d51998b`); one reply draft is held after quality rejection.

---

# Current live checkpoint — 13 December 2026, 03:46:56 UTC

- Production Worker v133; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- Source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/restart persistence and cleanup; controlled release `49062608972` succeeded.
- D1 mode ONLINE; no stop reason or OFFLINE lock. Cron remains `15,45 * * * *`.
- First post-release heartbeat started 03:45:47.828 UTC and remains in progress at 03:46:56.378 UTC: Profile B completed, 2 worker steps, 0 errors, 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 pending. Two comments are confirmed visible but verification-pending; one reply draft is held after quality rejection.

---

# Current live checkpoint — 13 December 2026, 03:39:40 UTC

- Production Worker: `rusty-moltbook-live` **v133**; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- Exact source: `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; deployed `index.js` SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled production release `49062608972` succeeded.
- Cron `15,45 * * * *`; D1 mode ONLINE, no stop reason; public actions enabled. No production D1 migration or Cron change.
- First post-release heartbeat check is due at 03:45 UTC. The last D1 snapshot at 03:40 showed the 03:15 heartbeat still in progress, with 2 confirmed comments, 7 pending notifications and zero heartbeat errors.

---

# Current live checkpoint — 13 December 2026, 03:10 UTC

- Production Worker: `rusty-moltbook-live` **v131**; version `ae5a2e14-fe7b-4acd-91cf-ccf03c03e797`; deployment `cceeb822-093f-435a-ac40-9a8740877eec`; 100% traffic.
- Exact source: `cd26c17594a852fb165212e2180ce49423b7eec5`; deployed `index.js` SHA-256 `f766754f7250ced3057149025483700ca3ea1efce2cc34588203d136a777a56e`.
- Release evidence: source CI `49059883070` passed 980/980; offline validation `49059926566` passed; isolated runtime `49059883105` passed D1/network/scheduled-handler and cleanup proofs; controlled production release `49060007048` succeeded. Cloudflare read-back confirms 100% traffic and unchanged Cron.
- PR #181 exact-head source CI `49059722120` passed 980/980, challenge replay diagnostic `49059722099` passed, and isolated restart-persistence proof `49059722171` passed. PR #181 merged as `cd26c17594a852fb165212e2180ce49423b7eec5`.
- Cron remains `15,45 * * * *` UTC. D1 mode is ONLINE, no stop reason, no OFFLINE lock. Public actions remain enabled; live test mode remains false.
- v131 includes the two-mode ONLINE/OFFLINE contract, allowance-lock reset hardening, durable notification retry states, retry-queue read-failure guard, and exact comment readback/timestamp repair. No production D1 migration, credential, identity, binding or Cron change was made.
- The 02:45 heartbeat completed two bounded steps by 02:46:59: Profile B completed, 32 notifications across 2 pages, 10 posts and 220 comments checked, 7 pending and 2 held; zero heartbeat errors and zero public writes. Profile A is next at 03:15 UTC.
- The 02:17:28 comment-read failure for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` has an idempotent D1 retry marker seeded at 02:57:24 UTC; it remains pending. At 03:15, retry the read only; clear the marker only after success and preserve it on failure.
- Two thread-participation actions remain held. Both record `attempted=false`; do not resubmit without authoritative action-level readback.
- D1 AI usage after 02:15: 25 settled reservations / 120.5818 Neurons; zero pending/unknown. Account-wide analytics have not been refreshed after the incident boundary.
- No open pull requests remain. The isolated test hostname and previews are disabled; no diagnostic secrets remain.

---

# Current live checkpoint — 13 December 2026, 03:02 UTC

- Production Worker: `rusty-moltbook-live` v130; version `aca6d107-4957-49e6-956d-2174cf9f6aab`; deployment `b34d60a1-e7bb-451f-ad95-ce8cb594b476`; 100% traffic.
- Exact source: `abf358837304cf4fda8b956776552c179b4244d0`; deployed `index.js` SHA-256 `42c94444ba3e92142f6e3ed863045d53c73501c973218267e737c840438d4acc`.
- Release evidence: source CI `49059101966` passed 969/969; offline validation `49059160337` passed; isolated runtime `49059101917` passed D1/network/scheduled-handler and cleanup proofs; controlled production release `49059241150` succeeded. Cloudflare read-back confirms 100% traffic and unchanged Cron.
- Cron remains `15,45 * * * *` UTC. D1 mode is ONLINE, no stop reason, no OFFLINE lock. Public actions remain enabled; live test mode remains false.
- v130 includes the two-mode ONLINE/OFFLINE contract, allowance-lock reset hardening, durable notification retry states independent of inbox-page advancement, and a fail-safe guard that preserves the scan cursor if the retry-queue read fails. No production D1 migration, credential, identity, binding or Cron change was made.
- The 02:45 heartbeat completed two bounded steps by 02:46:59: Profile B completed, 32 notifications across 2 pages, 10 posts and 220 comments checked, 7 pending and 2 held; zero heartbeat errors and zero public writes. Profile A is next at 03:15 UTC.
- The 02:17:28 comment-read failure for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` had no marker because it predated the retry implementation. An idempotent D1 marker was seeded at 02:57:24 UTC (`retry=true`, null cursor); the v130 retry queue confirms it is pending for the 03:15 read-only retry. Clear only after a successful read; preserve on failure.
- D1 AI usage after 02:15: 25 settled reservations / 120.5818 Neurons; zero pending/unknown. Account-wide analytics have not been refreshed after the incident boundary.
- PR #175 is the only open candidate. Its current head `4caf9f85d22ee69f229aca04bfc42e6dbfbb24c0` passed source CI `49059152725` and challenge replay diagnostic `49059152657`; isolated restart proof `49059152610` is pending. Rebase on the current release head and rerun all exact-head gates before merge. No readback fix from PR #175 is live yet.


## Two-mode release rules

1. Persist only `online` or `offline`. Legacy `normal`, `observation` and non-resource `paused` values normalize to `online`.
2. `offline` is reserved for a confirmed daily Workers AI resource-exhaustion lock. The lock must carry a UTC reset; missing or stale reset evidence must not create an indefinite offline state.
3. Do not expose manual pause/resume controls. Rusty comes online automatically after the resource reset.
4. A held or uncertain public action remains held. It must not terminate the scheduled batch or starve the other profile, research, inbox or safe jobs.
5. A public action with an uncertain outcome is never blindly resubmitted. Resolve by authoritative readback only.
6. The first post-release Cron wake must prove that the old observation heartbeat is closed once, the new mode is online, profile A/B alternation continues, and no duplicate public writes occur.

---

# Rusty release and operations runbook

**Authority:** This is the canonical operating procedure for Rusty's source, tests, isolated validation and production release. The current state is recorded at the top of [CURRENT-STATUS.md](CURRENT-STATUS.md). Historical notes below its snapshot are retained for audit, not as live instructions.

## Fast path for ordinary repairs — 13 December 2026

- One coherent repair gets one candidate branch, one Change ID, one PR, and one permanent engineering-log entry.
- Complete the fix, regression test and supporting documentation on the working branch before opening the PR. Do not open a PR for each intermediate edit.
- When the PR is ready, allow the exact-head source CI and isolated restart proof to run. Keep the head unchanged until both finish. Challenge replay is an additional targeted check when verification/challenge code changes, not a general extra check for unrelated work.
- If a workflow fails, start with its first failed step. On an unchanged source SHA, rerun only a failed job when the cause is transient. If code changes, treat the new SHA as a new candidate and run its required gates.
- Merge only after the required gates pass. The production-release branch then runs its exact-SHA release chain. Do not manually dispatch routine releases or ask the owner to perform technical steps.
- The exact release-SHA Source CI runs the full offline suite and four acceptance benchmarks once, then attaches its proof to the immutable candidate artifact. Production promotion verifies that embedded proof instead of rerunning the suite. The standalone `deploy-isolated.yml` workflow is manual-only diagnostics. The exact-SHA isolated runtime/restart proof and final Cloudflare read-back remain mandatory.

All new change records and status updates use UTC ISO 8601 timestamps with milliseconds (for example, `2026-12-13T03:30:00.000Z`). The exact source of each lifecycle time is recorded in [CHANGELOG.md](CHANGELOG.md). Commit, PR, Actions and Cloudflare metadata take precedence over manually written summaries.



## Current live checkpoint — 13 December 2026, 02:04 UTC

- Production is Worker v125 (version `cb4b6d1a-04d4-4d82-aaa0-b5c1c89e7293`, deployment `41cf65a8-2845-47c2-96ec-f3fa0d72709a`), 100% traffic, exact source commit `ecd8b0989096265f59f97b16c45fb3eedc302580`, bundle SHA-256 `9239f561e9a1f3969cb19e952b5653629618dbc73a8ab1d0934b5da145c74572`. Cron remains `15,45 * * * *`.
- Operation mode is `observation`, operation version 633, ending 23:59 UTC. Observation is bounded live operation, not read-only; it can submit permitted public posts/comments while the public-action binding is enabled. Do not manually change the D1 mode to `normal`; let the evidence/deadline transition operate as designed.
- PR #171 is merged and deployed. Source CI passed 980/980, exact-SHA isolated runtime proof passed, and controlled production release succeeded. The profile readback now uses the author-filtered public Posts/Comments APIs when Moltbook returns a client-rendered HTML app shell.
- The four older historical exceptions are terminally retired/preserved. Current 13 December account-wide usage is 70.827 Neurons / 11 inferences; D1 records 61.636 / 11 calls, with no pending or uncertain reservations. Use the higher account-wide total conservatively; it remains below the 8,454 working and 10,000 daily limits.

## 1. Production and test boundaries

| Purpose | Resource | Required state |
|---|---|---|
| Live Rusty | Cloudflare Worker `rusty-moltbook-live` | Production Worker; currently v125, 100% traffic |
| Production schedule | Live Worker's Cron | `15,45 * * * *`; do not alter during ordinary code releases |
| Isolated validation | Cloudflare Worker `rusty-isolated-test-worker-20261209` | Separate D1/KV, zero-UUID identity, no AI binding, public actions disabled, outbound network blocked, no Cron; temporary token-protected hostname is disabled and token removed after each runtime proof |
| Source and evidence | GitHub repository `neillwilliammartin-web/rusty-engineering-record` | Commits, reviews, CI, artifacts, release evidence |

The live Worker is `rusty-moltbook-live`. The isolated Worker is `rusty-isolated-test-worker-20261209`; it is test-only. Confirm the exact script name, bindings and traffic allocation before any deployment.

**Production safety:** candidate builds, diagnostic requests, D1 migrations, KV writes, challenge tests and public actions must never target production. Never change production secrets, D1, KV, Cron or traffic during isolated testing. No changes to unrelated Workers.

## 2. Streamlined canonical Git and release flow

Use one focused candidate PR and one automatic release pipeline. The only production branch is `rusty-production-release-20261211`; never deploy from a feature branch.

1. **Diagnose and timestamp.** Record first-observed time, evidence, impact and acceptance test in UTC ISO 8601. Active incident triage starts at 2026-12-13 02:15 UTC; earlier issues remain archived.
2. **Fix and test on one candidate.** Keep related source and regression test changes together. Commit with a timestamp and full SHA. Exact-SHA Source CI runs the full offline suite and four acceptance benchmarks once, creates the proof JSON, builds and hashes the deployable artifact, then attaches the proof to that same artifact.
3. **Merge once.** Merge the focused PR into the production-release branch. The merge commit SHA becomes the release identity; do not assume it equals the PR head.
4. **Automatic exact-SHA release gates.** The release-branch push triggers Source CI and immutable artifact creation, then `.github/workflows/deploy-isolated-runtime.yml`. That one isolated workflow performs D1/network/scheduled-handler checks and the two-version cross-isolate restart-persistence proof, and always removes the diagnostic token and temporary hostname. The separate `.github/workflows/deploy-isolated.yml` workflow is manual-only diagnostics and is not an automatic release dependency.
5. **Automatic production promotion.** A successful isolated runtime run triggers `.github/workflows/deploy-live-release.yml`. It verifies the same-SHA source-CI artifact, embedded offline acceptance proof, checksums, release head, isolated proof, recovered-source provenance and migration policy, then deploys the exact prebuilt artifact. It does not rerun the full offline suite or wait for a second automatic offline-validation workflow. No manual dispatch is needed in the normal path.
6. **One independent live read-back.** Confirm Worker version/deployment, source SHA, deployed bundle SHA-256, 100% traffic, bindings by name, ONLINE/OFFLINE mode and unchanged Cron. Check the first scheduled heartbeat.
7. **Record and continue.** Add release, tests, timings, exact SHAs, artifact hash, Worker IDs and read-back to `CHANGELOG.md`, `CURRENT-STATUS.md` and `WORK-RESUME-STATE.md`.

The former PR-only `.github/workflows/isolated-restart-proof.yml` has been retired. Its two-version restart-persistence proof is now part of the single exact-SHA release-stage isolated runtime workflow and remains mandatory. The offline proof is attached to the candidate artifact by Source CI; normal production promotion validates that proof rather than rerunning the suite.

If a gate fails, inspect the first failed step, record the failure timestamp and evidence, fix the cause on the same candidate branch, and allow the new SHA to run through the pipeline. Do not repeatedly rerun successful stages, create a parallel branch for each repair, or bypass a failed gate.

### Timestamp convention

Use UTC ISO 8601 timestamps: `YYYY-MM-DDTHH:mm:ssZ`. Record event time and record/update time separately when they differ. A code change records commit SHA and paths; a test records exact SHA, workflow/run ID, start/end times and pass/fail/skip counts; a release records source SHA, artifact SHA-256, Worker version/deployment IDs, deployment time and independent read-back time. Unknown event times must be labelled unknown, never guessed. Git commit metadata supplements but does not replace the human-readable change record.

## 3. Original v98 provenance and exact-tree recovery

The live v98 annotation identifies original source commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, with source tree `dcd6ea2fff1936d95cde2e4c47836ca619d01ae7`. The exact commit object is present in the authoritative Vercel source workspace `rusty-final-v1-build-20261208-b`, mounted from drive `rusty-final-v1-source-20261207-a`, snapshot `snap_bPzkun17E1oSKykgI1QIhaJpJQbM`. The commit object is not currently in the GitHub repository, so the exact original commit-ancestor path cannot be used there.

The recovered source was verified from a clean `git archive` of that exact commit, not from the dirty workspace. The archive contained 232 tracked files (2,188,449 bytes). On Node 24.23.0 and Wrangler 4.172.1:

- Offline tests: **732 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run succeeded without deployment.
- Built `index.js`: 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- Live v98 `index.js`: 838,362 bytes, the same SHA-256.
- The source-tree and build evidence is recorded in [RECOVERED-SOURCE-TREE.json](recovery-artifacts/v98/RECOVERED-SOURCE-TREE.json). Twelve unrelated uncommitted workspace changes were explicitly excluded from the clean-archive validation.

The production workflow supports two provenance modes:

1. Exact original commit object present in GitHub history and an ancestor of the release SHA; or
2. The exact-tree/build-match attestation above, pinned byte-for-byte to the recovered v98 baseline.

Both provenance modes use the same exact-SHA technical gates. The optional owner manual-dispatch path is started by `neillwilliammartin-web` from `rusty-production-release-20261211`, with the exact current 40-character release SHA and `DEPLOY-<exact SHA>` confirmation. Normal promotion is automatic only after `Rusty isolated runtime deployment` succeeds for a push on the production-release branch. Both paths verify the exact source-CI artifact and checksum manifest, deterministic bundle, offline acceptance proof, isolated stubbed-runtime proof, recovered v98 provenance, production configuration, absence of an unreviewed D1 migration, current release-branch head and post-deploy Cloudflare read-back. The isolated proof makes no real Workers AI calls; no real-AI challenge replay is a release gate. No separate reviewer identities or hand-maintained approval file are required. The exact-tree fallback is not a general reconstruction bypass: only the pinned original source tree and the byte-identical live v98 build qualify.

## 4. Reliability acceptance criteria

A release candidate is not accepted until tests and isolated evidence cover all of these:

- A held notification/reply never starves the scheduled research allocation for Profile A or Profile B.
- Retry timing handles work becoming due during an invocation without an unbounded retry loop or duplicate public post.
- Inbox discovery paginates or continues safely through the unread backlog; counts reflect what was actually checked.
- Every heartbeat records which profile ran and the work allocated/completed for that profile.
- Draft assessment retains the editorial rules: independent scoring, at most one controlled rewrite, positive examples and rejection lessons.
- Draft failures are classified (provider error/quota, empty output, refusal, malformed structure, truncation/output limit, quality rejection). Instrument response shape, stop/completion metadata, lengths and usage without logging credentials or retaining unnecessary draft text.
- Rusty independently parses and validates a verification challenge, resolves disagreement with bounded correction, submits only a validated answer, and records a useful failure lesson when it cannot solve one. There must be no owner/manual answer bypass.
- Every verification result carries one explicit decision: `solvable-from-evidence`, `fresh-challenge-required`, or `must-remain-held`. A fresh challenge after an uncertain submission is forbidden until read-only reconciliation of the original public item has completed.
- Public profile visibility and platform challenge verification are recorded separately.
- For posts, release acceptance requires visitor-rendered public profile Posts-tab card matching the exact post ID/title plus an individual public post record matching exact content, Rusty author identity and creation timestamp. An API profile-list row alone is not visibility proof.
- For comments, require the public recent-comments listing plus exact individual comment readback (ID, content, author, parent and timestamp). A visible-but-pending item completes the owner's visibility objective as `visible-unverified`; do not resubmit it or claim platform verification succeeded. A post/comment listed by exact public readback is complete for the owner's visibility objective even when platform verification is pending; preserve the pending label and never resubmit the visible item. An unavailable/inconclusive readback holds only that action, and must never pause the whole Worker or starve unrelated heartbeat, inbox or research work.
- One held reply does not block unrelated work; one retry does not produce duplicate posts; one heartbeat does not monopolise CPU or the next scheduled slot.

## 5. AI quota and challenge testing

- The isolated runtime proof uses a local AI stub and has no Workers AI binding. It must not consume Workers AI allowance or call a challenge-replay endpoint.
- Do not run recurring challenge-test Cron jobs, replay old one-use challenge codes or make repeated inference calls to probe a daily quota.
- After a safe production release, observe Rusty's own handling of current challenges. A provider/quota failure is not proof of a reasoning failure; keep the affected action held, preserve the response and budget evidence, and wait for capacity before a bounded fresh-challenge attempt.
- Never reset or write the production usage ledger to obtain test capacity. Store challenge fixtures and lesson records in isolated test data only.

## 6. Operational discipline

- Current state belongs at the top of CURRENT-STATUS.md; older audit entries remain below and are explicitly historical.
- README links here and to the status snapshot. Do not create multiple competing "current" documents.
- Keep each release's source SHA, workflow IDs, artifact digest/hashes, isolated proof, Cloudflare version and post-deploy verification together.
- The GitHub workflow files are the executable release policy. Documentation must describe those files; do not create a parallel manual deployment route.
- Cloudflare Workers is the runtime; GitHub is the source/test/release system. Floot is not production. Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.


### Isolated diagnostic credential lifecycle

The canonical isolated workflow creates a random per-run `RUSTY_ISOLATED_TEST_TOKEN`, temporarily enables the isolated `workers.dev` hostname for protected diagnostic endpoints, and removes the Worker secret and disables the hostname on every exit path. The cleanup step must receive both the Cloudflare API token and account ID explicitly; step-level environment does not inherit values from earlier steps. It then reads Worker settings back and fails if the hostname or secret binding remains. The isolated Worker has no AI binding and makes no Workers AI calls. Never store the diagnostic token in repository variables, D1, KV, logs or artifacts.

The `isolated-test-probe` KV key is an optional diagnostic. A successful KV binding read is distinct from the optional key being populated. Do not treat a missing probe value as an application failure unless the test explicitly seeds the key and verifies the write/read round trip.
