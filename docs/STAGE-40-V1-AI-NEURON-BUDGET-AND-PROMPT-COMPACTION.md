# Stage 40 — V1 AI Neuron budget, protected lanes and prompt compaction

Date: 8 December 2026

> **Historical/current distinction.** The 6,821/3,179 figures and workload table below describe the 8 December GPT-OSS prototype only. The current 15 December candidate uses Gemma 4 26B A4B for writing and verification. Its source-code rates are 9,091 input and 27,273 output Neurons per million tokens, with 1.1 input tokens per character and a 15% reservation margin. The current candidate budget is documented in the next section. All candidate figures are planned reservations, **not measured account-wide usage**; production usage attribution remains unproven.


## Current 15 December candidate budget — PR #479

This section supersedes the 8 December prototype figures for the current candidate. It is calculated directly from `AI_DAILY_WORKLOAD`, `MODEL_NEURON_RATES` and `estimateWritingReservation()` in the candidate source.

| Work lane | Calls/day | Prompt characters | Output tokens | Reservation/call | Allocation |
|---|---:|---:|---:|---:|---:|
| Scheduled posts | 10 (5 originals + 5 repair allowances) | 4,299 | 320 | 60 | 600 |
| Community comments | 18 | 2,500 | 256 | 37 | 666 |
| Community-comment repairs | 3 | 1,800 | 512 | 37 | 111 |
| Conversation follow-ups | 2 | 3,280 | 256 | 46 | 92 |
| Initial discussion comments | 10 | 2,500 | 256 | 37 | 370 |
| Notification replies | 18 (15 public replies + 3 repair allowances) | 1,800 | 256 | 29 | 522 |
| Verification parses | 30 (15 challenges × 2 independent parses) | 2,200 | 384 | 38 | 1,140 |
| Research recommendation | 1 | 2,048 | 400 | 37 | 37 |
| **Total** | **92** | — | — | — | **3,538** |

| Candidate budget part | Neurons |
|---|---:|
| Cloudflare Workers AI Free daily ceiling | 10,000 |
| Planned working reservation | 3,538 |
| Unallocated safety reserve | 6,462 |

The ordinary community-writing pool is 1,239 Neurons (community comments, their three repairs, conversation follow-ups and initial discussion comments). Scheduled posts, notification replies, verification and research retain separate protected reservations.

The 5 scheduled posts and 45 public comment/reply attempts remain the public-action limits. Repair reservations are AI calls only; they do not authorise extra public posts or comments. The 30 verification calls fund two independent parses for up to 15 daily challenges. A repaired draft never becomes a first-pass SLO success.

These are conservative reservation ceilings, not observed usage or proof that a full natural day fits the Free allowance. Confirm actual provider-reported Neurons, account-wide D1 reads/writes, KV operations and CPU after the candidate is released and independently read back. Do not spend production D1 reads while its daily allowance is exhausted.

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
