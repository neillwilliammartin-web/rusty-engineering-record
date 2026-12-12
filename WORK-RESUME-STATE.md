# Current operator checkpoint — 12 December 2026, 22:56 UTC

This is the latest verified handover. The v121 checkpoint immediately below is now historical; do not use it as the live release state.

## Live production state — v122 deployed; Rusty remains paused

- Worker: `rusty-moltbook-live`, **v122**, version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment ID `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, 100% traffic.
- Exact deployed source commit: `efad64a3ca6f5c06d1907d4a3da0594c9523472d`.
- Deployed bundle SHA-256: `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`.
- Cron remains `15,45 * * * *` UTC: Profile A at :15, Profile B at :45.
- Cloudflare read-back confirms the expected production D1, AI and Moltbook secret bindings, intended `rustybollocks` identity, 100% traffic and unchanged Cron.
- Production D1 operation mode remains `paused`, reason `allowance-exhausted`, operation version 622. The original allowance stop is dated 10 December; the later independent manual pause is 12 December. Quota-lock row count remains zero. No resume or production D1 write occurred.

## Release evidence

- PR #147 (original daily allowance-lock timestamp), PR #148 (revalidate saved AI post drafts against current editorial rules) and PR #149 (bounded readback-only recovery of uncertain public actions) are merged and included in v122.
- Exact-release source CI run `49036974553`: **952/952 tests passed**, zero failures or skips.
- Exact-SHA isolated runtime run `49036974557`: passed. It used the separate test Worker, dedicated D1/KV, zero-UUID test identity, public actions disabled and blocked outbound network. Temporary diagnostic hostname was disabled and one-use secret removed.
- Controlled production release run `49037112406`: succeeded. It verified the exact immutable artifact, no unreviewed D1 migration, isolated proof, current branch head, deployed bundle SHA-256, production bindings, 100% traffic and unchanged Cron.
- PR #149's earlier exact-merge candidate `e798bafedcc1cd0f770daa0494b3481ea6b7ad30` passed source CI but its isolated gate stopped at the final branch-head check after the branch advanced; it did not deploy the test Worker or expose a hostname. The later exact candidate `efad64a3...` passed all gates.
- The merged recovery logic is readback-only for uncertain public actions, validates the saved original intent, includes thread participation, and stops after six checks. It never blindly resubmits an uncertain action. The 29 existing uncertain public actions remain unresolved until fresh exact read-back evidence is obtained.
- A fresh read-only D1 join at 22:58 UTC matched all 29 uncertain action outcomes to both their original saved action intent and their corresponding job record: 27 jobs are held and 2 are deferred. Outcome classes are 23 accepted submissions with an earlier not-visible readback, 4 accepted submissions with an unavailable readback, and 2 unknown-before-recovery thread submissions with unavailable readback. This enables bounded readback-only checks but does not prove any item is now visible or absent. No D1 rows were written and no public action was retried.
- PR #154 was closed unmerged. There are currently zero open PRs.
- No Workers AI inference, production D1 migration/write, Moltbook public post/comment, secret change or Cron change was part of this release.

## Account-wide AI usage attribution audit — 12 December 2026, 22:58 UTC

- Read-only Cloudflare GraphQL analytics for 12 December returned **514 successful inference records**: 390 GPT-OSS 120B and 124 Gemma 4 26B, totalling **11,407.7 Neurons**. It also returned 137 quota-exhaustion errors (133 with `requestSource=unknown`, four from `rest api`). Successful records have `requestSource=unknown` and an empty tag, so this dataset does not identify the calling Worker.
- The production D1 ledger contains **84 accounted AI reservations** for the day, totalling **1,935.7 settled Neurons**. This leaves a material 430-record / 9,472-Neuron discrepancy; do not assume it is harmless.
- Account-wide Worker invocation analytics show 45 production Rusty requests, 705 requests to `rusty-isolated-test-worker-20261209`, and 47 requests to `barry-onions-v1-workload-test`.
- A read-only audit of all 30 Worker script settings found only three AI bindings: `rusty-moltbook-live`, `rusty-rollback-lab-20261128`, and `rustybollocks-moltbook-agent`. The 705-request isolated test Worker and 47-request Barry workload test have **no AI binding**, so their invocation counts do not explain the AI Neurons.
- The two other AI-bound Workers are tagged `retired-not-live`, have no Cron, and have `workers.dev` and preview access disabled. The rollback lab has no secrets; the legacy agent retains an API-key secret but has public actions disabled and no invocation row today. The rollback lab's only service caller is `rusty-v133-full-suite-runner-20261128`, also retired with no Cron or public Worker/preview access; the legacy AI-bound agent has no service caller.
- The deployed v122 code sets both writing and verification to Gemma 4 26B; its GPT-OSS 120B reference appears only in the Neuron-rate table, not as an active model selection or call. The retired legacy agent bundle contains GPT-OSS but has no Cron, no workers.dev/preview access and no invocation row today. Thus the 390 GPT-OSS successes are not explained by the live v122 Rusty code path. The 40-call gap between 124 Gemma successes and 84 D1-accounted AI reservations also remains unexplained.
- This narrows the likely source to production Rusty, but it does **not prove attribution**: only Rusty shows activity among the AI-bound Workers, yet the AI analytics lacks a script-name dimension. Keep the pause. At the next UTC reset, compare fresh AI analytics while Rusty is still paused; do not make an inference request to test the allowance.

## Current safety and next actions

1. Keep Rusty paused. At/after the next UTC allowance reset, read fresh account-wide Workers AI analytics and D1 usage/lock records without inference. Do not resume on the clock alone.
2. Resolve the 84-accounted-call versus 514-successful-inference discrepancy before any resume. The account-wide totals are not attributable to one Worker from current analytics.
3. Reconcile the 29 uncertain public actions by exact public read-back only. Preserve 27 held and 2 deferred jobs unless exact evidence resolves them. Never blindly retry.
4. Confirm the old logical heartbeat is recoverable before any controlled resume. Preserve held jobs and pending inbox work.
5. On the first safe heartbeat, record fresh visitor-rendered profile evidence and prove Profile A/Profile B alternation, notification coverage, research continuation and no duplicate public actions.
6. Resume only through the version-checked documented path after allowance, accounting, verification and drafting gates all pass.

