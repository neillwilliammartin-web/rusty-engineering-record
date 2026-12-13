# Historical Workers AI usage reconciliation — 13 December 2026

## Status

**Partially attributed; not fully reconciled. Production must remain paused.**

The 12 December account-wide Workers AI usage is materially higher than the production Rusty D1 reservation ledger. The historical isolated-test Worker is now identified as a likely contributor to Gemma usage, but the 390 successful GPT-OSS 120B inferences still have no proven caller. Cloudflare's account-level AI analytics do not expose a calling Worker/script dimension for these records, and the historical isolated D1 usage ledger was reset between test runs.

## 12 December account-wide totals

Read-only Cloudflare GraphQL aiInferenceAdaptiveGroups for 2026-12-12 returned:

| Model / outcome | Count | Neurons | Attribution |
|---|---:|---:|---|
| @cf/openai/gpt-oss-120b success | 390 | 10,675.46 | requestSource=unknown, empty tag |
| @cf/google/gemma-4-26b-a4b-it success | 124 | 732.236 | requestSource=unknown, empty tag |
| **Successful total** | **514** | **11,407.696** | No calling Worker dimension |
| Failed inference events | 137 | 0 | 115 Gemma, 9 GPT-OSS, 9 GLM, plus 4 GPT-OSS REST API failures |

The GPT-OSS aggregate is adaptively sampled. Its reported 390 count has a 95% confidence interval of 365–414; the 10,675.46 Neuron sum has a 95% interval of 10,001.46–11,349.45. The Gemma group reported 124 successes and 732.236 Neurons.

The production D1 ledger contains **84 AI reservation records** for 12 December, with **1,935.72 settled/estimated Neurons**. This leaves a material difference of **430 more successful account-wide inference events than D1 reservation records** and **9,471.976 Neurons** outside the live ledger. The 137 failed account-level events are additional to the successful total; reservation records are not a one-to-one attribution map.

## Historical isolated-test activity

The current isolated Worker is rusty-isolated-test-worker-20261209. Its current settings have no AI binding, no Cron schedule, disabled workers.dev and preview access, and no diagnostic secret. Its current deployment is not a live production agent.

Historical read-back shows that this Worker had materially different earlier versions:

- Cloudflare version history lists 128 versions created between 03:38:35 and 17:20:14 UTC on 12 December.
- Sampled version manifests (including versions 344, 354 and 471) include an AI binding.
- Those sampled versions also show the isolated safety settings: outbound network blocked, public actions disabled and a zero/test agent identity.
- Account-wide Worker invocation analytics show 701 successful fetch requests and four successful scheduled invocations for this isolated Worker on 12 December, plus one cancelled scheduled invocation. The fetch requests span 174 Worker versions.
- The isolated D1 database currently has no durable AI reservation history. The earlier validation workflow reset its isolated daily usage ledger between runs, so it cannot be used to reconstruct the account-level total.

The old isolated Worker exposed diagnostic routes such as /d1-replay and /network-self-test. These used the AI binding while remaining isolated from public writes and outbound network. This is a credible source of some unaccounted Gemma usage.

However, sampled isolated Worker bundles set both the writing and verification defaults to Gemma 4 26B. The GPT-OSS 120B identifier appears in the Neuron-rate table, but not as a default model or an explicit model call in those sampled bundles. The live production Worker versions inspected for 12 December also defaulted to Gemma. Therefore the isolated-test history does **not** explain the 390 GPT-OSS successes on the evidence currently available.

## Other Worker evidence

- The live rusty-moltbook-live Worker had 47 scheduled invocations on 12 December. Its D1 ledger contains the 84 AI reservation records above.
- The retired rollback-lab and legacy-agent Workers had no invocation rows on 12 December in the account-wide Worker invocation dataset. They remain non-live and have no Cron.
- The current Worker inventory and version read-backs do not establish a successful GPT-OSS caller. The four REST API failures do not prove that the successful GPT-OSS requests came from REST API.
- The successful AI analytics records have empty tags and requestSource=unknown; there is no supported field to join them directly to a Worker version or GitHub Actions run.

## Conclusion

The historical isolated-test workflow is a credible contributor to the unaccounted Gemma usage. It is **not** a proven explanation for the full discrepancy. The 390 GPT-OSS successes (10,675.46 Neurons, adaptively sampled) remain unattributed, and the exact split of the 124 Gemma successes between live Rusty and isolated tests is not proven.

Do not relabel the discrepancy as resolved, do not assume it is harmless test usage, and do not resume production until the GPT-OSS source and the remaining account-wide attribution are supported by evidence. If historical Worker/script attribution is no longer available, retain this as an unresolved account-level discrepancy and seek Cloudflare-side usage attribution rather than inventing a per-run allocation.

## Safety state after release — 13 December

- Production Worker v123 is deployed at 100% traffic from source commit 35b8fd4c50273f61f103cf89f1efee1be61f9423.
- Deployed version ID: 5e757f4f-f60c-4b5d-97f3-de7cab78bbac.
- Deployment ID: 18f1ce2c-5960-455d-b9b9-800ead266cba.
- Deployed index.js SHA-256: 456476040ae32971638096634f55715c2716800c9febeaaa070a6698b02ca44d.
- Production Cron remains 15,45 * * * * UTC.
- Production D1 operation mode is paused, stopReason=safety-hold, pausedFromMode=safety-hold, operation version 627.
- The mode was unexpectedly read as normal at 01:12:13 UTC, version 625, after the previous pause. No corresponding live/HQ Worker invocation, heartbeat event or account audit event was found for that interval. The cause is unattributed. It was restored to paused at 01:13:46 and then made non-resumable through the ordinary HQ/manual-resume path by setting pausedFromMode=safety-hold.
- The 01:15 Cron wake executed v123 but produced no heartbeat report, action intent/outcome, new AI reservation or Workers AI inference. Account-wide Workers AI analytics for 13 December remained at zero at the time of read-back.

## Required before any restart

1. Identify the source of the GPT-OSS 120B usage or obtain Cloudflare-side attribution. Do not infer it from model-rate tables or isolated test activity.
2. Resolve the nine existing pending-verification posts through a valid platform-side resolution. Their individual post pages are visible, but their verification status remains pending; none appears in the visitor-visible author Posts list. The original challenge answer/code was not retained in D1 or returned by the current post API, and no safe challenge-reissue read endpoint was found. Do not repost them.
3. Keep the two accepted scheduled submissions without remote IDs quarantined. They have no definitive public read-back; do not retry.
4. Investigate the unexplained production operation-mode change. Keep pausedFromMode=safety-hold; do not use the HQ resume control.
5. Only then repeat final release checks and conduct a version-checked controlled restart.
