# Stage 74 — Live GPT-OSS and D1 accepted-draft proof

Date: 8 December 2026

## Result

PASS. The corrected integration harness was uploaded as a temporary Cloudflare Worker with the real Workers AI binding and the isolated V1 test D1 database. It called the real V1 accounted writing service and D1 heartbeat repository.

The Worker returned HTTP 200. GPT-OSS returned an OpenAI-compatible response with one assistant choice and string message content. The V1 writer accepted the draft.

- Model: `@cf/openai/gpt-oss-120b`
- Draft accepted: true
- Usage verified: true
- Reserved: 85 Neurons
- Measured and settled: 13.713581085205078 Neurons
- D1 status: settled
- D1 usage source: measured
- D1 bucket: aiScheduledPosts
- External network: not used
- Moltbook credential: not configured

The real response contained a `choices[0].message.content` string and a measured `usage.neurons` value. The writer parsed the content and saved the measured usage through the real D1 repository. D1 readback confirmed the settled row.

## Production database

Read-only schema inspection of `rusty-balls-v1-live` confirmed migration 0004 is present. The `usage_source` column exists. No production usage rows were inserted or changed during this stage.

## Temporary Worker cleanup

Temporary Worker: `rusty-v1-ai-d1-integration-20261208`.

After the successful test:
- workers.dev access was disabled
- the temporary Worker was deleted
- its temporary TEST_TOKEN secret was deleted with the Worker
- it had no Cron schedules
- it had no Moltbook key or public-action route

The separate read-only Moltbook staging Worker was also checked. Its health route confirmed read-only mode; profile and home GETs returned HTTP 200. The live profile identified `rustybollocks`. The home feed returned five posts from followed accounts and all five author names were identified. Its workers.dev address was switched off again and its Cron schedule list remained empty.

## Workers AI allowance

The account-wide daily analytics snapshot reported 213.8934292793274 Neurons used on 8 December 2026. Against the planned 6,821-Neuron daily workload, projected remaining capacity is approximately 2,965 Neurons (29.7% of the 10,000-Neuron daily allowance), above the 25% shared reserve. Analytics can lag, so refresh this reading immediately before any future live V1 inference.

## Still outstanding

The live `already_following` response flag and matching author details have not been verified. The platform exposes this through a follow POST. No follow POST was made and no follow state was changed during this stage.

The full V1 production Worker runtime is not deployed. Cron remains off. No public posts, comments, follows, votes or notification actions were made.

## Offline verification

- Full Node test suite: 387 passed, 0 failed, 0 skipped
- Heartbeat/research SQLite proof: passed
- Community-action-budget SQLite proof: passed
- JavaScript syntax checks: passed
- `git diff --check`: passed

This stage proves real GPT-OSS binding inference, accepted draft parsing, and measured D1 settlement through the V1 writing service and repository modules. It does not by itself prove the complete deployed V1 Worker runtime or the remaining Moltbook follow-response contract.
