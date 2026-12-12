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

**Last checkpoint:** 2026-12-12 17:47 UTC  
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
