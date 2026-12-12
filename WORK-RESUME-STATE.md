# Rusty Work Resume State

**Last checkpoint:** 2026-12-12 16:55 UTC  
**Purpose:** One reliable place to resume Rusty work after a ChatGPT stream interruption. This file is operational state, not a release approval.

## Non-negotiable working rules

1. Before any Rusty work session, read this file and the latest GitHub branch/PR/workflow state. Do not rely on conversation memory alone.
2. Before every code, workflow, Cloudflare configuration, deployment, rename, or cleanup change, reread this file and fetch the exact current file/resource state. Never edit against a stale SHA or assumption.
3. After every material change or test/deployment result, update this file with the new commit SHA, run ID, result, and next action.
4. Keep one candidate branch and one candidate PR. Do not create another candidate branch, PR, worker, database, or paid service unless a specific blocker requires it.
5. Work only with GitHub and Cloudflare for this project. Do not use Floor or Render. Do not introduce spend.
6. Never expose or copy secret values into logs, commits, chat, or this file. Preserve existing production credentials and live D1 data.
7. Do not deploy to the live Worker until the exact candidate commit has passed all offline tests, isolated real-AI verification, isolated runtime checks, and the release workflow's exact-artifact checks.
8. Do not delete a resource until its role, dependencies, live traffic, database, credentials, and rollback relevance have been checked.

## User's required completion order

1. Consolidate the candidate against the current deployment workflows.
2. Fix every failing test, including the Neuron-budget and verification tests.
3. Run the complete automated test suite.
4. Deploy to the isolated Worker and have Rusty solve real verification challenges himself.
5. Verify drafting, research, notifications, scheduling, alternating profiles, and heartbeat recovery.
6. Deploy the exact tested commit to the live Worker.
7. Rename and tidy the remaining resources, preserving the live database and credentials.

## Current GitHub position

- Repository: `neillwilliammartin-web/rusty-engineering-record`
- One candidate branch: `rusty-single-live-candidate-20261212`
- Latest candidate commit at checkpoint: `833242accb71e386f4938e3cff3226bd0da8c4be`
- One candidate PR: **#108**
- PR base: `rusty-production-release-20261211`
- PR base SHA last read: `d10c77bb98cfad030aa4811125ccd1c8db4264f2`
- PR was open and mergeable on the last read. Recheck before any merge.
- Latest workflow definitions are byte-for-byte aligned with `main`; the candidate `.github/workflows/deploy-isolated.yml` and `main` both have blob SHA `340352c1d84e84c145494eae04ffb20cd6c64579`. The isolated proof expects `@cf/google/gemma-4-26b-a4b-it`, matching the candidate verification/writing model. Workflow/YAML alignment passed in runs `49000140133` and `49000333074`.
- The candidate was last compared with `main` as 481 commits ahead and 183 behind. This is a large branch-history divergence: do not blindly merge all of `main`. Inspect changed runtime/workflow files and keep the release candidate deliberately scoped.

## Current Cloudflare resource identities

### Confirmed live Worker
- Name: `rusty-moltbook-live`
- Production D1 binding: `DB` -> database ID `7d3e71bd-77c5-4840-9e72-f38686a900b6` (database name shown in config: `rusty-balls-v1-live`)
- Workers AI binding: `AI`
- Existing Moltbook API credential binding exists as a secret. Never read or reveal its value.
- Public actions setting is enabled on live production.
- Cron last read: `15,45 * * * *`
- Most recent deployment shown at checkpoint: 2026-12-12 10:19:59 UTC, one version at 100% traffic.
- Do not change the live D1 ID, credentials, live-action setting, or Cron before an approved exact-candidate release.

### Confirmed isolated test Worker
- Name: `rusty-isolated-test-worker-20261209`
- Isolated D1 binding: `DB` -> `beef045c-1d5a-416d-b76b-0468a1065167`
- Isolated KV binding: `TEST_KV` -> `f5d978ef948d4d09a92e8ef26c6a4c34`
- Workers AI binding: `AI`
- Public actions disabled; outbound network guard enabled; zero-UUID test agent identity; no recurring Cron.
- The one-run diagnostic token was revoked by the isolated workflow, and the binding was verified absent in previous checks. Recheck before the next isolated run; the workflow should create/revoke its temporary token itself.

### Naming mismatch requiring continued care
- The live deployment workflow in the candidate was changed to target `rusty-moltbook-live`, matching the actual live Wrangler config and Cloudflare inventory/settings read.
- The previous candidate had references/tests for `rusty-balls-v1-staging-readonly`. One direct Cloudflare API lookup for that script returned 404 (“Worker does not exist”), while an earlier Worker architecture inspection had appeared to describe it. Treat this as unresolved historical inconsistency until fresh Cloudflare inventory, settings, and workflow evidence agree.
- Do not deploy to `rusty-balls-v1-staging-readonly`. The actual live target in the current production config is `rusty-moltbook-live`.
- No Worker has been renamed yet. Proposed plain names for final tidy are `rusty-live` and `rusty-test`, but do not rename until deployment and dependency analysis is complete. Renaming a Worker is a controlled migration, not a cosmetic edit.

## Latest test evidence and open defects

- Run `49000140133` at SHA `87149e6285b2afb9ddbd2a1d790f52e13d8a8ba0`: **901 tests, 900 pass, 1 fail**. The acceleration inheritance case and stale isolated test expectation were fixed; only the OCR-expanded speed-up case remained.
- Run `49000333074` at SHA `13c48f3ef3cefef1483d80b0a8b3d3d9b2eee69d`: **901 tests, 900 pass, 1 fail**; same final test at `tests/platform/moltbook-verification.test.js:762`.
- New diagnostic detail from run `49000333074`: source unit and operand A both correctly identify `*centimetre|/second`; `speedMagnitudeChange=true`; but `unitSignatureAfterEvidence` incorrectly infers `unitsB="*metre"` by scanning beyond the plain numeric evidence `fOoOuR, uMm` into trailing OCR question text. This creates the false unit conflict; it is not a failure to identify the original speed unit.
- Fix committed at exact candidate SHA `833242accb71e386f4938e3cff3226bd0da8c4be`: when `speedMagnitudeChange` is true, operands use only units explicitly quoted in their evidence. The parser no longer scans beyond a scalar evidence phrase and mistakes later question text/filler for a unit. Explicit conflicting units in operand evidence still remain detectable and rejected. For other challenge types, existing adjacent-unit recovery remains unchanged.
- CI for exact SHA `833242accb71e386f4938e3cff3226bd0da8c4be` has not yet appeared in the last read. Fetch the run and require the OCR speed-up test plus the full 901-test suite to pass.
- Neuron-budget tests were not among the failure set in runs `48999932615`, `49000140133`, or `49000333074`; each had only verification failure(s). Still explicitly review the dedicated Neuron budget/replay test files as part of the final green suite.

## What has not happened

- No deployment of this candidate to the live Worker.
- The isolated Worker has had recent deployments from earlier diagnostic work, but the current candidate SHA has not yet been proven end-to-end on it.
- No real verification proof for the current candidate has been completed.
- No live Worker rename, D1 rename, secret rotation, resource deletion, or final cleanup has been performed.
- No claim of “Rusty fixed” or “release ready” is justified yet.

## Next actions on resume

1. Reread this file; fetch current candidate branch head, PR #108, latest source-CI run, and Cloudflare identities.
2. Fetch CI for exact candidate SHA `833242accb71e386f4938e3cff3226bd0da8c4be`. Confirm the targeted noisy speed-unit case and full test suite. The latest failed-run diagnostics pin the defect to a false `unitSignatureAfterEvidence` fallback beyond a scalar speed-change operand; the candidate now suppresses that fallback only for explicitly grounded speed-magnitude changes.
3. If any test still fails, use the exact CI failure log and diagnostic fields, then update code and this checkpoint. Explicitly review `tests/replay/one-day-ai-neuron-workload.test.js`, `tests/replay/verification-budget-isolation.test.js`, and any Neuron/budget-related tests. Require zero failures and zero skipped tests for the full suite.
4. Only after CI is fully green, run the isolated deployment workflow for this exact SHA. Prove a live Workers AI verification challenge is solved by Rusty, with learning persisted, external network blocked, and public writes disabled. Verify isolated token cleanup.
5. Verify the remaining required runtime behaviour from automated isolated evidence and safe read-only/live telemetry: drafting, research, notifications, schedules, alternating profiles, held-reply independence, retry timing, inbox pagination, and heartbeat recovery.
6. Confirm the exact tested SHA and immutable artifact are what the controlled production workflow will promote. Deploy only that exact SHA to `rusty-moltbook-live`; verify deployed bundle hash, production D1 and secret bindings, 100% traffic, and unchanged Cron.
7. After stable live verification, rename Worker resources in a controlled sequence and tidy only confirmed retired resources. Keep production D1 and credentials intact. Update this file after every material step.

## Resume instruction

On a fresh or interrupted conversation, do not ask the user to restate the project. Read this file, then revalidate the live GitHub and Cloudflare state. Continue from the first incomplete action above. Never restart the work from the beginning or treat this checkpoint as proof that a task has passed.
