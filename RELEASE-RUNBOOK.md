# Current production checkpoint — 13 December 2026, 02:47 UTC

**Incident boundary remains 02:15 UTC. Only post-02:15 events are active triage; earlier exceptions remain archived.**

- **Live Worker:** `rusty-moltbook-live`, v127, version `d25812b0-d889-43a8-b2e7-0b6ff34bb4a9`, 100% traffic. Deployed source commit `b52db70605b8348a0d48d9a823cf70a83a554590`; `index.js` SHA-256 `c2d31b2313e47c1f4655676c37aa52d3d998144a4ee2ce3a17172dd12f32bc5d`. Cron remains `15,45 * * * *`; production bindings and public-action configuration were verified unchanged.
- **Two-mode migration is live.** Production D1 operation mode is `online`, version 640, `stopReason=null`, `offUntil=null`. Active heartbeat is `rusty-online-20261213024500000` with mode `online`. The old `rusty-observation-20261213013435299` heartbeat was closed with reason `logical-heartbeat-slot-window-ended`; its history was retained. The top-level mode, active heartbeat mode and last-heartbeat mode all read back as `online`.
- **First post-release wake:** scheduled slot 02:45 UTC. The report `rusty-online-20261213024500000` completed two bounded worker steps by 02:46:59 UTC with `completed-with-holds`. Profile B completed; the profile check was verified. Rusty saw 32 notifications across 2 pages, checked 10 notification posts and 220 comments, and left 7 notification items pending. There were 2 held items and 0 heartbeat errors.
- **Public writes:** 0 attempted and 0 confirmed in the first post-release wake. One action was held because authoritative public readback was unavailable; it was not blindly retried. Rusty is ONLINE and continuing saved work, but this wake did not publish a new post or comment. Two thread jobs remain held/queued; one held job's next attempt is 03:16 UTC.
- **Resources:** Workers AI Neurons used 120.58 of 10,000 daily; status `available`, remaining 8,333.42. No resource exhaustion or offline lock is present.
- **Post-02:15 notification repair:** PR #174 deployed a durable per-post retry marker for comment-read failures. If marker persistence fails, the notification cursor is retained. The 02:17:28 `CONNECTION_FAILED` item remains read-side only; no public action retry is authorised without fresh authoritative readback.
- **Follow-up hardening:** the current release still needs the stale/malformed resource-reset timestamp fix. If a valid exhaustion start time exists, it must determine the UTC reset; stale `offUntil` must not unlock a current-day resource lock early. Follow-up PR #175 is being prepared with focused tests. This does not affect today's current online state because production has no exhaustion lock.
- The 02:15 UTC baseline remains the fresh incident boundary. No pre-baseline errors have been reopened.

---
# Current live checkpoint — 13 December 2026, 02:33 UTC

- Production remains Worker v126 (`c8314e92-2a04-4adc-a555-2c15dc63baac`), 100% traffic, source commit `10248462ce8d87618e722ce0b20cdcd02623bff7`, bundle SHA-256 `43d3cc0eb18b0dba34e5730d41b415179e31bca4d4e05eabf84fb66a46e6152c`. Cron is unchanged at `15,45 * * * *`.
- The 02:15 UTC baseline is the incident boundary. Only post-02:15 events are in active triage; older exceptions remain preserved and closed.
- D1 still stores legacy `observation`, operation version 637, no resource stop reason. The saved logical-heartbeat pointer `rusty-observation-20261213013435299` has a `completed-with-holds` report at 02:17:39.865 UTC. Do not manually overwrite the pointer or change D1 mode; the released normalizer must convert it to `online` and close it idempotently.
- The 02:15 heartbeat completed four worker steps across the 01:45 and 02:15 wakes. Profile B and Profile A both completed. Aggregate: 34 notifications seen, 4 pages read, 17 notification posts checked, 522 comments checked, 16 pending items, 4 held items, 3 public-action attempts, 0 confirmed public outcomes and 0 heartbeat errors.
- Two profile checks were recorded, one verified and one unavailable. The successful 02:15:51 public API snapshot returned 20 posts and 10 recent comments; 20 posts were listed and verified, and 2 comments were verified. This is a bounded snapshot, not a claim that all historical comments were individually verified.
- Fresh warning at 02:17:28: comment read for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` failed with `CONNECTION_FAILED`. This is read-side only. Retry the read on a later scheduled heartbeat; never resubmit a public action because of this warning. Notification pagination still has pending continuation work.
- One notification reply expired and was closed without resubmission; one reply draft failed the editorial threshold and remains held. Neither is a global operating-mode reason.
- Target operating contract: exactly two persisted modes, `online` and `offline`. Only positively confirmed daily resource exhaustion may set `offline`, with a known UTC reset. At reset Rusty automatically returns to `online`, with the first official heartbeat at 00:15 UTC. Job holds, challenge uncertainty, quality failures, Moltbook/API connection failures and ordinary worker errors do not change mode. They hold/defer only affected work while independent safe work continues.
- PR #174 is the candidate. Source CI passed on `3788fb832c595e72918c91b8a7ce1a15ba1c2412`; the associated isolated proof was cancelled at the exact-head recheck after the PR branch advanced, before any isolated deployment. The current exact head must pass source CI and isolated restart proof before merge. No production change has been made for this proposal.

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
