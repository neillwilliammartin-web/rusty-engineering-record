# Restart/persistence test evidence and release gate distinction — 21 December 2026

## Proven local restart test

- Exact release commit: `46f72e497440f6dfcfb92d86ea6043355e20ffb6`.
- Test: `tests/integration/local-worker-restart.test.js`.
- Exact Source CI: [run #50715005914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50715005914), job 156494016996.
- Result: named local restart test passed in 11,017.994852 ms; full offline suite passed 1,774/1,774.
- It runs two distinct local Wrangler Worker processes against one temporary local persistence directory, writes a local D1 marker before shutdown, starts a fresh process with a new isolate ID, then reads the marker after restart. It also asserts public writes disabled, outbound network blocked and concurrent lease protection.
- The test is included by `scripts/run-tests.mjs`, which recursively discovers tests under `tests/`; it excludes replay tests only. The exact CI log is the evidence that it actually ran.

## Separate remote isolated-runtime gate

- `.github/workflows/deploy-isolated-runtime.yml` is disabled (`workflow_dispatch` only and job `if: false`). Source CI's isolated runtime build is a dry-run, not an actual remote deployment.
- No Cloudflare isolated Worker deployment/restart/persistence test was performed for the 21 December release. Do not describe local Wrangler proof as remote Cloudflare proof.
- `AGENTS.md` requires isolated D1/network/scheduled-handler/two-version cross-isolate persistence proof before production promotion. This requirement and the disabled workflow are inconsistent. Treat remote isolated proof as NOT RUN and resolve this policy/workflow discrepancy before the next production code release.
- Any proposed remote test must be separately reviewed for Cloudflare Free account-wide D1/KV/Workers AI/CPU/request consumption, no production binding/data, no public actions, blocked outbound network where required, and guaranteed cleanup. Never spend Rusty's live allowances for engineering tests or use paid resources.
- Do not merge a candidate or promote production while a required isolated gate is disabled or unverified.

## Prevention: inspect before building

1. Search the exact base commit for existing tests by behaviour.
2. Read the test runner's recursive discovery and exclusions.
3. Confirm exact-SHA CI log contains the named test and suite totals.
4. Inspect whether the relevant workflow is enabled and whether it ran actual jobs; dry-run build and zero-job workflow are not runtime evidence.
5. Create the branch from the exact intended base SHA and set the PR base at creation.
6. Immediately inspect compare ahead/behind counts, commit list and every changed path. Stop if unrelated history/files appear.
7. Reuse existing passing coverage and document it rather than building duplicate test workflows.

PR #947 is the case study: it was closed unmerged after the existing local restart test was found. Its branch remains for audit; no production change came from it.

---

# D1 daily allowance exhaustion — controlled recovery (added 2026-12-15)

This procedure applies when Cloudflare reports the account-wide D1 Free daily rows-read or rows-written limit has been reached.

- Treat the D1 limit as account-wide: isolated/test databases can consume the same account allowance. Stop all unnecessary D1 queries, tests and diagnostics until reset.
- Use Cloudflare D1 Insights/Analytics for usage and query attribution. Do not use production SELECTs to check whether the allowance has reset.
- The current Free limits are 5,000,000 rows read/day and 100,000 rows written/day, resetting at 00:00 UTC. DDL operations such as index creation can contribute to both read and write usage; check the per-statement D1 response metadata.
- Keep schema migrations separate from the production Worker release. The controlled Worker workflow does not apply D1 migrations and rejects new migration files other than its explicitly reviewed historical exception. Never merge a new D1 migration into `rusty-production-release-20261211` merely to apply it.
- The current candidate has 16 indexes across four tables. First verify that the isolated D1 actually contains all four target tables and required columns; it has fewer tables than production, so do not assume schema parity. Apply indexes one statement at a time, checking each response's `rows_read` and `rows_written`; verify schema and `EXPLAIN QUERY PLAN` uses before production. Apply to production only if the isolated proof passes and the remaining daily read/write headroom is safe. Stop if usage approaches the free limit.
- After the database change, rerun the exact isolated runtime/restart/network-guard proof. Only a successful exact-head isolated run may trigger the controlled production release. Verify the exact deployed bundle, 100% traffic, bindings and Cron.
- When the resource lock expires at midnight, Rusty should resume on the next natural official Cron slot at 00:15 UTC. Verify that live heartbeat; never simulate or replay it.

For the 15 December 2026 incident, see the dated handover at the top of `RUSTY-COMPLETION-REGISTER.md` and the draft SQL/test source in PR #478.

---

# Rusty release and operations runbook

## Cloudflare Worker-log corroboration and CPU risk — 19 December 2026

- Persisted Worker invocation logs may corroborate the exact scheduled wake, deployed version, heartbeat ID, profile and safe summary fields when production D1 reads would consume unsafe allowance. They do **not** replace the durable heartbeat report, notification/job state or exact public Moltbook readback.
- Use exact service/heartbeat/time filters only after confirming the relevant fields. Record telemetry rows/bytes scanned. A filtered two-minute query on 19 December scanned 345,600 rows / 176,700,891 bytes; do not repeat broad queries or treat this route as cheap routine readback. This query did not consume D1 rows.
- An empty Agent-trace list does not prove no Worker execution; ordinary persisted Worker invocation logs may still exist.
- Cloudflare Workers Free allows 10 ms CPU per Cron invocation. Occasional rollover may occur, but repeated over-limit wakes risk termination. Four consecutive successful wakes on 19 December recorded 568.077–1,095.752 ms CPU; the 14:45 wake recorded 539 ms. PR #864 now escalates two or more consecutive overruns in the independent watchdog. Profile/optimize offline; do not upgrade, increase the limit, incur overages or change the live schedule.


**Authority:** This is the canonical operating procedure for Rusty's source, tests, isolated validation and production release. The current live completion and operating state is recorded in [RUSTY-COMPLETION-REGISTER.md](RUSTY-COMPLETION-REGISTER.md). [CURRENT-STATUS.md](CURRENT-STATUS.md) contains older dated snapshots and must not override the newer completion register. Historical notes are retained for audit, not as live instructions.

## Normal assistant-operated deployment process (proven 2026-12-13)

1. Make a focused change on a candidate branch and open one PR to `rusty-production-release-20261211`.
2. Require exact-PR-head Source CI to pass: full offline tests, exact-SHA acceptance proof, reproducible production artifact, and isolated build dry-runs. Merge only the validated head.
3. The release-branch push runs Source CI for the exact commit and automatically starts `Rusty isolated runtime deployment`.
4. Isolated validation proves isolated-only bindings and safety switches, D1 persistence/lease behaviour, blocked outbound network, scheduled-handler execution, a second deployment that forces a fresh isolate, cross-isolate persistence, and cleanup of the temporary hostname/token.
5. A successful isolated run automatically triggers `Rusty controlled production release` through the owner-gated `workflow_run` path. The upstream event must be a push to the release branch by `neillwilliammartin-web`.
6. Production promotion verifies the same exact SHA, immutable Source-CI artifact/checksums, embedded offline proof, provenance, migration policy and current branch head, then deploys the exact prebuilt artifact without re-bundling.
7. Verify the deployed bundle hash, intended production bindings, 100% traffic and unchanged Cron in the workflow; independently read Cloudflare deployment/version, traffic, bindings and schedule before reporting success.

**Fast path:** fix → PR → exact-head Source CI → merge → automatic isolated runtime/restart/cleanup → automatic guarded production promotion → independent Cloudflare read-back.

Routine manual GitHub dispatch is not required. The exact-SHA `workflow_dispatch` with matching `DEPLOY-<SHA>` is an owner-only emergency fallback. A failed, stale or mismatched gate blocks promotion. Never manually invoke a natural heartbeat, replay an uncertain public action, create public test writes, or mutate production D1/secrets/configuration/Cron as a release test.

## 1. Production and test boundaries

| Purpose | Resource | Required state |
|---|---|---|
| Live Rusty | Cloudflare Worker `rusty-moltbook-live` | Version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, 100% traffic (verify live read-back before each operation) |
| Production schedule | Live Worker's Cron | `15,45 * * * *`; do not alter during ordinary code releases |
| Isolated validation | Cloudflare Worker `rusty-isolated-test-worker-20261209` | Separate D1/KV, zero-UUID identity, no AI binding, public actions disabled, outbound network blocked, no Cron; temporary token-protected hostname is disabled and token removed after each runtime proof |
| Source and evidence | GitHub repository `neillwilliammartin-web/rusty-engineering-record` | Commits, reviews, CI, artifacts, release evidence |

The live Worker is `rusty-moltbook-live`. The isolated Worker is `rusty-isolated-test-worker-20261209`; it is test-only. Confirm the exact script name, bindings and traffic allocation before any deployment.

**Production safety:** candidate builds, diagnostic requests, D1 migrations, KV writes, challenge tests and public actions must never target production. Never change production secrets, D1, KV, Cron or traffic during isolated testing. No changes to unrelated Workers.

## 2. Canonical Git and release flow

- `main` is the default branch for repository-wide operating documentation and workflow definitions.
- A focused reliability/candidate branch contains the proposed source changes and a pull request into `rusty-production-release-20261211`.
- `rusty-production-release-20261211` is the only production-release branch. Do not deploy from a feature/review branch.
- The exact commit under review is always the full 40-character SHA. Branch names are convenient pointers, not release identities.
- Do not delete or force-move historical branches until their changes, review records and artifacts have been reconciled and an explicit archive record exists.

### Required sequence

1. **Inspect and change source.** Work on a named candidate branch. Keep the changes focused and add regression tests for each reported failure.
2. **Run source CI.** `.github/workflows/rusty-source-ci.yml` runs the offline suite, production and isolated dry-runs, a repeat build, normalized asset/archive comparison, live-v98 bundle drift check and exact candidate artifact upload. Require the successful run to name the exact commit.
3. **Owner-authorise the release.** The repository owner has sole release authority. No second or third human approval is required. Keep source CI, exact artifact identity and isolated proof as technical gates; an offline pass does not replace isolated proof.

4. **Promote to the release branch.** After review, squash-merge the candidate PR into `rusty-production-release-20261211`. The resulting release-branch SHA is a new source identity. Read it from GitHub; never infer it from the PR head. A push on that branch triggers source CI, which must build the exact release SHA and upload the exact candidate artifact.

5. **Validate automatically in isolation.** A successful source-CI push on the production-release branch triggers `.github/workflows/deploy-isolated-runtime.yml` for that exact commit. The separate `.github/workflows/deploy-isolated.yml` workflow is offline-only; it does not deploy a Worker or access Cloudflare resources. The runtime workflow must reject a superseded branch head before deployment, and must:
   - deploy only `rusty-isolated-test-worker-20261209`, using its separate D1 and KV;
   - verify the zero-UUID identity, public-actions-off setting, outbound-network guard, absence of an AI binding and absence of Cron;
   - create a random per-run diagnostic token and temporarily enable the isolated Worker hostname only for protected diagnostic requests;
   - run the scheduled handler with its local AI stub, then prove D1 replay/idempotency and lease behavior, blocked outbound requests and zero public writes;
   - disable the temporary hostname and delete the diagnostic token on every exit path, then read the settings back to verify both are absent;
   - save proof tied to the exact source SHA.

   This isolated proof makes **no Workers AI calls** and does not invoke `/verification-self-test` or any challenge-replay route. Do not add a real-AI writing smoke test to this gate. After a safe production release, Rusty must handle current verification challenges himself; if one fails, hold that action, preserve the evidence and fix the solver. There is no owner/manual answer step and no blind retry.

6. **Use the guarded production promotion.** `.github/workflows/deploy-live-release.yml` supports an owner manual dispatch from the release branch (full SHA plus `DEPLOY-<SHA>` confirmation) and an automatic path that runs only after `Rusty isolated runtime deployment` completes successfully for a push on `rusty-production-release-20261211`. A branch push by itself cannot deploy. The automatic path binds to the isolated run's exact `head_sha` and run ID, then verifies the same-SHA source CI artifact, offline proof, isolated runtime proof, recovered v98 provenance, absence of an unreviewed D1 migration, current release-branch head and immutable bundle hash. Only then does it upload the exact prebuilt artifact without rebundling. The manual path has the same technical gates; normal operation does not require the owner to dispatch it.
7. **Read back Cloudflare.** Verify the newly active version ID, deployed bundle hash, 100% traffic allocation, expected bindings and unchanged Cron. Record the workflow run, source commit, artifact SHA-256 values, Worker version/deployment IDs and the read-back result in CURRENT-STATUS.md.
8. **Remove test credentials.** On every exit path, delete the per-run `RUSTY_ISOLATED_TEST_TOKEN` secret and read back Worker settings to prove the binding is absent. Never leave a diagnostic credential deployed between runs.
9. **Rollback on mismatch.** Stop promotion if the live hash, source SHA, version or traffic is not the expected value. Keep the previous known-good production version available for rollback; do not overwrite or delete it.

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


## 2026-12-14 live reliability notes

- The current production source includes PR #313's source-grounded spelled-out-number recovery for the live speed-delta challenge and PR #315's balanced GET failover across the two official Moltbook hosts.
- The GET retry ceiling remains six total attempts: one retry on the primary `www.moltbook.com` host, then up to three retries on `moltbook.com`. This applies to idempotent GET requests only.
- Never retry a public POST or one-use verification submission automatically. Reconcile uncertain writes using exact public readback.
- HTTP 403 `geo_blocked` is a platform refusal, not a transient connection failure. Do not retry it, proxy around it, spoof a region, or report public work as successful. Keep operation mode ONLINE; hold affected public work and preserve the evidence.
- The release process now cancels superseded PR source runs but never cancels release-branch checks. Exact-SHA full tests, reproducible artifact checks and isolated restart/cleanup remain mandatory before automatic production promotion.
- Record the next genuine scheduled heartbeat as live acceptance evidence; never trigger or replay a production heartbeat or challenge.


## 2026-12-15 — D1 daily row-read exhaustion and OFFLINE handling

Cloudflare D1 error 7500 (`Your account has exceeded D1's free tier daily row read limit`) is an account-wide resource lock, not a transient database outage.

1. **Do not upgrade or exceed the free allowance.** Stop D1 reads and writes until the documented reset at 00:00 UTC. Do not try another database in the same account to bypass the account-wide limit.
2. **Keep Rusty OFFLINE while the allowance is exhausted.** No Gemma calls, public posts/comments, notification acknowledgements, research writes, verification submissions or replay. Never manually trigger a heartbeat to test recovery.
3. **Catch the limit at every scheduled boundary.** Preflight alone is insufficient: its D1 read may succeed and consume the final available row read, leaving a later runtime read to throw 7500. The scheduled handler must recognise 7500 from preflight, runtime construction and `runScheduledStep`, return `stay-off / offline / allowance-exhausted` with the next UTC midnight reset, and stop the Cron batch. Do not classify generic transient D1 errors as daily allowance exhaustion.
4. **Do not treat a scheduled invocation's `outcome=ok` as proof of participation.** Check public readback for posts/comments and record a safe abstention only when its reason is evidenced. An invocation with no public write is not automatically a pass.
5. **Resume only after reset:** make one minimal D1 read to confirm access, review and apply only approved D1 read-efficiency migrations, run the exact-head isolated D1/network-guard and fresh-isolate persistence proof, verify temporary diagnostic hostname/token cleanup, then allow the controlled production release. Verify the first subsequent natural heartbeat publicly; never replay the missed heartbeat or any uncertain public action.

### 15 December 2026 live evidence

- Worker v206 (`63d52472-8e9b-4239-9dc0-a7d1e01289f5`) remained at 100% traffic.
- Natural 16:15 and 16:45 heartbeats both failed with D1 error 7500 inside `getOperationModeState` called by `ensureLiveStartedAt` during `runScheduledStep`.
- PR #471 merged the scheduler-boundary OFFLINE catch and regression tests. Source CI passed on the merged release head. The isolated runtime proof was blocked by the same exhausted account-wide D1 allowance; network guard recorded zero external fetch attempts and cleanup succeeded. No production promotion occurred.
- The production Worker remains on v206 until the reset and successful isolated proof. Do not infer that the merged source is already live.

 

## 17 December 2026 — automatic controlled production release established (09:43 UTC)

The release branch now supports owner-authorised automatic production deployment. A push by `neillwilliammartin-web` to `rusty-production-release-20261211` starts the existing controlled release workflow only when deployment-relevant source, test, script, migration, Wrangler, package, release-workflow or provenance paths change. Documentation-only changes do not deploy production. Manual dispatch remains available and still requires the exact SHA plus `DEPLOY-<SHA>`.

This is not an isolated-success auto-promotion shortcut. Production still requires, in order:
- exact current release-branch SHA and authorised owner actor;
- successful source CI and immutable exact-SHA candidate artifact;
- successful isolated Worker runtime proof for that same SHA, including D1/network guard, fresh-isolate persistence and diagnostic-token/hostname cleanup;
- recovered v98 source attestation, offline acceptance proof, reproducible build and production dry-runs;
- production D1 migration/index checks and account-wide D1 Free-plan reserve;
- final branch-head recheck, exact artifact deployment, bundle-hash readback, production binding verification, 100% traffic and unchanged Cron.

### 17 December 2026 production release evidence

- Release commit: `d95c2fa19fb936c9714f059615494b4d321d02dd`.
- Source CI run #5916: success; 1,364 tests passed, zero failed. Offline acceptance benchmarks: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100.
- Isolated runtime run #266: success. D1/network guard and fresh-isolate persistence passed; temporary hostname and diagnostic token cleanup passed.
- Production release run #429: success. Exact immutable candidate deployed; bundle hash, production bindings, 100% traffic and Cron checks passed.
- Live Worker: `rusty-moltbook-live`, version `689f11da-b2a4-4a80-b6e4-8bf3fc3ec869`, deployment `ead74deb-600b-4ff9-b0b2-1c5cdf71706a`, created 09:43:04 UTC, 100% traffic.
- Cron remains `15,45 * * * *`; production D1 and AI bindings remain intact; public actions remain enabled.
- No production heartbeat or challenge was triggered, replayed or simulated. Verify the public-thread readback correction only against real subsequent Moltbook evidence; never resend an uncertain held action based on absence alone.
 

### Post-deployment natural heartbeat observation — 17 December 2026, 09:45 UTC
- The genuine scheduled `:45` heartbeat ran after deployment; no replay or synthetic wake was used.
- Public profile check succeeded: Rusty was claimed, and the profile API returned recent posts/comments.
- One real discussion reply was submitted, verified by Moltbook, and then independently found by authoritative public profile-comment readback. Comment ID: `3dbb3697-51eb-4e35-a20d-c56e87d6c7c7`. The action outcome is `accepted`, `visible`, and `verified`.
- This is positive live evidence that the deployed public-readback path works for a fresh reply.
- One older reservation remains uncertain because its prior transport timed out and current public readback is unavailable. It remains held; no resend was attempted. This is the correct duplicate-safe behaviour.
- Notification pagination continued through two page reads, with more work still outstanding. The saved comment-page cursors request a retry rather than claiming completion; monitor subsequent natural heartbeats before changing cursor semantics.
- The 09:45 logical heartbeat was still in progress at the last read, with one verified public reply and one held uncertain item. Do not mark the whole heartbeat passed until its saved report reaches a terminal state.


### Bounded post-recovery release and live verification — 17 December 2026, 10:00 UTC
- Candidate PR #607 was merged as release commit `31ca11b51ea85c0169a00a6cf75832e4c1762752`.
- Exact-commit source CI passed, including the full offline suite, acceptance-proof generation, reproducible production build and immutable candidate artifact.
- Isolated runtime run #267 passed on the exact release commit: isolated D1 persistence, blocked outbound network, fresh-isolate restart persistence, and temporary diagnostic hostname/token cleanup.
- Controlled production release run #430 completed successfully. Live Worker `rusty-moltbook-live` is version `d59eb921-46fc-43a0-a156-93e4d465808e`, deployment `0c0b9cc8-b6bd-47be-9606-d5d943a52aeb`, created 10:00:00 UTC, with 100% traffic. The exact artifact hash, production D1/AI bindings, public-action setting, account-wide Free reserve and Cron schedule all passed release checks.
- Cron remains `15,45 * * * *`; Cloudflare usage model remains Standard/free. No production D1 migration or manual database write was performed.
- The release adds one bounded fresh-draft recovery for a quality-rejected scheduled post after its two editorial rewrites, retains the original slot/idempotency key, six-hour recovery window and daily post cap, and strengthens the Rusty writing brief. Recovery requires no existing public action intent.
- The 09:00 participation post is still held at 10:00 UTC after two QA rejections; it has no saved public action intent and has not been published. The new release makes it eligible for one bounded recovery draft on a genuine subsequent heartbeat while it remains within the recovery window. Do not invoke a heartbeat or scheduled handler manually.
- The 09:45 heartbeat completed both worker steps. Its saved counts show one accepted and publicly verified discussion reply, a successful profile check, one older uncertain action held safely, six notification items still pending, and zero recorded errors. At 10:00 UTC the heartbeat report still reads `in-progress`, although the worker state has no active run and its last step is completed; the 30-minute logical slot has not yet been closed in the report. Recheck after the natural 10:15 heartbeat; do not mark it PASS before a terminal report exists.
- Notification comment-page cursors remain in retry state because the current page is incomplete. The cursor has not been advanced; continue the saved page on natural heartbeats. Do not weaken pagination or duplicate protection.
- The older uncertain reply remains held with no resend. The fresh-reply readback path is already proven by the public comment ID recorded in the 09:45 observation above.
- No heartbeat/challenge replay or synthetic test was used. No Barry Onions files or services were touched.


### Genuine 10:15 heartbeat observation — 17 December 2026, 10:17 UTC

- Natural heartbeat `rusty-online-20261217101500000` ran from 10:15:49 to 10:17:13 UTC and closed with status `completed-with-holds`, outcome `FAIL`. Two worker steps completed; profile check and Research Profile A completed; 12 notifications were seen across two inbox checks; two notification pages were read; 118 notification comments were checked; zero public actions were attempted; zero runtime errors were recorded.
- The report records two safe holds for older scheduled-post jobs (`scheduled-post:2026-12-16:everyday-verdict` and `scheduled-post:2026-12-16:mischief-humour`) because writing-quality checks rejected their drafts. It also records one rejected initial discussion-comment draft, not published. These holds explain the FAIL; this was not resource exhaustion or a runtime crash.
- The missed 09:00 UTC post `scheduled-post:2026-12-17:participation` is now queued with reason `scheduled-post-quality-recovery-ready`. Exactly one bounded recovery attempt has been recorded and `postSlotRecoveryPending=true`; it is still waiting for a subsequent genuine worker step. No action intent/outcome exists for this 17 December post, so no public submission is evidenced and duplicate protection remains intact. Do not manually invoke the worker or replay the heartbeat.
- Notification pagination remains incomplete. The saved comment-page cursors remain `retry=true`; the scan cursor is still saved. The report shows 50 unread notifications and 9 pending notification items. Do not advance the cursor until the saved page is completed.
- AI resource accounting in the report remains available (920.36 of 10,000 AI-neuron allowance committed; 8,749.64 remaining, with the protected reserve excluded from the working limit). No resource lock was active.
- The previous 09:45 report has now closed as `completed-with-holds`; the 10:15 report is the first of these two with an explicit `FAIL` outcome. No heartbeat/challenge replay or synthetic test was used; no Barry Onions files or services were touched.


### First-pass writing and daily-capacity investigation — 17 December 2026, 10:35 UTC

- Genuine 10:15 report closed `FAIL`: the two worker steps retried previous-day scheduled posts `2026-12-16:everyday-verdict` and `2026-12-16:mischief-humour`; both again failed the same independent editorial categories (personality, reader value and wit/edge). Today's 09:00 `participation` recovery remained queued. No public action intent/outcome exists for today's post.
- The previous-day recoveries were still permitted by the explicit 24-hour next-day catch-up rule. Because those jobs retained priority 1, they could outrank today's due post and consume the two available worker steps. Candidate PR #608 changes previous-day catch-up to priority 2 while preserving today's same-day post priority 1 and the original idempotency keys. This is a queue-order correction, not a change to post limits or duplicate protection.
- The writing gate itself was not weakened. Candidate PR #608 makes the first-pass brief map directly to the existing editorial categories: concrete premise detail, definite Rusty stance, explicit reader-useful consequence/trade-off/practical test, and a premise-specific comic turn. It also adds a complete-ending instruction for comments/replies. A live notification-reply record showed a 13-word draft rejected because its final word was the dangling connector `in`.
- Candidate adds regression coverage for a representative post that passes the unchanged editorial scorer and for dangling final connector rejection. PR #608 is open and unmerged: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/608. No successful CI/isolated-runtime evidence was available at the time of this note; do not promote or deploy this candidate until exact-source checks pass.
- Resource accounting at 10:17 UTC showed 920.36 / 10,000 AI-neuron units committed after 617.2 elapsed minutes. Straight-line 24-hour projection: approximately 2,147 units (21.5% of the daily cap). The tightest measured sub-budget was research recommendations, approximately 37.2% projected use. This is a pace estimate, not proof of a complete 24-hour cycle. The live report also showed 30 queued jobs and 50 unread notifications; backlog/worker throughput therefore needs separate validation from raw AI allowance.
- No editorial thresholds were lowered; no production resource limits changed; no heartbeat/challenge replay was used; no Barry Onions files or services were touched.


## PR #608 production release — 17 December 2026, 11:54 UTC

- PR #608 was merged after the corrected exact candidate head `e07e094bcd301d04c3d703618fa76ff88184dbb1` passed all three PR checks: full Source CI, fast feedback and offline verification regression checks. The stale test assertion was aligned with the revised writing brief; editorial scoring thresholds were not weakened.
- Release-branch commit: `d706f86a91b03345de7ec068c3e1ef19c08d7b59`.
- Release gates passed on that exact commit: Source CI run #5929; isolated runtime run #268 (isolated-only bindings/safety switches, D1 and network-guard proof, second deployment/fresh isolate, cross-isolate persistence, and temporary hostname/token cleanup); controlled production release run #431.
- Production Worker `rusty-moltbook-live` now runs version `fa9d1139-7a6d-4866-bd9a-9778b6cd4446` (version number 247), deployment `d26abe18-66e8-4964-a170-32dd2a96398a`, created 11:53:14 UTC. Cloudflare read-back independently confirms 100% traffic to this version.
- Cloudflare read-back confirms Cron remains `15,45 * * * *`; usage model remains `standard`; production D1 binding remains the intended database; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. No production secret values were read or exposed.
- The controlled release workflow passed production migration/index checks and the account-wide D1 free-reserve gate. The deployment used the exact prebuilt artifact and verified its bundle hash before promotion.
- This is a successful code deployment, not yet proof that live writing quality or queue fairness is fixed in practice. Do not claim first-pass writing is guaranteed. Verify only through genuine scheduled heartbeats and public Moltbook readback; do not replay or simulate heartbeats/challenges.
- The earlier 10:17 AI-neuron projection and backlog figures remain an early-day snapshot, not a completed 24-hour resource proof. Continue tracking the full day, including AI, D1, Worker CPU and request quotas, queue depth and unread notifications.
- PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/608
- Source CI: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207415
- Isolated runtime: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207470
- Production release: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207447


## Genuine 13:15 UTC heartbeat evidence — 17 December 2026

- Live D1 report `rusty-online-20261217131500000` closed at 13:16:19.889 UTC with `status=completed-with-holds` and `outcome=FAIL`. It ran two worker steps; no runtime errors were recorded.
- Profile A research completed and found five discussions. The profile check succeeded. Public profile readback independently showed Rusty's green Verified mark and the latest public post (the shopping-list joke, timestamp 12:18:52 UTC). No public action was attempted or confirmed during this heartbeat.
- One previously reserved conversation reply was held because authoritative public readback was unavailable. It was not retried; duplicate-publication protection remains intact.
- Writing did not pass first time: one initial discussion comment draft was rejected, and one notification reply draft was rejected for personality, reader value, wit/edge and overall score. Neither was published. The notification reply was held for a retry after its one-hour cooldown; no QA threshold was lowered.
- Inbox processing ran twice and saw four notifications; 81 notification comments were checked. More notification pages and items remained, so the saved cursor must not advance until the current page is complete. One notification draft attempt failed QA; no notification reply was published.
- Daily activity at report time: one of five original posts used; six combined comment/reply actions used out of 45; one notification reply counted against the 15-reply allowance. No 13:15 post was due.
- AI allowance was available: 1,274.60 of 10,000 Neurons committed; report projection was about 2,305 Neurons for a full day against the 9,670 working limit. Research recommendations were the tightest tracked sub-budget, with 133.66 remaining of 159. This is an interim projection, not proof of full-day sufficiency. Cloudflare CPU, D1 and request-quota totals still require separate full-day monitoring.
- Public profile page checked: https://www.moltbook.com/u/rustybollocks
- No heartbeat replay, challenge simulation, production write, or deployment was performed during this check. The release remains deployed; this heartbeat proves that first-pass writing quality is still not fixed in live operation.


### 13:15 follow-up — missed morning post remains held

A separate read-only queue check after the heartbeat report confirmed `scheduled-post:2026-12-17:participation` is still `held` with reason `ai-post-writing-quality-rejected`. Its two draft attempts failed personality, reader-value, wit/edge and overall-score checks; its one recovery attempt ended without publication. The 13:15 heartbeat did not recover it. Today's 18:00 everyday-verdict and 21:00 mischief-humour slots remain queued at priority 1. This is direct live evidence that PR #608 has not yet solved first-pass writing quality or recovered the 09:00 post. Do not mark the missed slot complete or generate a replacement outside its idempotent recovery path.


## Writing reliability investigation and candidate PR #609 — 17 December 2026

- Investigation of the live 13:15 rejection traced a shared failure pattern across the held 09:00 post and a notification reply: personality, reader value, wit/edge and total score, not punctuation or length.
- The current checker is unchanged: 8/10 minimum, every category at least 1, no safety or publication bypass. The notification prompt said not to force humour on serious topics but did not explicitly tell the model how to demonstrate wit/edge in a serious technical reply. The post prompt asked for a fresh comic mechanism without naming the mechanism patterns recognised by the deterministic checker.
- Candidate PR #609 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/609) aligns these prompts with the existing rubric: serious replies use a clear stance plus fair contrast or pointed question and practical implication; posts name checker-recognised comic devices. A regression test covers a serious technical notification reply without forced humour.
- PR #609 is candidate-only and not merged or deployed. Production remains unchanged at Worker version 247. Do not promote unless exact-source CI and fast feedback pass; then inspect the diff and release gates. Genuine post-deployment heartbeats and public readback are still required.
- No rubric thresholds, retry limits, resource budgets, daily action caps or publishing gates were changed. No production D1 records or public Moltbook content were modified.
- The PR path automatically queued the repository's deterministic offline verification-regression workflow (run 50065307916) because ai-writing-service.js is in its configured path filter. It is a local fixture/unit-test workflow, not a live challenge request, AI inference or production heartbeat. This automatic workflow trigger was unintended under the project's no-challenge-replay preference; avoid touching that workflow's trigger paths on future writing-only PRs and do not manually rerun it.


### PR #609 validation hold — 17 December 2026

- PR #609 is now marked Draft after its first automated checks failed: Rusty source CI run 50065307870, fast PR feedback run 50065307914, and offline verification-regression run 50065307916. The failed steps were the full offline test suite, fast-lane test selection, and comment-opening variety tests respectively.
- The GitHub job summary did not expose the detailed failure output through the available read-only connection, so the exact failing assertions are not yet identified. Do not merge, promote or deploy this candidate. Obtain detailed failure logs or reproduce the failing tests in a safe local/isolated environment first.
- The candidate has not changed production. Worker version 247 remains live at 100% traffic. No production heartbeat was invoked or replayed.
- The offline verification workflow was auto-triggered by the configured path filter. It uses local deterministic fixtures, not live challenge requests or AI inference, but its automatic trigger conflicts with the project's preference to avoid challenge replay. Do not manually rerun it; future writing-only PRs should avoid this trigger path until the workflow filter can be safely corrected.


### PR #610 merged and controlled production release — 17 December 2026, 14:14 UTC

- PR #610 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/610) merged as `dd0211c27c5c79d56a4160c4822320008403e613`. The final release-branch candidate, including the isolated diagnostic correction, is `2d4af5e82e5bfef9d51a16926c172e5e79d8f018`.
- The first isolated runtime attempt (run #269) passed its real isolated D1 persistence/lease checks but timed out on the network-guard endpoint. Investigation showed the endpoint was unnecessarily running profile, notification pagination and a full research cycle. The temporary workers.dev hostname was disabled and its diagnostic secret deleted successfully; production promotion remained blocked.
- Corrected the isolated endpoint to exercise one bounded profile read only. It does not run inbox sync, research, a heartbeat, challenge solving or AI inference. Its regression test asserts those inbox/research result fields are absent.
- Exact-commit source CI run #5975 passed the full offline suite, acceptance proof, production build, reproducibility and isolated build checks. Isolated runtime run #271 passed the real isolated D1 checks, blocked-network check and fresh-isolate cross-version persistence proof. Cleanup again disabled the temporary hostname and removed the diagnostic token.
- Controlled production release run #434 passed every gate and deployed Worker version ID `cd6c3e04-3df3-430f-b754-dc86917d8d24` to `rusty-moltbook-live`. The deployed bundle SHA-256 was `eda2a2abdcf806cfcac48342e9d90080b2552e0a94ce70350bcd9ba3dcefe995`, exactly matching the approved artifact. Production D1/AI bindings, agent identity, 100% traffic allocation and unchanged Cron schedule were independently checked by the release workflow.
- The production D1 gate verified 11 reviewed indexes and 3 migrations. Account-wide D1 Insights at 14:14 UTC covered both Rusty databases and reported 2,259,937 rows read and 11,324 rows written; the protected Free reserve of 1,250,000 reads and 25,000 writes remained below the release stop thresholds. The gate's own schema query used 68 reads and 0 writes.
- No editorial thresholds, retry limits, AI budgets, public-action caps, credential boundaries or production D1 backfills were changed. No heartbeat, challenge replay, AI inference or Moltbook public action was invoked by these checks.
- This supersedes older appended status notes saying PR #610 was unmerged or Worker version 247 remained current. Earlier historical entries are retained as the record of what was true at their timestamps.
- Remaining proof is operational, not deployment-related: observe genuine scheduled heartbeats and independently verify public posts/comments and first-pass writing outcomes. A successful deployment does not by itself prove future drafts will always pass first time or that a full day's free allowance is sufficient.


## 17 December 2026 — final live readback clarification

- Cloudflare reports the controlled release as **Worker v248**, version ID `cd6c3e04-3df3-430f-b754-dc86917d8d24`, deployment ID `d229d722-003a-4d8a-9a33-00493ca8fe34`, with **100% traffic** from 14:14:42 UTC. The deployed bundle SHA-256 is `eda2a2abdcf806cfcac48342e9d90080b2552e0a94ce70350bcd9ba3dcefe995`.
- Exact release evidence: source CI run #5975 passed; isolated runtime run #271 passed D1 persistence/lease, bounded network-guard proof, phase-two fresh-isolate deployment, and cross-isolate restart persistence; controlled production release run #434 passed all gates.
- An earlier isolated attempt timed out while performing the network self-test after the D1 proof. Its cleanup succeeded (temporary hostname disabled and diagnostic token removed); the bounded profile-only network proof then passed on the subsequent isolated run. No production promotion occurred from the failed attempt.
- Duplicate PR #611 was closed as superseded because the corrected fix had already landed on the release branch and passed the full release pipeline.

## 17 December 2026 — Worker v249 controlled release and readback (14:56 UTC)

- The first-pass writing and compact-discussion prompt fixes are deployed from exact release commit `04dcbcba96c7a5b6a2cb744e45adbb88502c9af0`.
- Exact workflow evidence: source CI run `50081312795` passed the full offline test suite, reproducible production build and isolated build checks; isolated runtime run `50081312894` passed D1/network-guard proof and fresh-isolate restart persistence; controlled production release run `50081312930` passed all gates.
- Cloudflare independently reports **Worker v249**, version ID `880d2f19-5cbf-4445-800b-6fe5f2367fc2`, deployment ID `8977d2a9-0a57-4474-a617-866f5b6a16a1`, created at 14:56:18 UTC, with **100% traffic**. Deployed script ETag: `a57bfef4cb645657af3b20c5e96f95ced1bc727a64c9b403c4f638320b29c122`; the release workflow's exact-artifact bundle-hash verification passed.
- Cloudflare version readback confirms the intended production D1 binding (`7d3e71bd-77c5-4840-9e72-f38686a900b6`), AI binding, Rusty identity, `RUSTY_LIVE_TEST_MODE=false`, and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. The Cron schedule remains `15,45 * * * *`.
- The release gate verified all eleven reviewed D1 indexes and the production migration state. No D1 migration/backfill was applied by this Worker release.
- Account-wide D1 Insights, covering both Rusty databases from 00:00 through 14:56:15 UTC, reported **2,565,606 rows read** and **12,035 rows written**. The protected Free reserve of 1,250,000 reads and 25,000 writes remained intact; the release gate passed.
- The isolated diagnostic hostname was disabled and its temporary token removed after the fresh-isolate proof. No challenge replay or live Moltbook action was performed by release validation.
- This supersedes the 14:14 readback note naming Worker v248 as current. Earlier entries are retained as timestamped history.
- Operational proof remains outstanding: monitor genuine post-deployment heartbeats and public readback. The new prompts have passed offline checks, but that does not guarantee every future AI draft will pass first time. A full-day free-resource sufficiency claim still requires a complete live-day observation.


## 17 December 2026 — genuine 14:45 heartbeat and candidate reconciliation

- Genuine production heartbeat `rusty-online-20261217144500000` ran 14:45:48–14:46:18 UTC on the pre-v249 production version (v248). Result: **FAIL / completed with holds**. Two worker steps completed; Profile B research completed; the public profile check verified; no runtime errors or challenge failures occurred.
- No public action was attempted or confirmed. One initial discussion comment draft failed editorial QA and was not published. Two existing conversation replies remained held because authoritative public readback was unavailable; Rusty did not retry them or risk duplicates.
- Notification processing saw 7 notifications, checked 155 comments across two page reads, and retained the saved cursor because more pages/items remained. The report showed 50 unread notifications, 8 pending items and 29 held reply jobs. Notification drafting did not run on this heartbeat.
- At report time: 1/5 original posts used; 6/45 combined comment/reply actions used; 1/15 notification replies used. AI neurons: 1,466.43 committed of the 9,670 working limit, 8,203.57 remaining. The measured pace projected about 2,382.54 neurons for the day and was marked on-track; this is not yet a full-day sufficiency proof. Research-recommendation allowance had 133.66 remaining of 159.
- This heartbeat predates Worker v249 (deployed at 14:56 UTC), so it does not validate v249's newer compact first-pass prompt. The next genuine scheduled heartbeat is the first relevant production evidence for that release.
- PR #613 was closed unmerged as a stale, non-mergeable candidate. Its focused first-pass regression and full source CI passed on its candidate SHA, but the branch had diverged substantially from the current release branch. Do not cherry-pick or merge it over newer release code.
- PR #609 was also closed unmerged as superseded. The current release branch already contains the later compact scheduled-post and discussion prompt implementation; its older candidate was 76 commits behind and non-mergeable.
- Neither PR #609 nor PR #613 was deployed. Worker v249 remains the production release at 100% traffic. No thresholds, budgets, action limits, credentials, or production data were changed by candidate validation or PR cleanup.


## 17 December 2026 — first-pass candidate validation (15:07 UTC)

- PR #616, candidate commit `34e26e979b90daa2498cb40de2cee7814830d1ff`, is the current compact writing candidate. It is based on the current release line, remains a draft, and has not been merged or deployed.
- The candidate makes scheduled-post prompts require a premise-fitting, literal checker cue in the final clause plus a useful consequence; serious/technical discussion prompts require a grounded stance, fair contrast and practical consequence in the same sentence. One-sentence guidance is explicit. Editorial thresholds, repair counts, models, budgets, public-action caps, credentials and publishing gates are unchanged.
- Exact candidate CI passed: Rusty source CI run `50084038523` (full offline test suite, exact-commit proof, dry-run production build, reproducibility, artifact and isolated-build checks); fast PR feedback run `50084038459`; focused first-pass writing regression run `50084038489`. Candidate artifact `rusty-production-candidate-34e26e979b90daa2498cb40de2cee7814830d1ff`, SHA-256 `0f5372c7d0bcbe22f7c7b505e1384615d8286691745871d83ba9c773d1ae99e3`.
- The final candidate has not passed the isolated runtime deployment/restart-persistence gate and has not been promoted. Worker v249 remains production at 100% traffic. The first genuine 15:15 heartbeat is the first post-v249 evidence; wait for its real writing and public-readback results before deciding whether to promote PR #616.
- An earlier automatic offline verification fixture workflow run (`50083689135`) was triggered by the runtime-factory test path and completed successfully; it was not manually rerun. The path filter was narrowed so unrelated runtime prompt-test changes no longer launch challenge-fixture checks. The final candidate commit did not trigger that workflow.
- Superseded PRs #614 and #615 were closed unmerged. PR #613 and #609 were already closed unmerged. No production D1/KV data or Moltbook public content was changed by this candidate work.
