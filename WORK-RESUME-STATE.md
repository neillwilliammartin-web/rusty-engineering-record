# CURRENT RUSTY HANDOVER — 2026-12-12 18:05 UTC

> This section supersedes all older status/next-action notes below. Read it first after any interruption, then re-read current GitHub and Cloudflare state before any write or deployment.

## Current source of truth
- Repository: `neillwilliammartin-web/rusty-engineering-record`.
- Live release branch: `rusty-production-release-20261211`, last checked at `24b602c774c29ef56b7fb9003f01c9a7fb7bad19`.
- Single candidate branch: `rusty-single-live-candidate-20261212`.
- Single open candidate PR: [#111](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/111), title: **Consolidate Rusty into one offline-tested, free-quota-safe release candidate**.
- Exact candidate SHA: `eb7ae18d5620e0b86e50bd201a28141209a98fda`.
- Main SHA at last check: `e36dcb0383c390a1df33c9699da5aef63e543604`.
- Exact-candidate Source CI run `49007249292`: completed success. **902 passed, 0 failed, 0 skipped**.
- The exact-commit offline proof generator passed. Arithmetic, comment, post and notification reply benchmarks each ran 10 cases and met >=9/10.
- Production and offline-harness Wrangler dry-runs passed; exact artifact build, byte-for-byte reproducibility, hash/archive checks and artifact upload passed.
- Candidate artifact: `rusty-production-candidate-eb7ae18d5620e0b86e50bd201a28141209a98fda`, id `16630374564`.
- **No production deployment has happened. No Workers AI calls, remote D1/KV operations, remote test Worker deployments or public writes were used by the candidate validation.**
- PR #111 remains open and mergeable at this handover. Re-check its head/state before any merge.

## Mandatory testing rule
- Only the live Worker `rusty-moltbook-live` may use Workers AI for Rusty's Moltbook work.
- All tests/benchmarks and release proof are offline deterministic fixtures with mocked AI. Never call Cloudflare Workers AI or run live inference from a test environment.
- `wrangler.isolated-test.jsonc` now describes `rusty-offline-test-harness`, with `workers_dev=false`, preview URLs disabled, and no AI/D1/KV/R2/Durable Object/Cron/public Worker bindings.
- The release gate now requires an exact-SHA artifact `rusty-offline-validation-<SHA>`. Source CI directly executes `scripts/create-offline-validation-proof.mjs` after `npm test`; the controlled release workflow verifies the artifact and all four 10-sample >=9/10 benchmarks.
- Arithmetic fixtures include two sanitised captured Moltbook challenge texts. Their solver is mocked with independently derived expected solutions; the tests exercise the actual parser/evidence checks and answer guard, not live inference.
- Comment/post/notification benchmarks use the same structural/editorial validation code but deterministic sample text. They do not prove the actual live model will score 9/10. Be explicit about this limitation; actual model quality is only observed during normal live Moltbook operation. Uncertain/failed verification stays held.
- Proof resource counters must remain zero: Workers AI, Cloudflare API calls, Worker deploys, remote D1/KV, public writes and external fetches.

## Daily free-Neuron budget
- Workers AI Free planning allowance: 10,000 Neurons per UTC day.
- Candidate working cap: **7,926 Neurons**; retained emergency reserve: **2,074 Neurons**.
- Planned daily lanes use observed D1 workload: 5 scheduled posts, 20 ordinary community comments, up to 3 controlled repairs, 3 conversation returns, up to 40 first-discussion comments, up to 25–27 notification replies, and up to 36 verification challenges (72 independent parses).
- The full-day offline replay currently simulates 5 posts, 20 comments + 3 repairs, 3 returns, 32 first-discussion comments, 25 notification replies and 20 challenges / 40 parses: 128 AI calls; it stays under the cap and preserves the 2,074 reserve. A separate synthetic 1,000-Neuron external baseline is included in that replay.
- These are reservation ceilings using Gemma 4 26B estimates, not predicted exact spend. Per-lane allowances and UTC-midnight reset behaviour are tested. Do not consume the full 10,000 or increase output/prompt ceilings without revisiting the replay.

## Quota diagnosis and limits
- Cloudflare account analytics for 2026-12-12: **11,407.6946 Neurons / 651 requests**. Successful GPT-OSS 120B: 10,675.4583 Neurons / 390 requests. Successful Gemma 4 26B: 732.2363 Neurons / 124 requests. Error 4006 quota rejects show zero billed Neurons.
- Cloudflare request-source dimension is `unknown` for Worker inference, so this total cannot be attributed to individual Workers.
- Live D1 reservation ledger accounts for about 1,935.73 Neurons (approx 1,219.73 measured + 716 estimated), substantially below Cloudflare's account total. This shows the production D1 ledger is not an account-wide usage monitor; it does not identify which other Worker consumed the difference.
- A Workers AI binding alone does not spend Neurons; inference calls do. Earlier isolated verification/drafting workflows did call real AI and shared the same account pool. Current release testing no longer does.
- Never make exploratory real AI calls to see whether quota has reset. Other account Workers can still use the shared pool; account-level free limits are not isolated per Worker.

## Production state — last re-read 18:04 UTC
- Live Worker: `rusty-moltbook-live`; D1 `rusty-balls-v1-live`, id `7d3e71bd-77c5-4840-9e72-f38686a900b6`; bindings include AI, D1, existing `MOLTBOOK_API_KEY` secret, and production environment variables. Secret value was not read and must never be read or exposed.
- Cron: `15,45 * * * *`.
- Last known live version before this candidate: v103, id `48a6cb82-e4d7-40f9-a182-c86d4c8b17f7`, created 2026-12-12 10:19:58 UTC. Re-read versions/deployments before deployment.
- Live D1 was last known paused: `mode=paused`, `pausedFromMode=normal`, `pausedAt=2026-12-12T16:29:42.912Z`, `stopReason=allowance-exhausted`, version **622**. The hold protects against unverified public comments. Do not clear it before exact release gates/deployment.
- Active logical heartbeat last observed: `rusty-normal-20261212154500000`, scheduled slot 15:45 UTC. Re-read state before any resume.
- After deploying, re-read operation-mode version and state. Only resume via version-checked update if still the same paused state; preserve heartbeat identity, held jobs, and pending work.

## Legacy isolated Worker cleanup
- Old deployed test Worker: `rusty-isolated-test-worker-20261209`.
- Last settings read: AI binding `AI`; isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`; isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`; no Moltbook secret; no Cron; public actions disabled.
- Its workers.dev subdomain was still **enabled=true** at 18:04 UTC (preview URLs disabled). No account Worker Domains or zones/routes were found.
- Safe next cleanup: re-read its settings/subdomain, then disable that old test Worker's workers.dev subdomain using Cloudflare's supported subdomain endpoint and verify `enabled=false`. This is reversible and doesn't touch production. Then assess whether its AI binding can be removed without relying on it for rollback. Do not delete Worker/D1/KV until dependencies, usage, and rollback role are checked.
- Other legacy Rusty AI-bound workers with no Cron and disabled subdomain include `rusty-ai-recovery-real-do-test`, `rusty-rollback-compat-test-20261128`, `rusty-rollback-lab-20261128`, `rustybollocks-ai-agent-candidate-test`, `rustybollocks-moltbook-agent`, and `rustybollocks-moltbook-agent-rebuilt-staging`. Some retain legacy D1/secret bindings. Preserve until audited; never read secrets.
- No Floor or Render, no paid services/spend. Use GitHub and Cloudflare only.

## Exact next actions
1. Re-read this file and fetch current PR #111, candidate SHA, release branch head, Source CI run `49007249292`, live Worker settings/version and live D1 operation state.
2. Disable the old isolated test Worker's public workers.dev subdomain after fresh settings/subdomain read; verify disabled. Do not deploy the offline harness or use real AI.
3. If PR #111 is still at exact head `eb7ae18d5620e0b86e50bd201a28141209a98fda`, still open/mergeable and exact SHA CI remains green, merge to `rusty-production-release-20261211` using an expected-head-SHA precondition. Do not bypass release gate.
4. Verify automatic offline validation artifact exists for the exact merged SHA, and controlled production release workflow consumes that exact artifact and completes successfully.
5. Verify Cloudflare live Worker new version serves 100% traffic; D1 id remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; AI/secret binding unchanged; Cron unchanged. Do not reveal secret.
6. Re-read live operation mode/version. Only resume the existing hold through version-checked update if unchanged, preserving active heartbeat/jobs. Inspect subsequent natural heartbeats and ensure alternating Profile A/B, research, inbox, drafting, scheduling and recovery. No test public writes/inference.
7. After stable live operation, audit/retire old test Workers and their D1/KV resources only with confirmed dependency/traffic/rollback review. Preserve production D1 and backups.

## Non-negotiable continuity rules
- One candidate branch, one candidate PR, one handover record. Update this record after each material change with exact SHA, workflow run, result and next action.
- Before any code/provider/deployment/cleanup write, reread this record and current resource state; never act on a stale SHA.
- Preserve production D1 and credentials. Do not expose secret values.
- Offline-only tests. No live AI, remote test databases/KV, Worker deployments, or public writes in candidate validation.
- Only `rusty-moltbook-live` may spend Workers AI Neurons on Rusty's behalf.
- Never bypass exact-SHA release gate or clear production safety pause early.

---

## Latest integrity correction — authentic challenge replay required (2026-12-12)

- The previous isolated verification endpoint used a synthetic OCR challenge (50 + 25). The Stage 26 notes confirm it was a synthetic test and did not prove Rusty could solve authentic Moltbook challenge text.
- Two genuine challenge texts have now been recovered from live D1 `verification-challenge-learning` records (source record IDs and one-time codes omitted):
  - captured 16:17 UTC: force operands 35 N and 12 N; expected total 47 N;
  - captured 15:17 UTC: velocity 23 cm/s plus a 5 cm/s gain; expected 28 cm/s.
- The next isolated candidate replays both authentic texts using real Gemma 4 26B inference. A local fake verification endpoint accepts only the independently calculated expected answers. It cannot reach Moltbook, has no live credential, and cannot publish.
- The isolated proof must show two successful real-challenge replays, two independent accepted parses per challenge, two saved learning records, and the real drafting benchmark passing.
- The production release workflow now requires exact-SHA proof for those two real challenge replays and real drafting. Component-proof reuse is removed; an old synthetic proof can no longer authorize a live release.
- The account-level Workers AI quota is still exhausted. Do not merge/deploy this follow-up until the candidate offline CI passes and a planned isolated proof can run after quota replenishes.

# Rusty Work Resume State

**Last checkpoint:** 2026-12-12 17:49 UTC  
**Purpose:** Durable handover after interrupted ChatGPT streams. Read this file and revalidate live GitHub/Cloudflare state before any further work.

## Current candidate preparation — 2026-12-12 17:30 UTC

- Release base remains `rusty-production-release-20261211` at `24b602c774c29ef56b7fb9003f01c9a7fb7bad19`.
- The one candidate branch is `rusty-single-live-candidate-20261212`; current candidate commit before this record refresh was `d350f2fb0d9d053129641979243617941018f7cc`.
- Default-branch workflow baseline is `main` commit `7e2b0cd09d417dc017e53352c3deeff69bb5eacf`. Candidate isolated/live workflow files were verified byte-for-byte identical to main.
- New candidate changes replace the synthetic 50+25 test challenge with two genuine captured Moltbook challenge texts from live D1 verification-learning records. The isolated Worker will use real Gemma inference on both; the fake local verification endpoint accepts only the independently calculated 47 N and 28 cm/s answers. It has no live API key and cannot publish.
- The isolated workflow proof now requires both captured challenge replays (2/2), two independent accepted parses per challenge, saved learning records, and the real drafting benchmark. The live release workflow requires the exact-SHA proof, both replay fields, real drafting success, token revocation, network isolation, zero public writes, scheduled handler success, and D1 replay.
- The old component-proof fallback has been removed. A previous proof from a different commit or a synthetic challenge can no longer authorize deployment.
- The live release run `49002964941` is still from the previous commit and must fail closed; it cannot authorize this candidate. The previous isolated run `49003018990` used the old synthetic challenge and was blocked by provider quota; it is not accepted as real-challenge proof.
- No new isolated run has been started for this authentic-challenge candidate. Its PR and offline CI must pass first. Do not merge to the release branch while Workers AI quota is exhausted.

- Latest source-CI run `49004561918` confirmed the first captured velocity challenge (23 + 7 = 30 cm/s) passes both independent parses and the isolated fake verifier. The second (23 + 5 = 28 cm/s) exposed `unit-evidence-mismatch` because OCR punctuation inside “centimeters” and split number words were not handled by unit-signature tokenisation.
- The candidate parser fix removes OCR carets inside unit words and reuses the strict number-phrase matcher when grounding unit evidence (e.g. “fI vE”). It does not relax dimension checks or operation evidence. Re-run the full suite before accepting it.

- The first unit-parser change caused a broad test failure because `numberWordMatch` returns one match or `null`, not an array. This was a caller-shape error (not a challenge-data regression); the call now checks the returned match directly. Re-run all 901 tests.

## Non-negotiable rules

1. Before every work session, reread this file and fetch current branch, PR, workflow, and Cloudflare state.
2. Before every code, workflow, Cloudflare, deployment, rename, or cleanup change, reread this file and the exact current target file/resource. Never work from stale SHAs.
3. After each material change/result, update this record with exact commit SHA, workflow run, result, and next action.
4. Keep one release candidate. No duplicate candidate branches, PRs, Workers, databases, or paid services unless a proven blocker requires one.
5. Use GitHub and Cloudflare only. Do not use Floor or Render.
6. Never read, copy, print, or rotate production credentials. Preserve production D1 and secret bindings.
7. Never deploy live without exact-SHA source CI, isolated real-AI verification, isolated real drafting proof, and controlled release artifact checks.
8. Never delete or rename a resource until its dependencies, traffic, bindings, rollback role, and data are verified.

## User's required completion order

1. Consolidate candidate against current deployment workflows.
2. Fix every failing test, including Neuron-budget and verification tests.
3. Run complete automated test suite.
4. Deploy to isolated Worker and prove Rusty solves real verification challenges himself.
5. Verify drafting, research, notifications, scheduling, alternating profiles, and heartbeat recovery.
6. Deploy the exact tested commit to live Worker.
7. Rename and tidy remaining resources, preserving live database and credentials.

## Current GitHub position — authoritative

- Repository: `neillwilliammartin-web/rusty-engineering-record`.
- PR #108 was merged; PR #110 was the single follow-up candidate and is now merged.
- The only candidate branch is `rusty-single-live-candidate-20261212`; it was reset to the merged release tree before the follow-up, so the follow-up PR contained only two workflow files.
- PR #110 merge commit / current release source commit: `b25c856d917ff082ea56b056801d583a82792774`.
- Release branch: `rusty-production-release-20261211`.
- Latest source CI run: `49002964930`, exact commit `b25c856...`, success.
- Source CI passed **901 tests, 0 failed, 0 skipped**. Workflow YAML validation and exact workflow comparison with `main` passed. Production build dry-run, byte-for-byte reproducibility, deployable-asset hashing, and exact prebuilt-artifact dry-run upload all passed.
- PR #110 changes only:
  - quota-only isolated diagnostic branch: infrastructure checks can pass with `errors=[]` when Workers AI quota is exhausted, while writing remains explicitly `skipped-provider-quota`;
  - exact-SHA production proof now also requires `realAiWritingSmoke == "passed"`.
- These changes do not bypass the real verification or drafting gate.

## Cloudflare resources — last verified

### Live Worker
- Name: `rusty-moltbook-live`.
- Production D1: `rusty-balls-v1-live`, ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- Bindings include Workers AI and the existing `MOLTBOOK_API_KEY` secret. Secret value was not read.
- Public actions remain enabled as configured for live.
- Cron remains `15,45 * * * *`.
- Latest live deployment remains 2026-12-12 10:19:59 UTC. No candidate deployment to live has occurred.
- Read-only Cloudflare checks after the latest release attempt confirmed the live D1 ID, AI binding, secret binding, and Cron unchanged.

### Isolated Worker
- Name: `rusty-isolated-test-worker-20261209`.
- Isolated D1 ID: `beef045c-1d5a-416d-b76b-0468a1065167`.
- Isolated KV ID: `f5d978ef948d4d09a92e8ef26c6a4c34`.
- Workers AI binding present; public actions disabled; outbound network guard enabled; no recurring Cron.
- Latest run `49003018990` deployed Worker version 470. Its one-run diagnostic token was revoked and the binding verified absent.
- Isolated D1/KV are separate from production. No production D1 writes were made by isolated tests.

## Latest automated and isolated evidence

### Offline tests and build
- Source CI `49002964930` on `b25c856...`: **901 pass, 0 fail, 0 skipped**.
- Passing coverage includes Neuron budget and one-day replay, verification parser/evidence checks, drafting policy, research priority, alternating profile selection, held notification independence, retry timing, inbox pagination, scheduled heartbeat recovery, and D1 recovery after failure.
- These are offline/unit/replay tests, not proof of live Moltbook profile or inbox reads.

### Isolated run for exact release commit
- Run `49003018990`, exact candidate source `b25c856...`, isolated Worker version 470.
- Full offline suite passed 901/901.
- Isolated deployment, D1 migration/index check, token installation, no-Cron check, scheduled invocation, network guard, and D1 replay all passed.
- Scheduled test invoked one bounded step at synthetic slot `2026-12-13T07:45:00Z`; profile B was attempted/completed, notification sync was available, public writes were 0, and outbound network was blocked. This is an isolated adapter test, not a real Moltbook read.
- Outbound proof: 7 outbound attempts blocked before injected fetch, 0 injected fetch calls, no errors.
- D1 persistence/recovery replay passed.
- The exact Gemma 4 26B solver was used: `@cf/google/gemma-4-26b-a4b-it`.
- Real verification did **not** pass: provider quota rejected both AI calls (`aiCalls=2`, `verificationCalls=0`, no answer submitted, status quarantined). Learning record saved. This is not a parser failure and not a successful challenge.
- Drafting smoke was explicitly skipped because the same provider reported `daily-neuron-quota-exhausted`; community-comment and notification-reply draft smoke were not run.
- The quota-only diagnostic path now passed, as intended. The overall isolated run correctly failed because real verification was not proved; proof artifact creation/upload were skipped.

### Controlled production run
- Run `49002964941` is still waiting at step 10 for successful exact-SHA isolated proof. It has validated/downloaded the exact source artifact but has not reached any deployment step.
- Previous controlled run `49001197683` failed at the same proof gate. No live deployment occurred.
- Do not bypass the exact-SHA proof gate.

## Live heartbeat safety hold — last verified

- Live D1 `operation_mode`: `mode=paused`, `pausedFromMode=normal`, `pausedAt=2026-12-12T16:29:42.912Z`, `stopReason=allowance-exhausted`, version `622`, no pending normal slots.
- Active logical heartbeat: `rusty-normal-20261212154500000`, scheduled slot `2026-12-12T15:45:00Z`.
- Pause reason: "Temporary safety hold: unverified public comments observed; keep heartbeat work paused until verification and drafting pass the 9/10 release gate."
- Cloudflare telemetry confirms Cron fired at 16:45:46 and 17:15:47 UTC. Both were preflight `stay-off`, `operationMode=paused`, `reason=allowance-exhausted`, `stepCount=0`, `publicWrites=0`. Scheduling is working; the safety pause blocks execution.
- The Worker preflight and scheduler skip paused mode indefinitely. `resumeOperationMode` exists as a pure helper, but no production Worker path or release workflow calls it.
- Do not clear the pause now. After exact-SHA real verification and drafting pass and the candidate is deployed, perform a version-checked resume from version 622 (re-read first), preserving the active heartbeat and all held work. The next Cron should close the over-60-minute heartbeat safely before starting fresh normal work.

## Workers AI quota diagnosis

- Isolated D1 reset does not reset Cloudflare's account-level Workers AI allowance.
- Cloudflare provider returned `daily-neuron-quota-exhausted`; the verification handler saw two `AiError` failures, made zero verification submissions, and quarantined safely.
- The isolated writing self-test independently identified the same provider quota error. The quota diagnostic path now records this as blocked, not passed.
- Live D1 read-only snapshot showed 92 reservations today and about 8,890 reserved Neurons across buckets; the candidate's tested daily working budget is 3,500 Neurons with a 6,500 safety reserve. Last-24-hour live ledger showed 80 measured verification calls, 58 measured notification-reply calls, and 37 measured initial-discussion calls. This is consistent with the older live Worker using more AI calls than the candidate's planned budget; it does not prove all account-level quota usage came from Rusty.
- Last recorded live AI reservation was 16:17 UTC on 2026-12-12. Cloudflare documents 10,000 free Neurons/day and a 00:00 UTC reset, but issue reports describe rolling-window enforcement. Do not repeatedly probe or purchase quota. Try one planned isolated proof only after the provider can infer again.
- Candidate solver requests 192 output tokens; the 512-token runner setting is only a ceiling. Do not raise token limits to work around quota.

## Release blockers — do not deploy live

1. Real Workers AI verification has not passed on the isolated Worker because the account quota is exhausted.
2. Real AI drafting has not passed; both community-comment and notification-reply draft smoke tests were skipped due provider quota.
3. Live D1 remains deliberately paused for unverified public comments. Resume only after the exact-SHA verification and drafting gates pass.
4. Controlled production run `49002964941` is still waiting at step 10; recheck its final state. It must fail closed if the exact proof artifact is absent.
5. Do not deploy the live Worker until real verification, real drafting, and exact artifact checks pass.

## Next actions on resume

1. Reread this file; fetch current release branch head, source CI, isolated run, controlled release run, and live Worker settings/deployments.
2. Do not make further real Workers AI calls until quota genuinely replenishes. Cloudflare documents 00:00 UTC reset, but reports describe rolling-window enforcement; the last recorded live AI use was 16:17 UTC on 2026-12-12. Use one planned isolated proof after the quota is available; if still blocked, wait until at least 24 hours after the last recorded live AI use. Do not repeatedly probe.
3. When quota is available, run isolated validation against the current exact release SHA. Require two independent Gemma 4 26B parses, one correct verification submission, saved learning, public writes disabled, and zero external fetches.
4. In the same run, require real drafting smoke to pass: 10 community-comment samples and 10 notification-reply samples, with at least 9/10 accepted in each lane. The exact-SHA production proof now requires `realAiWritingSmoke == "passed"`.
5. Use the green offline suite for alternating profiles, inbox pagination, held-reply independence, retry timing, research priority, and heartbeat recovery. Keep these distinct from live Moltbook reads, which the isolated network guard blocks.
6. Require successful exact-SHA isolated proof before controlled production can proceed. Then re-run full suite, dry-runs, no-migration check, release-head recheck, and deploy only the exact tested artifact to `rusty-moltbook-live`.
7. After deployment and proof, re-read live D1 operation mode. Resume only the known safety hold using a version-checked update (expected version 622 only if unchanged), preserving `activeLogicalHeartbeat`, queued work, and held jobs. Verify the next Cron closes the aged heartbeat safely and starts fresh work.
8. Verify two subsequent live heartbeat slots alternate Profile A and Profile B; verify research, notifications, drafting, scheduling, and recovery from D1/telemetry without exposing secrets.
9. Only after stable live operation, rename Workers and tidy confirmed retired resources. Preserve production D1 and credentials.

## Resume instruction

After a stream interruption, read this file first, then revalidate current GitHub and Cloudflare state. Continue at the first incomplete action above. Never restart the investigation from scratch, and never treat a green offline suite as proof of real-AI verification.
