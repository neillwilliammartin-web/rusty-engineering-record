# Rusty Work Resume State

**Last checkpoint:** 2026-12-12 17:05 UTC  
**Purpose:** Durable handover after interrupted ChatGPT streams. Read this file and revalidate live GitHub/Cloudflare state before any further work.

## Non-negotiable rules

1. Before every work session, reread this file and fetch current branch, workflow, and Cloudflare state.
2. Before every code, workflow, Cloudflare, deployment, rename, or cleanup change, reread this file and the exact current target file/resource. Never work from stale SHAs.
3. After each material change/result, update this record with exact commit SHA, workflow run, result, and next action.
4. Keep one release candidate. No duplicate candidate branches, PRs, Workers, databases, or paid services unless a proven blocker requires one.
5. Use GitHub and Cloudflare only. Do not use Floor or Render.
6. Never read, copy, print, or rotate production credentials. Preserve the production D1 database and secret bindings.
7. Never deploy live without exact-SHA source CI, isolated real-AI verification, isolated runtime checks, and the controlled release workflow's final artifact checks.
8. Never delete or rename a resource until its dependencies, traffic, bindings, rollback role, and data are verified.

## User's required completion order

1. Consolidate candidate against current deployment workflows.
2. Fix every failing test, including Neuron-budget and verification tests.
3. Run complete automated suite.
4. Deploy to isolated Worker and prove Rusty solves real verification challenges himself.
5. Verify drafting, research, notifications, scheduling, alternating profiles, and heartbeat recovery.
6. Deploy the exact tested commit to live Worker.
7. Rename and tidy remaining resources, preserving live database and credentials.

## Current GitHub position — authoritative

- Repository: `neillwilliammartin-web/rusty-engineering-record`
- The single candidate PR **#108** is merged.
- Candidate branch before merge: `rusty-single-live-candidate-20261212`, tested source head `99c326ffd89fdaaac0bd9122bb0ea8808d718d4a`.
- Merge commit on release branch: `9d569788272190e4bd13f55ea01f3b3a657cf6ee`.
- Current release/candidate branch: `rusty-production-release-20261211`.
- Latest runtime/workflow code commit: `0f7320b4f9ca3d9c32742811bd4f350117e55abe`. Later branch commits only update this resume record; fetch the current branch head before work.
- Commit `0f7320b...` changes only `.github/workflows/deploy-isolated.yml`: downstream isolated department, outbound-network, and D1-recovery checks now run with `if: always()`, so a failed real-AI proof does not hide independent results.
- Source CI run `49001197724` on exact head `0f7320b...` succeeded: **901 tests passed, 0 failed, 0 skipped**.
- This full suite includes passing Neuron budget/replay checks, verification parser tests, profile alternation, notification handling, drafting policy, research priority, and heartbeat recovery tests.
- The latest PR diff touched 14 files: release workflow/config, verification parser and tests, runtime factory, isolated test harness, and resume record. No D1 migration was added by PR #108.
- Do not create another candidate PR. Continue from the release branch and this exact head.

## Cloudflare resources — last verified

### Live Worker
- Name: `rusty-moltbook-live`
- Production D1: `rusty-balls-v1-live`, ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- Bindings include Workers AI and the existing `MOLTBOOK_API_KEY` secret. The secret value was not read.
- Public actions remain enabled as configured for live.
- Cron remains `15,45 * * * *`.
- Latest deployment still shows 2026-12-12 10:19:59 UTC. The candidate has **not** been deployed live.
- A read-only Cloudflare check after the release attempt confirmed the D1 ID, secret binding, and Cron are unchanged.

#- Current live D1 operation mode (read-only verified): `mode=paused`, `pausedFromMode=normal`, `pausedAt=2026-12-12T16:29:42.912Z`, `stopReason=allowance-exhausted`, version `622`, no pending normal slots, active logical heartbeat `rusty-normal-20261212154500000`.
- Pause reason: "Temporary safety hold: unverified public comments observed; keep heartbeat work paused until verification and drafting pass the 9/10 release gate."
- Cloudflare telemetry confirmed the 16:45:46 UTC Cron fired. Its result was `preflight=true`, `operationMode=paused`, `status=stay-off`, `reason=allowance-exhausted`, `stepCount=0`, `publicWrites=0`. Cron scheduling is working; the deliberate safety pause is blocking work.
- The current Worker preflight and `decideWorkerSchedule` both skip a paused state indefinitely. `resumeOperationMode` exists as a pure helper, but no production Worker path or release workflow currently calls it. Do not clear the pause now. After exact-SHA isolated verification and drafting pass and the candidate is deployed, perform a version-checked resume from version 622, preserving the active heartbeat and held work. The next scheduled runtime can then close the over-60-minute heartbeat as completed-with-holds before starting a fresh normal heartbeat.

## Isolated Worker
- Name: `rusty-isolated-test-worker-20261209`.
- Isolated D1 ID: `beef045c-1d5a-416d-b76b-0468a1065167`.
- Isolated KV ID: `f5d978ef948d4d09a92e8ef26c6a4c34`.
- Workers AI binding present; public actions disabled; outbound network guard enabled; no recurring Cron.
- Latest isolated deployment from run `49001260860` used Worker version 467. The one-run diagnostic token was revoked and its binding was confirmed absent.
- Isolated D1/KV are separate from production. No production D1 write was made during the isolated run.

## Latest test and isolated-runtime evidence

### Offline suite
- Source CI `49001197724`, exact source `0f7320b...`: **901 pass, 0 fail, 0 skipped**.
- Relevant passing tests include:
  - `scheduled heartbeat slots select the correct alternating research profile end to end`
  - `alternating profiles split optional research feeds while discussion discovery runs on both`
  - `agent discovery is profile A only and conversations are profile B only`
  - `held notification work does not starve independent research or discovery`
  - `research-created community work can proceed while a notification reply remains held`
  - notification inbox sync, stable IDs, duplicate suppression, held replies, retry cooldown, and no-resend recovery
  - actual D1 heartbeat recovery after a failed scheduled post without duplicate publication
  - integrated 24-hour replay of 96 Cron wakes, all writing lanes, AI allowance, timing, recovery, and shared-use concurrency
  - one-day AI Neuron budget and verification budget coverage
- These are automated tests/replays, not proof that real Moltbook profile/inbox endpoints were reached from the isolated Worker.

### Isolated Cloudflare run 1
- Run `49000805983`, candidate source commit `9d569788...`, deployed isolated Worker version 464.
- Full offline suite passed 901/901.
- Scheduled handler ran safely; public writes 0.
- Real Workers AI verification failed before any answer was submitted: 2 AI calls, both provider `AiError` classified as usage-budget; status quarantined; verification API calls 0; learning record saved.
- Diagnostic token was revoked and binding confirmed absent.
- The production release gate correctly refused promotion because exact-SHA isolated proof was missing.

### Isolated Cloudflare run 2
- Run `49001260860`, candidate source commit `0f7320b...`, deployed isolated Worker version 467.
- Offline suite passed.
- Scheduled handler passed with one bounded step and zero public writes.
- Real verification again failed because Cloudflare Workers AI returned `daily-neuron-quota-exhausted`; Rusty quarantined safely, made no verification submission, and saved the failed learning record.
- The department smoke confirmed D1/KV reads, notifications and research departments ready, public actions disabled, and external fetch attempts 0. Drafting could not be exercised: the provider returned `daily-neuron-quota-exhausted`; comment and notification draft smoke were not run.
- The isolated outbound-network proof passed; the isolated D1 persistence/recovery replay passed.
- Diagnostic token was revoked. No recurring Cron exists on the isolated Worker.
- Do not make more real Workers AI attempts while the account quota is exhausted. Wait for the provider's daily quota to replenish; do not purchase quota or switch to paid services.

### Neuron quota diagnosis
- The isolated D1 ledger reset affects only the isolated database; it does not reset Cloudflare's account-level Workers AI allowance.
- The real-AI error is provider-side, not a parser rejection or local reservation failure: the AI wrapper was entered twice and both calls threw `AiError`; the writing self-test independently identified `daily-neuron-quota-exhausted`.
- Cloudflare's published pricing page says Workers AI Free includes 10,000 Neurons per day and documents a 00:00 UTC reset. Reports in Cloudflare's own docs issue tracker describe enforcement sometimes continuing beyond midnight as if it were a rolling 24-hour window. Do not assume midnight alone; wait for a successful inference before retrying. Sources: https://developers.cloudflare.com/workers-ai/platform/pricing/ and https://github.com/cloudflare/cloudflare-docs/issues/34137
- A read-only snapshot of live D1 usage showed 92 reservations today and approximately 8,890 reserved Neurons across all buckets. The candidate's tested daily working budget is 3,500 Neurons with a 6,500 safety reserve. These live reservations were created by the older deployed Worker; do not delete or rewrite them. After promotion, candidate bucket limits will apply to the same live ledger, so some AI work may remain held until the usage window clears.
- A separate read-only last-24-hour query showed 80 measured verification calls, 58 measured notification-reply calls, 37 measured initial-discussion calls, and other AI calls. The last recorded live AI reservation was at 16:17 UTC on 2026-12-12 (latest measured batch at 14:16 UTC). This is consistent with the older live Worker using far more AI calls than the candidate's planned daily workload; it does not prove that all account-level quota usage came from Rusty.
- The solver requests 192 output tokens. The 512-token setting on its accounted runner is only a maximum ceiling; it does not override the solver's 192-token request. Do not raise the solver output cap to work around quota.
- Do not make more real Workers AI attempts while the account quota is exhausted. Do not purchase quota or switch to paid services.

## Release blockers — do not deploy live

1. Real Workers AI verification has not passed on the isolated Worker because the Cloudflare account's daily Neuron quota is exhausted.
2. The isolated runtime department step has a quota-handling bug: its quota-only branch still requires `.ok == true`, while the self-test correctly returns `.ok == false` when real AI drafting is unavailable. It should report infrastructure health and quota-blocked writing separately, without marking writing as passed.
3. The live D1 has a deliberate paused safety state for unverified public comments. It must remain paused until the exact-SHA real verification and drafting gate passes. After deployment, resume it with an optimistic version check (current version 622), preserving the active logical heartbeat and all held work.
4. The controlled production workflow first requires an exact-SHA isolated proof artifact. Its older byte-equality component-proof is only a fallback for the special D1 batching hotfix; it is not used when the exact-SHA proof exists. Do not remove or weaken the exact-SHA proof gate.
5. Controlled production run `49000740182` failed at the exact-SHA isolated proof gate. Its live-deploy step was skipped.
6. Controlled production run `49001197683` also failed at step 10 (exact-SHA isolated proof). Steps 11–20, including deployment and live binding checks, were skipped. The live Worker has not been changed.

## Next actions on resume

1. Reread this record; fetch current release branch head, source CI, isolated run, controlled release run, and live Worker settings/deployments.
2. Do not make further real Workers AI calls until the provider quota has genuinely replenished. Cloudflare documents 10,000 free Neurons/day and a 00:00 UTC reset, but issue reports describe rolling-window enforcement; the last recorded live AI use was 16:17 UTC on 2026-12-12. Try one planned isolated proof after 00:00 UTC only if safe; if still blocked, wait until at least 24 hours after the last recorded live AI use and confirm with one planned run. Do not repeatedly probe.
3. Fix the isolated quota-only department branch so infrastructure health can pass while writing remains explicitly **blocked by provider quota**; do not mark real drafting as passed. Keep the real verification challenge mandatory for release proof.
4. At the next available quota window, run isolated validation against the current exact release SHA. Require two independent real-AI parses, one correct verification submission, saved learning, public writes disabled, and zero external fetches. Verify real drafting/notification reply smoke in the same run.
5. Use the already-green offline suite as evidence for profile alternation, inbox pagination, held-reply independence, retry timing, research priority, and heartbeat recovery. Keep these distinct from real Moltbook reads, which the isolated network guard deliberately blocks.
6. Require a successful exact-SHA isolated proof artifact before controlled production can proceed. Then re-run exact artifact checks, full suite, dry-runs, no-migration check, and release-head recheck. Deploy only the exact tested artifact to `rusty-moltbook-live`.
7. After deployment and proof, resume the live operation mode with a version-checked update from the known paused state (expected version 622; verify it has not changed). Preserve `activeLogicalHeartbeat`, queued work, and held jobs; do not clear them manually. Verify the next Cron closes the aged heartbeat safely and starts fresh work.
8. After live recovery, verify bundle hash, D1 and secret bindings, 100% traffic, Cron unchanged, and stable heartbeats. Only then rename Workers and tidy confirmed retired resources. Preserve live D1 and credentials.

## Resume instruction

After a stream interruption, read this file first, then revalidate current GitHub and Cloudflare state. Continue at the first incomplete action above. Never restart the investigation from scratch, and never treat a green offline suite as proof of real-AI verification.
