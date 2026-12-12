# Rusty release and operations runbook

**Authority:** This is the canonical operating procedure for Rusty's source, tests, isolated validation and production release. The current state is recorded at the top of [CURRENT-STATUS.md](CURRENT-STATUS.md). Historical notes below its snapshot are retained for audit, not as live instructions.

## 1. Production and test boundaries

| Purpose | Resource | Required state |
|---|---|---|
| Live Rusty | Cloudflare Worker `rusty-balls-v1-staging-readonly` | User-confirmed production Worker; currently v98, 100% traffic |
| Production schedule | Live Worker's Cron | `15,45 * * * *`; do not alter during ordinary code releases |
| Isolated validation | Cloudflare Worker `rusty-isolated-test-worker-20261209` | Separate D1 and KV, zero-UUID identity, public actions disabled, outbound network blocked, no Cron |
| Source and evidence | GitHub repository `neillwilliammartin-web/rusty-engineering-record` | Commits, reviews, CI, artifacts, release evidence |

The Worker name contains the historical words `staging-readonly`; it is nevertheless the production Worker. Never infer environment from a Worker name alone. Never use a staging/isolated Worker as evidence of production deployment.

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
3. **Validate in isolation.** Run `.github/workflows/deploy-isolated.yml` from the default branch, selecting the intended candidate/release branch. Pin the exact commit shown by the run. The workflow must:
   - run the full offline suite;
   - apply migrations only to isolated D1;
   - deploy only the isolated Worker;
   - verify its isolated D1/KV, zero-UUID identity, public-actions-off and network-block settings;
   - remove and verify the absence of Cron;
   - invoke the scheduled handler and runtime self-test;
   - ask Rusty to solve a real verification challenge using Workers AI **before** any real-AI draft-writing smoke test, so draft calls cannot consume the challenge budget;
   - prove outbound network blocking and D1 replay/idempotency;
   - run optional real-AI writing smoke checks after challenge verification; skip them only for a positively identified daily-quota error, while keeping other writer errors as failures;
   - revoke the per-run diagnostic secret and verify its binding is absent even when a test fails;
   - save a proof artifact whose source SHA exactly matches the release SHA.
4. **Review the exact candidate.** Review source, tests, build manifest, isolated proof and known risks. A green offline suite does not replace isolated proof. A challenge not run because of quota/provider failure is **not** a pass and is **not** evidence that the solver failed.
5. **Promote to the release branch.** Only after review, merge the candidate PR. The merge/release-branch commit is a new source identity and must receive its own successful source CI artifact and exact-commit isolated proof.
6. **Use the controlled production workflow.** `.github/workflows/deploy-live-release.yml` is manual-only and must run from the release branch. It checks the exact release-branch head, the full SHA confirmation, candidate artifact hashes, exact-commit isolated proof, absence of unreviewed D1 migrations, and the `production` environment. It uploads the exact prebuilt artifact without rebundling.
7. **Read back Cloudflare.** Verify the newly active version ID, deployed bundle hash, 100% traffic allocation, expected bindings and unchanged Cron. Record the workflow run, source commit, artifact SHA-256 values, Worker version/deployment IDs and the read-back result in CURRENT-STATUS.md.
8. **Remove test credentials.** On every exit path, delete the per-run `RUSTY_ISOLATED_TEST_TOKEN` secret and read back Worker settings to prove the binding is absent. Never leave a diagnostic credential deployed between runs.\n9. **Rollback on mismatch.** Stop promotion if the live hash, source SHA, version or traffic is not the expected value. Keep the previous known-good production version available for rollback; do not overwrite or delete it.

## 3. Original v98 provenance gate

The original v98 annotation references commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, which is not present in the inspected repository. The original editable source and source map have not been recovered. A compiled bundle or partial reconstruction is not a source-continuous baseline.

The current production-release workflow blocks until the exact annotated source commit is restored as a Git commit object in repository history and is an ancestor of the requested release SHA. A reconstructed-baseline approval file does **not** waive this current gate. Never fabricate provenance, reviewers or an ancestor relationship, and never edit the release gate merely to make deployment pass.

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
- Cloudflare Workers is the runtime; GitHub Actions is the source/test/release system. Floot is not production. Vercel is not an operational dependency.


### Isolated diagnostic credential lifecycle

The canonical isolated workflow creates a random per-run `RUSTY_ISOLATED_TEST_TOKEN`, uses it only for protected diagnostic endpoints, and removes the Worker secret on every exit path. The cleanup step must receive both the Cloudflare API token and account ID explicitly; step-level environment does not inherit values from earlier steps. It then reads Worker settings back and fails if the secret binding remains. Never store the diagnostic token in repository variables, D1, KV, logs or artifacts.

The `isolated-test-probe` KV key is an optional diagnostic. A successful KV binding read is distinct from the optional key being populated. Do not treat a missing probe value as an application failure unless the test explicitly seeds the key and verifies the write/read round trip.
