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
- Current branch head at checkpoint: `0f7320b4f9ca3d9c32742811bd4f350117e55abe`.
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

### Isolated Worker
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
- A read-only snapshot of live D1 usage was taken; no data was changed. The live ledger shows today's AI reservations across the writing and verification buckets, while the provider independently reports its daily quota exhausted.
- Do not weaken verification checks or label the real-AI test passed because the quota is unavailable.

## Release blockers — do not deploy live

1. Real Workers AI verification has not passed on the isolated Worker because the Cloudflare account's daily Neuron quota is exhausted.
2. The isolated runtime department step has a quota-handling bug: its quota-only branch still requires `.ok == true`, while the self-test correctly returns `.ok == false` when real AI drafting is unavailable. It should report infrastructure health and quota-blocked writing separately, without marking writing as passed.
3. The controlled production release workflow has an older component-proof check that compares `src/platform/moltbook-verification.js` byte-for-byte with a prior proof artifact from run `48923410300`. That check rejects the current parser fixes (`src/platform/moltbook-verification.js differ`). Inspect this gate carefully. A successful exact-commit isolated proof should be the authoritative proof of the changed solver; do not remove safety checks unless the exact-SHA proof is required and validated instead.
4. Latest controlled production run `49000740182` failed at the exact-SHA isolated proof gate. Its live-deploy step was skipped.
5. New controlled production run `49001197683` was still in progress at the last read, waiting at step 10 for exact-SHA isolated proof. Recheck its final state. The live Worker has not been changed.

## Next actions on resume

1. Reread this record; fetch current release branch head, source CI, isolated run, controlled release run, and live Worker settings/deployments.
2. Inspect the complete controlled-release step that requires the previous component proof. Replace only the obsolete byte-equality dependency if the current exact-SHA isolated proof artifact fully proves the updated solver; retain all checks for real AI verification, writing, no external network, zero public writes, D1 replay, and exact Worker version.
3. Fix the isolated quota-only branch so a known provider quota block is reported as **blocked**, not as a successful draft test, while infrastructure, outbound guard, scheduled handler, and D1 replay checks can still complete. Keep the real verification step mandatory for release proof.
4. Avoid further isolated AI calls until Cloudflare's daily quota replenishes. At the next available quota window, run the isolated proof once against the current exact release SHA. Require Rusty to solve the challenge using real Workers AI, save learning, submit exactly one correct answer, and keep public writes disabled/external fetches at zero.
5. On that same isolated run, verify real draft generation, notification reply drafting, research, scheduled work, and the no-network boundary. Use offline tests for alternating profiles, inbox pagination, held-reply independence, retry timing, and heartbeat recovery; clearly distinguish those from live platform reads.
6. Require a successful exact-SHA isolated proof artifact before the controlled production workflow may proceed. Verify its immutable bundle, run full suite and dry-run, check no unreviewed D1 migration, recheck release head, then deploy exact tested artifact to `rusty-moltbook-live`.
7. After live deployment, verify bundle hash, D1 and secret bindings, 100% traffic, Cron unchanged, and stable heartbeats. Only then rename Workers and tidy confirmed retired resources. Preserve live D1 and credentials.

## Resume instruction

After a stream interruption, read this file first, then revalidate current GitHub and Cloudflare state. Continue at the first incomplete action above. Never restart the investigation from scratch, and never treat a green offline suite as proof of real-AI verification.
