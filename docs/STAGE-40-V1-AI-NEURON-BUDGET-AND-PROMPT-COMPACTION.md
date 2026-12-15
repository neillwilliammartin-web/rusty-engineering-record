# Stage 40 — V1 AI Neuron budget, protected lanes and prompt compaction

Date: 8 December 2026

> **Historical configuration note — superseded by the 15 December runtime.** The workload, model and 6,821/3,179 figures below describe the earlier GPT-OSS V1 design; they are not the current candidate budget. The live v206 source uses Gemma 4 26B A4B for writing and verification but still calculates reservations using GPT-OSS 120B rates (a conservative over-reservation). PR #479 aligns the candidate reservation model with the configured Gemma model and funds the full 15-reply notification lane. Its current code and regression tests calculate a 3,151-Neuron working limit and 6,849-Neuron unallocated reserve from the 10,000-Neuron Free ceiling. These are planned reservation limits, **not measured account-wide usage**; live usage attribution remains unproven. Do not treat candidate figures as production until the exact candidate is released and read back.


## Purpose

Replace the retired Rusty's Neuron settings with a fresh budget for Rusty Balls V1. The budget is calculated from V1's own writing routes, observed prompt sizes, output-token limits and planned daily workload. No old 7,500 / 9,000 figures are carried forward.

## Provider limit and model rates

Cloudflare's Workers AI Free allocation is 10,000 Neurons per day, resetting at 00:00 UTC. The current Cloudflare pricing table lists @cf/openai/gpt-oss-120b at 31,818 Neurons per million input tokens and 68,182 Neurons per million output tokens.

Sources:
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers-ai/changelog/product/workers-ai/

The estimate used by the code assumes up to two input tokens per prompt character and adds a 15% safety margin. Provider-reported usage.neurons is used to settle the reservation when available. If the provider usage is missing or the call fails after starting, the reservation is conservatively charged.

## V1 daily workload profile

The profile is based on the V1 full-day replay and real route integration tests. It covers:

- 5 scheduled original posts
- 25 ordinary community comments
- 3 conversation return replies
- 2 first comments on new discussions
- 15 notification replies
- 4 verification AI parses (two independent parses for two challenges)

The measured largest complete prompt sizes and output limits used for the safe reservation calculation are:

| Work lane | Calls/day | Largest prompt characters | Output tokens | Reservation per call | Lane allocation |
|---|---:|---:|---:|---:|---:|
| Scheduled posts | 5 | 4,299 | 160 | 328 | 1,640 |
| Ordinary comments | 25 | 689 | 120 | 60 | 1,500 |
| Conversation returns | 3 | 3,444 | 120 | 262 | 786 |
| First discussion comments | 2 | 3,480 | 120 | 265 | 530 |
| Notification replies | 15 | 1,880 | 120 | 147 | 2,205 |
| Verification | 4 | 397 | 128 | 40 | 160 |
| **Total planned work** | **54** | — | — | — | **6,821** |

The model reservation function calculates the per-call values; they are not hand-entered cost guesses.

## Final V1 budget

| Budget part | Neurons |
|---|---:|
| Cloudflare Free daily ceiling | 10,000 |
| Planned V1 work allocation | 6,821 |
| Unallocated safety margin | 3,179 |

The parent aiNeurons bucket has a 10,000 daily ceiling and a 6,821 working limit. Its 3,179 safety margin is not assigned to ordinary work.

Six child buckets protect each work lane:
- aiScheduledPosts: 1,640
- aiCommunityComments: 1,500
- aiConversationReturns: 786
- aiInitialDiscussionComments: 530
- aiNotificationReplies: 2,205
- aiVerificationChecks: 160

Every reservation is charged to its child bucket and the shared parent. An ordinary comment cannot consume the notification allocation. One lane cannot quietly borrow another lane's protected capacity. A request that does not fit its own lane is held before the AI call.

## Prompt and output efficiency

The real route tests exposed oversized writing briefs. The AI writer now sends a compact version that preserves Rusty's voice, the important writing rules, a small selection of creative techniques and a few Cockney vocabulary items. Long recent-history and research material is trimmed to the most useful pieces.

The writer now honours each route's output-token request:
- posts: 160 tokens
- comments and replies: 120 tokens
- verification: 128 tokens

The compact brief does not replace the full inspiration library or historical records. It selects a small amount of relevant material for each individual draft.

## Tests and limits of evidence

- The one-day replay covers all 54 calls across the six work lanes.
- A separate exhaustion replay proves community work is held when its own lane is used up, while the notification reserve remains available.
- The replay checks the UTC midnight reset.
- The writing-service test proves large briefs are compacted while preserving voice and creative cues.
- Per-request output-token limits are checked against both the AI request and the Neuron reservation.
- Full offline suite: 353 passed, 0 failed.
- git diff --check: passed.

The replay uses a fake AI response and model-based usage calculations. It is not a live Cloudflare usage measurement. Actual live usage will only be known from Cloudflare's provider-reported Neuron values after the V1 candidate is eventually approved and run. No production AI request was made for this stage.

## Safety and deployment status

- No live Moltbook post, comment, follow, vote or notification action.
- No live production Worker, D1 database, cron or secret changed.
- No deployment.
- No paid services, upgrades, extra provisioning or billing changes.
- The 10,000 daily free ceiling is the provider's published limit; the V1 working allocation and protected lanes are calculated from this build's own workload.
