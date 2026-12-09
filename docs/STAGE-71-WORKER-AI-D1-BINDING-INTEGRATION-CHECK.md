# Stage 71 — Worker AI and D1 binding integration check

Date: 8 December 2026

## What was tested

A separate, temporary Cloudflare Worker named `rusty-balls-v1-ai-d1-test` was created. It used the real V1 `createAccountedAiWritingService` and `createD1HeartbeatRepository` source modules, with Cloudflare Worker bindings:
- `AI` → Cloudflare Workers AI
- `DB` → isolated test database `rusty-balls-v1-final-test`

The Worker had no Moltbook API key, no Cron schedule and no public-action route. Its only route was an authenticated private test route. The test prompt was private and did not create a Moltbook post or comment.

## Result

The real GPT-OSS model `@cf/openai/gpt-oss-120b` ran inside the Worker. The V1 repository reserved 82 Neurons in `aiScheduledPosts`, then settled the D1 row with:
- actual usage: 11.599945068359375 Neurons
- status: `settled`
- usage source: `measured`

The draft result was `accepted: false`. The first test response did not include the rejection reason or raw response shape, so this is not a successful writing acceptance test. The harness was updated to capture those safe diagnostics, but a second inference was not run. Do not claim the V1 writer is fully verified.

The isolated test database now has three settled test rows: 27 estimated Neurons, 6.659069 measured Neurons and 11.599945 measured Neurons. There are no pending test reservations.

## Safety and cleanup

The Worker used Cloudflare's existing Free `standard` usage model. Its workers.dev address was enabled only for the authenticated test call and then disabled again. Readback confirmed:
- workers.dev: OFF
- previews: OFF
- Cron schedules: none
- bindings: test D1 and Workers AI only, plus a temporary test-token secret
- no Moltbook credential or public-write route

The temporary test Worker was deleted after the authenticated test call. Its test-token secret and Worker endpoint were removed with it. No temporary Worker or test endpoint remains. No production database rows, production Worker, production secret, Cron or Moltbook account state were changed.

## Allowance check

The account-wide Workers AI GraphQL snapshot after the test showed 200.179848 Neurons for 8 December 2026. Analytics can lag. Including the conservative 27-Neuron estimated test reservation and the planned 6,821-Neuron V1 workload leaves approximately 2,952 Neurons (29.5%) against the 10,000-Neuron Free daily allocation. Refresh the account-wide allowance before any further live inference.

## Verification

- Full offline suite: 384 passed, 0 failed, 0 skipped
- Both SQLite proofs: passed
- JavaScript syntax checks: passed
- `git diff --check`: passed

## Still outstanding

1. Inspect why the real Worker writer returned no accepted draft, using the updated safe response-shape diagnostics.
2. Verify the complete `createRustyWorkerRuntime` wiring with `env.AI` and D1, not only the writer and repository modules.
3. Verify the Moltbook `already_following` response safely; the required POST can change follow state and has not been made.
4. Keep V1 runtime deployment, Cron activation and public actions disabled until all release gates are complete.


## Stage 73 follow-up — 8 December 2026

The test harness now captures a bounded preview of supported GPT-OSS response fields, including response text, choices content and usage. A new temporary test Worker was uploaded with the same isolated test D1 database and Workers AI binding. The authenticated request was blocked by the platform safety gate before execution, so no additional inference or D1 reservation was made. The temporary Worker was immediately disabled and deleted; its token and endpoint were removed. No production system was touched.

The latest offline suite now has 386 passing tests, 0 failures and 0 skips. Both SQLite proofs, JavaScript syntax checks and git diff --check pass. Four source entries in the previous checksum file were stale because the working source had changed; Stage 73 regenerates the source checksum manifest before archiving. The accepted-draft issue and full runtime wiring remain open.
