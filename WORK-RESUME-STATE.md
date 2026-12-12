# Rusty — current handover and release checklist

**Last verified:** 2026-12-12 18:22 UTC  
**Purpose:** Single current source of truth. Read this first after any interruption, then re-read live GitHub and Cloudflare state before making changes.

## 1. Source of truth

- Repository: `neillwilliammartin-web/rusty-engineering-record`.
- Production release branch: `rusty-production-release-20261211`, last checked head `24b602c774c29ef56b7fb9003f01c9a7fb7bad19`.
- Single candidate branch: `rusty-single-live-candidate-20261212`.
- Single open candidate PR: #111, **Consolidate Rusty into one offline-tested, free-quota-safe release candidate**.
- Candidate head at this checkpoint: `6ab8919152eb0d1300c6f69113422c80b3dc27eb`. The previous runtime/source commit is `a6fdd9add36b85591c6be5a69a53e8294d6c8690`; the later commit only refreshed this handover.
- Exact-head Source CI run `49009323139`: completed successfully, **902 tests passed, 0 failed, 0 skipped**. Offline proof generation, production dry-run, reproducible build, artifact hashing and upload also passed.
- Exact candidate artifact: `rusty-production-candidate-6ab8919152eb0d1300c6f69113422c80b3dc27eb`, artifact ID `16631342429`, SHA-256 `b1f26528fce67cb108339049cc2656dcf37cd2a05ae1755ebf4b4f41e19b135d`.
- PR #111 is open and mergeable at this checkpoint. The handover edit itself is documentation-only and will create a new PR head; always fetch and check the actual latest head and its CI before merging.
- **No candidate deployment to production has happened.**

## 2. Why the Cloudflare allowance was exhausted

- Cloudflare account analytics for 12 December 2026: **11,407.6946 Neurons** across 651 requests.
- GPT-OSS 120B: **10,675.4583 Neurons**; latest analytics showed 403 requests. Gemma 4 26B: **732.2363 Neurons**; 239 requests. Quota error 4006 requests were not billed.
- Cloudflare reports request-source as `unknown`; per-Worker attribution is unavailable. Do not claim the exact caller as proven.
- The production D1 usage ledger records about **1,935.73 Neurons** (1,219.73 measured + 716 estimated). That is Rusty's ledger, not an account-wide meter; the difference is unattributed.
- The retired `rustybollocks-moltbook-agent` Worker contains `@cf/openai/gpt-oss-120b` in its deployed bundle and is a likely contributor to the large GPT-OSS usage. It is tagged `retired-not-live`, has no Cron, workers.dev is disabled, and no Worker service binding points to it. It retains a separate D1 and old Moltbook secret; preserve both and never read the secret. This is evidence of a likely source, not proof of attribution.
- Previous isolated challenge/drafting workflows did call real Workers AI. That allowance is account-wide, so staging inference competed with Rusty's live inference. An AI binding alone does not consume Neurons; an actual model call does.
- The other dormant Worker `rusty-rollback-lab-20261128` still has an AI binding but no Cron, no workers.dev endpoint and no custom domain/zone route. It is service-bound only from `rusty-v133-full-suite-runner-20261128`, which is itself retired, has no Cron and has workers.dev disabled.
- The old `rusty-isolated-test-worker-20261209` now has **no AI binding**, no Cron, no workers.dev endpoint; its isolated D1 and KV remain intact.
- A settings-only attempt to remove the rollback lab's AI binding was rejected by Cloudflare (API error 10214: latest version isn't the deployed version). No change was made. Do not force-upload a version or touch the legacy secret/D1 merely to remove a dormant binding.

## 3. Mandatory resource rule

- **Only `rusty-moltbook-live` may use Workers AI for Rusty's live Moltbook work.**
- All tests, benchmarks and release proof must be offline deterministic fixtures with mocked AI. Never call Workers AI or make live inference from a test environment.
- Candidate harness `wrangler.isolated-test.jsonc` is now `rusty-offline-test-harness`: `workers_dev=false`, preview URLs disabled, and no AI, D1, KV, R2, Durable Object or Cron bindings.
- The offline validation workflow never deploys a test Worker or calls Cloudflare APIs. It creates an exact-SHA proof with counters for AI, Cloudflare API, remote deployments, remote D1/KV, public writes and external fetches all equal to zero.
- Never probe the AI provider to see whether quota has reset. Use the documented UTC reset and actual live operation only.

## 4. Offline quality and safety evidence

- Exact-head Source CI for `6ab891...`: **902/902 tests passed**.
- The deterministic arithmetic benchmark runs 10 cases and requires at least 9 accepted. Two sanitised captured Moltbook challenge texts are included; the solver uses mocked outputs with independently calculated answers. The actual parser, local evidence checks and answer submission guard are exercised without inference or Moltbook requests.
- Community comment, post and notification-reply benchmarks each run 10 deterministic fixture drafts against the same structural/editorial validators used in production; each must reach at least 9/10.
- These are **offline parser/editorial acceptance results, not a live-model 90% accuracy claim**. The actual model can only be observed during Rusty's normal live work after quota reset. Do not overstate the evidence. Low-quality drafts and failed/uncertain challenges must be held, not published.
- The latest successful candidate CI made zero Workers AI calls, zero remote D1/KV operations, zero remote Worker deployments and zero public writes.

## 5. Full-day free-Neuron plan

- Workers AI Free planning allowance: **10,000 Neurons per UTC day**.
- Candidate daily working cap: **7,926 Neurons**; protected reserve: **2,074 Neurons**.
- Per-lane conservative reservations, using Gemma 4 26B:
  - Scheduled posts: 5 × 100 = 500.
  - Community comments: 20 × 21 = 420.
  - Controlled comment repairs: 3 × 31 = 93.
  - Conversation returns: 3 × 76 = 228.
  - First-discussion comments: 40 × 40 = 1,600.
  - Notification replies: 27 × 31 = 837.
  - Verification: 72 independent parses × 59 = 4,248.
- Maximum full-day offline replay: 5 scheduled posts, 20 ordinary comments, 3 repair calls, 3 conversation returns, 40 first-discussion comments, 27 notification replies, 36 verification challenges / 72 parses: **170 Rusty AI calls**.
- Replay also simulates a separate 1,000-Neuron shared-account baseline to stress the parent allowance. That baseline is synthetic, not measured external usage.
- The full replay and UTC midnight reset tests pass within the working cap, preserving the 2,074 reserve. Recalculate if model, prompt size, output ceilings or daily workload change.

## 6. Production state — last re-read 18:19 UTC

- Live Worker: `rusty-moltbook-live`.
- Live version: `48a6cb82-e4d7-40f9-a182-c86d4c8b17f7` (v103), 100% traffic.
- Production D1: `rusty-balls-v1-live`, ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- Bindings include production AI, D1, and existing `MOLTBOOK_API_KEY`; secret value was not read and must never be read or exposed.
- Cron remains `15,45 * * * *`.
- Live D1 operation mode remains `paused`, last updated `2026-12-12T16:29:42.912Z`, `stopReason=allowance-exhausted`, `pausedFromMode=normal`.
- Pause reason includes previously observed unverified public comments and requires the verification/drafting 9/10 safety gate. Do not clear simply because fixtures pass: offline quality tests do not prove live model quality.
- Active heartbeat at pause: `rusty-normal-20261212154500000`, slot 15:45 UTC. Preserve it, held jobs and pending work on any later resume.
- Do not alter production D1 or secret bindings during deployment.

## 7. Workspace organisation

- One release candidate branch, one candidate PR, one production release branch and this handover.
- PR #111 is currently the only open PR.
- Retain `main`, dated production backup branches, recovery artifacts and historical resources that still support rollback. Do not bulk-delete historical branches or D1/KV databases during release.
- Retired AI-bound Workers currently have no public endpoint or Cron; preserve old D1/secrets. A settings-only unbind failed safely; don't force it.
- No Floor, Render, paid service or spending. Use GitHub and Cloudflare only.

## 8. Exact next actions

1. Re-read this file and re-fetch the current PR #111 head, mergeability, release branch head, Source CI run and Cloudflare live state.
2. If PR #111 is still open on the reviewed candidate head and exact-head Source CI succeeds, merge with `expected_head_sha`. Do not bypass checks.
3. After the merge, confirm the merge SHA is the release-branch head. Its push triggers exact-SHA offline validation and the controlled production release workflow.
4. Verify the offline proof artifact is bound to the exact merged SHA and all resource-use counters are zero. Verify the controlled production release workflow completes successfully.
5. Verify Cloudflare deployed the exact candidate bundle to `rusty-moltbook-live` at 100% traffic; confirm production D1 ID, AI/secret bindings and Cron are unchanged. Never read the secret.
6. Keep the live D1 hold through the exhausted allowance period. After 00:00 UTC reset, re-read the mode/version and only resume via a version-checked change once the safety conditions are satisfied. Preserve heartbeat identity and all held/pending jobs.
7. Observe natural live heartbeats only (no test posts/inference). Check challenge outcomes, draft quality, Profile A/B alternation, inbox pagination, research, scheduling, retry timing and D1 recovery.
8. After stable operation, separately review dormant Worker bindings and old branches for safe cleanup. Don't delete rollback data.

## 9. Continuity rules

- This is the single current handover. Update it after each material state change with the commit SHA, workflow run and result.
- Before every code, account, deployment, resume or cleanup write, reread this record and revalidate the exact target.
- Do not read or print secrets. Do not use real resources for tests. Do not bypass the exact-SHA release gate or clear the production safety hold early.
