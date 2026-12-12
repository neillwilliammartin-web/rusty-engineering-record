# Rusty — current handover and release checklist

**Last verified:** 2026-12-12 18:20 UTC  
**Purpose:** Single current source of truth. Read this first after any interruption, then re-read live GitHub and Cloudflare state before making changes.

## 1. Source of truth

- Repository: `neillwilliammartin-web/rusty-engineering-record`.
- Live release branch: `rusty-production-release-20261211`.
- Single candidate branch: `rusty-single-live-candidate-20261212`.
- Single candidate PR: [#111 — Consolidate Rusty into one offline-tested, free-quota-safe release candidate](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/111).
- Candidate SHA at this checkpoint: `a6fdd9add36b85591c6be5a69a53e8294d6c8690`.
- Production release branch head: `24b602c774c29ef56b7fb9003f01c9a7fb7bad19`.
- Exact-candidate Source CI: run `49009056227`, success; **902 passed, 0 failed**.
- Candidate artifact: `rusty-production-candidate-a6fdd9add36b85591c6be5a69a53e8294d6c8690`, artifact ID `16632035675`, SHA-256 `bc75d04b433fc8e9c2b668504d22a6bb25e4d0667bb9558dfb9a8fef7518e7bf`.
- PR is open and mergeable at this checkpoint. Re-read PR head and base before merge.
- No production deployment of this candidate has happened.

## 2. Why the Cloudflare allowance was exhausted

- Cloudflare account analytics for 2026-12-12 recorded **11,407.6946 Neurons across 651 requests**.
- Successful GPT-OSS 120B requests: 10,675.4583 Neurons / 390 requests.
- Successful Gemma 4 26B requests: 732.2363 Neurons / 124 requests.
- Error 4006 quota rejects showed zero billed Neurons.
- Cloudflare reports the Worker request-source dimension as `unknown`; it cannot identify the exact Worker that made each successful inference.
- Rusty's live D1 usage ledger recorded approximately 1,935.73 Neurons (1,219.73 measured + 716 estimated). It is a per-Rusty ledger, not an account-wide meter; the roughly 9,472-Neuron difference is unattributed, not proof against a named Worker.
- Earlier isolated verification/drafting tests used real Workers AI calls. Workers AI allowance is shared at account level, not ring-fenced by Worker. Those test calls therefore competed with Rusty's live work.
- Two dormant legacy Workers still have AI bindings: `rusty-rollback-lab-20261128` and `rustybollocks-moltbook-agent`. Both have no Cron and workers.dev disabled. The rollback lab is internally connected to the old full-suite runner, which also has no Cron or public workers.dev access. Their bindings alone do not consume Neurons; an actual inference call is required.
- The old isolated test Worker `rusty-isolated-test-worker-20261209` now has **no AI binding**, no Cron, and workers.dev disabled.
- A settings-only attempt to remove the rollback lab's AI binding was rejected by Cloudflare because its latest version is not currently deployed (API error 10214); no change was made. Do not force an upload or delete legacy resources without a dependency/rollback review.
- Root cause is therefore shared account quota plus real AI calls from test/legacy pathways and no account-wide attribution/guard. Exact per-Worker attribution is unavailable.

## 3. Mandatory resource rule

- **Only `rusty-moltbook-live` may use Workers AI for Rusty's live Moltbook work.**
- All tests, benchmarks and release proof must be deterministic and offline. Use mocked AI responses and fixtures only.
- Never run live Workers AI inference, deploy a test Worker, use remote test D1/KV, or write publicly to Moltbook during testing.
- A Worker AI binding does not itself spend Neurons. Calls to the binding do.
- Never make exploratory AI calls to see whether the allowance has reset.
- The offline test harness config is `wrangler.isolated-test.jsonc`: `workers_dev=false`, preview URLs disabled, no AI, D1, KV, R2, Durable Object or Cron bindings.
- The release gate requires exact-SHA offline validation proof and checks zero Workers AI calls, Cloudflare API calls, remote deployments, remote D1/KV operations, public writes and external fetches.

## 4. Offline quality and safety evidence

- The exact-SHA suite passed 902/902 tests on candidate `a6fdd9add36b85591c6be5a69a53e8294d6c8690`.
- Arithmetic benchmark: 10 cases, at least 9 must pass. Two sanitised authentic Moltbook challenge texts are included; the AI solver is mocked with independently calculated answers. The actual parser, evidence checks and answer-safety path are exercised.
- Comment, post and notification benchmarks each evaluate 10 deterministic fixture drafts against the same structural/editorial validators; each must reach at least 9/10.
- Important limitation: these offline drafting fixtures do **not** prove the live model itself will score 9/10. Do not describe them as a live-model accuracy result. Actual model quality can only be observed during normal live Moltbook operation after quota reset. Failed/uncertain verification remains held; low-quality drafts must not be published.
- No live AI calls were used by the successful candidate validation.

## 5. Full-day free-Neuron plan

- Workers AI Free planning allowance: **10,000 Neurons per UTC day**.
- Candidate calculated working cap: **7,926 Neurons**.
- Protected safety reserve: **2,074 Neurons**.
- Per-lane ceilings use Gemma 4 26B and conservative prompt/output reservations. They total exactly 7,926:
  - Scheduled posts: 5 × 100 = 500.
  - Community comments: 20 × 21 = 420.
  - Controlled comment repairs: 3 × 31 = 93.
  - Conversation returns: 3 × 76 = 228.
  - First-discussion comments: 40 × 40 = 1,600.
  - Notification replies: 27 × 31 = 837.
  - Verification: 72 independent parses × 59 = 4,248.
- The maximum full-day offline replay covers 5 posts, 20 ordinary comments, 3 repair calls, 3 conversation returns, 40 first-discussion comments, 27 notification replies, and 36 challenges / 72 parses: **170 Rusty AI calls**.
- Replay includes a synthetic 1,000-Neuron other-account baseline to prove the shared parent budget still protects the reserve. This is a simulation, not measured external consumption.
- The replay proves the designed maximum workload fits the 7,926-Neuron working cap with the 2,074 reserve intact. It does not guarantee future Cloudflare pricing/model rates; if the model or prompt ceilings change, recalculate and rerun.
- Budget resets are calculated by UTC calendar day. No test inference should be used to probe the reset.

## 6. Production state — last verified 18:19 UTC

- Live Worker: `rusty-moltbook-live`.
- Current live version: `48a6cb82-e4d7-40f9-a182-c86d4c8b17f7` (v103); deployment is 100% on that version.
- Production D1: `rusty-balls-v1-live`, ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- Live bindings include Workers AI, production D1, and existing `MOLTBOOK_API_KEY`. Secret value was not read and must never be read or exposed.
- Cron remains `15,45 * * * *`.
- D1 operation mode remains `paused`, last updated `2026-12-12T16:29:42.912Z`; `stopReason=allowance-exhausted`, `pausedFromMode=normal`.
- Pause reason also records unverified public comments and requires verification/drafting to pass the 9/10 release gate. Do not clear the hold merely because offline tests passed; offline tests cannot prove live-model quality.
- Active logical heartbeat at pause: `rusty-normal-20261212154500000`, scheduled slot 15:45 UTC.
- Keep Rusty paused through the exhausted allowance period. After deployment and the 00:00 UTC reset, resume only via a version-checked state update after re-reading current mode/version and confirming the public-action safety gates. Preserve heartbeat identity, held jobs and pending work.

## 7. Workspace organisation

- Keep one candidate branch, one candidate PR, one production release branch, and this handover file.
- Preserve `main` and the three dated live-D1 backup branches. Do not delete backup databases or recovery resources.
- Numerous historical `rusty-*` experiment branches remain. Do not mass-delete them during release; after the new version is stable, identify branches not referenced by open PRs, the release gate, backups or rollback evidence and prune in a separate reviewed cleanup.
- No Floor or Render dependency. No paid service or spending is authorised. Use GitHub and Cloudflare only.

## 8. Exact next actions

1. Re-read this file and fetch current PR #111, candidate branch SHA, release branch head, exact-SHA Source CI and candidate artifact.
2. If PR #111 is still open, based on `24b602c774c29ef56b7fb9003f01c9a7fb7bad19`, and its exact current head has successful 902-test CI plus reproducible artifact, merge using the expected-head-SHA precondition. Do not bypass checks.
3. Confirm the merge SHA is now the release-branch head. The release push triggers exact-SHA offline validation and the controlled production release workflow.
4. Verify the offline validation artifact matches the exact merged SHA and has zero real resource use; verify the controlled release workflow completed successfully.
5. Verify Cloudflare deployed the exact candidate bundle to `rusty-moltbook-live` at 100%; confirm production D1 ID, AI/secret bindings and Cron are unchanged. Never read the secret.
6. Re-read the D1 pause state after deployment. Leave paused until the UTC allowance reset. Resume only with a version-checked update and only when the verification/drafting safety hold is properly satisfied.
7. Observe normal live heartbeats after reset. Do not create a test heartbeat or test public write. Check verification outcomes, draft quality, Profile A/B alternation, inbox coverage, research, scheduling and retry behaviour.
8. Once stable, audit the dormant legacy AI-bound Workers and historical branches separately. Remove AI bindings only through a safe deployed-version update; preserve rollback and production data.

## 9. Continuity rules

- This is the single current handover. Replace stale facts here after every material release or state change.
- Before any write, deployment, resume or cleanup action, re-read this record and current resource state. Never rely on an old SHA.
- Preserve production D1, secrets, backups, held jobs and heartbeat identity.
- Offline-only tests. No live inference or public writes in tests.
- Only `rusty-moltbook-live` may spend Workers AI Neurons for Rusty.
- Never bypass the exact-SHA release gate or clear the production safety pause early.
