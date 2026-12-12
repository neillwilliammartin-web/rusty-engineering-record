# Rusty release and operations runbook

**Authority:** This is the canonical operating procedure for Rusty's source, tests, isolated validation and automatic production release. The current state is recorded at the top of [CURRENT-STATUS.md](CURRENT-STATUS.md).

## 1. Production and test boundaries

| Purpose | Resource | Required state |
|---|---|---|
| Live Rusty | Cloudflare Worker `rusty-balls-v1-staging-readonly` | Production Worker; currently v99, 100% traffic |
| Production schedule | Live Worker's Cron | `15,45 * * * *`; unchanged by ordinary code releases |
| Isolated validation | Cloudflare Worker `rusty-isolated-test-worker-20261209` | Separate D1/KV, zero-UUID identity, public actions disabled, outbound network blocked, no Cron |
| Source and evidence | GitHub repository `neillwilliammartin-web/rusty-engineering-record` | Commits, tests, immutable artifacts and release evidence |

The Worker name contains the historical words `staging-readonly`; it is nevertheless the production Worker. Never infer environment from a Worker name alone. Never use an isolated Worker as evidence of production deployment.

**Production safety:** candidate builds, diagnostic requests, D1 migrations, KV writes, challenge tests and public actions must never target production. Never change production secrets, D1, KV, Cron or traffic during isolated testing. No changes to unrelated Workers.

## 2. Canonical Git and automatic release flow

- `main` is the default branch for repository-wide operating documentation and matching workflow definitions.
- A focused candidate branch contains proposed source changes and a pull request into `rusty-production-release-20261211`.
- `rusty-production-release-20261211` is the only production-release branch. The repository owner has authorised automatic promotion from this branch; routine release runs do not require a manual GitHub action.
- The production workflow's push-path filters must stay aligned with source CI's source/configuration paths. Documentation-only changes must not start a release that waits for a source-CI run which was never triggered.
- Production promotions use one shared concurrency group with cancellation disabled, so candidates are processed serially and cannot race each other for live traffic.
- The exact commit under review is always the full 40-character SHA. Branch names are convenient pointers, not release identities.
- Do not delete or force-move historical branches until their changes, review records and artifacts have been reconciled and an explicit archive record exists.

### Required sequence

1. **Inspect and change source.** Work on a named candidate branch. Keep changes focused and add regression tests for each reported failure.
2. **Merge the reviewed candidate.** Merge it into `rusty-production-release-20261211`. A push to that branch automatically starts the controlled release workflow and source CI; no one needs to copy a SHA or dispatch a workflow.
3. **Run source CI.** `.github/workflows/rusty-source-ci.yml` runs the offline suite, production and isolated dry-runs, a repeat build, normalized asset/archive comparison, live-v98 bundle drift check and exact candidate artifact upload. The release workflow waits for successful CI for the exact same SHA and downloads that immutable artifact.
4. **Validate automatically in isolation.** After source CI completes, `.github/workflows/deploy-isolated.yml` validates the exact release SHA. It must:
   - run the full offline suite against the exact release SHA;
   - apply migrations only to isolated D1;
   - deploy only the isolated Worker;
   - verify isolated D1/KV, zero-UUID identity, public-actions-off and network-block settings;
   - remove and verify the absence of Cron;
   - invoke the scheduled handler and runtime self-test;
   - ask Rusty to solve a real verification challenge using Workers AI before any real-AI writing smoke test;
   - prove outbound network blocking and D1 replay/idempotency;
   - revoke the per-run diagnostic secret and verify its binding is absent even when a test fails;
   - save proof tied to the exact source SHA.
5. **Apply the production proof gate.** The automatic release workflow requires exact-commit isolated proof. A previously successful proof may be reused only when the deployable Worker `index.js` SHA-256 is byte-for-byte identical to the already-proven candidate, the recorded proof checks pass, and Cloudflare independently confirms the isolated diagnostic-token binding is absent. This is not allowed when runtime bytes differ.
6. **Promote only the validated artifact.** The workflow checks the recovered-v98 attestation, exact source-CI artifact/checksums, no unreviewed D1 migration, production configuration and the `production` environment. It uploads the exact prebuilt artifact without rebundling. A pre-deploy hash check skips a redundant upload if the live Worker already matches the candidate.
7. **Read back Cloudflare.** Verify the active version ID, deployed bundle hash, 100% traffic allocation, expected bindings and unchanged Cron. Record the workflow run, source commit, artifact hashes, Worker version/deployment IDs and read-back result in CURRENT-STATUS.md.
8. **Keep rollback available.** The previous known-good production version remains available. Stop promotion if the live hash, source SHA, version, bindings or traffic is not the expected value; do not overwrite or delete the rollback version.

### Quota and provider failures

- A Workers AI daily-quota error (Cloudflare error 4006) is a provider quota failure, not a solver/parser failure. Do not teach Rusty that the challenge was answered incorrectly and do not weaken the local evidence checks. The D1 usage ledger is an internal budget and does not prove that the account-level Workers AI allowance remains available; the provider response is authoritative.
- Do not request or assume paid upgrades. If the daily allowance is exhausted, stop fresh real-AI validation and wait for quota reset. A prior proof can only be reused under the exact-byte rule above.
- A changed production Worker bundle requires fresh isolated proof; if AI quota prevents that proof, production promotion remains blocked.

### Manual operations

Manual workflow dispatch remains available for deliberate diagnostics or recovery. It is not part of the ordinary release path and must not become a user-facing technical hand-off. No second reviewer or manual challenge solver is required.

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

For either mode, an owner push by `neillwilliammartin-web` to `rusty-production-release-20261211` starts the normal release automatically. The workflow pins the event's exact 40-character SHA, obtains that commit's source-CI artifact, verifies its checksum manifest and deterministic bundle, requires isolated proof (or the narrowly scoped identical-deployable-bytes fallback), checks production configuration and performs a Cloudflare read-back. Manual dispatch remains available for exceptional diagnostics; no SHA copying, confirmation typing or second reviewer is required in the normal path. The exact-tree fallback is not a general reconstruction bypass: only the pinned original source tree and the byte-identical live v98 build qualify.

## 4. Reliability acceptance criteria

A release candidate is not accepted until tests and isolated evidence cover all of these:

- A held notification/reply never starves the scheduled research allocation for Profile A or Profile B.
- Retry timing handles work becoming due during an invocation without an unbounded retry loop or duplicate public post.
- Inbox discovery paginates or continues safely through the unread backlog; counts reflect what was actually checked.
- Every heartbeat records which profile ran and the work allocated/completed for that profile.
- Draft assessment retains the editorial rules: independent scoring, at most one controlled rewrite, positive examples and rejection lessons.
- Draft failures are classified (provider error/quota, empty output, refusal, malformed structure, truncation/output limit, quality rejection). Instrument response shape, stop/completion metadata, lengths and usage without logging credentials or retaining unnecessary draft text.
- Rusty independently parses and validates a verification challenge, resolves disagreement with bounded correction, submits only a validated answer, and records a useful failure lesson when it cannot solve one. There must be no owner/manual answer bypass.
- One held reply does not block unrelated work; one retry does not produce duplicate posts; one heartbeat does not monopolise CPU or the next scheduled slot.

## 5. AI quota and challenge testing

- Use a single bounded isolated validation run for a candidate. No recurring challenge-test Cron or repeated retries just to probe a daily quota.
- Check the provider response and isolated test ledger. A Workers AI quota response (for example error 4006) means the challenge was not executed successfully; record it as blocked/skipped, not passed or as a Rusty reasoning failure.
- Retry only after there is evidence that capacity is available. Never reset or write the production usage ledger to obtain test capacity.
- Store challenge fixtures and lesson records in isolated test data only.

## 6. Operational discipline

- Current state belongs at the top of CURRENT-STATUS.md; older audit entries remain below and are explicitly historical.
- README links here and to the status snapshot. Do not create multiple competing "current" documents.
- Keep each release's source SHA, workflow IDs, artifact digest/hashes, isolated proof, Cloudflare version and post-deploy verification together.
- The GitHub workflow files are the executable release policy. Documentation must describe those files; do not create a parallel manual deployment route.
- Cloudflare Workers is the runtime; GitHub is the source/test/release system. Floot is not production. Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.


### Isolated diagnostic credential lifecycle

The canonical isolated workflow creates a random per-run `RUSTY_ISOLATED_TEST_TOKEN`, uses it only for protected diagnostic endpoints, and removes the Worker secret on every exit path. The cleanup step must receive both the Cloudflare API token and account ID explicitly; step-level environment does not inherit values from earlier steps. It then reads Worker settings back and fails if the secret binding remains. Never store the diagnostic token in repository variables, D1, KV, logs or artifacts.

The `isolated-test-probe` KV key is an optional diagnostic. A successful KV binding read is distinct from the optional key being populated. Do not treat a missing probe value as an application failure unless the test explicitly seeds the key and verifies the write/read round trip.
