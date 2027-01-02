# AI invocation ceiling and zero-Neuron settlement audit

**Recorded:** 2026-12-30T05:31:34Z UTC  
**Candidate:** PR #1611, source review at `44cea65c9f36bd37a68cc4c044844a0f8101c6b9`  
**Decision:** Daily Neuron reservations do not establish a hard maximum number of Workers AI invocations. Keep release blocked.

## Evidence read

- `src/content/ai-writing-service.js`: `positiveNeuronUsage()`, writing draft reservation/settlement, critic reservation/settlement, and `createAccountedAiRunner()`.
- `src/persistence/d1-heartbeat-repository.js`: `reserveUsage()` and `settleUsage()`.
- `src/persistence/d1-daily-governor.js`: D1 row-read/write governor; it is not an AI invocation counter.

## Confirmed behaviour

1. AI calls reserve estimated Neurons in `rusty_usage_reservations`, then settle to measured provider Neurons when present.
2. `positiveNeuronUsage()` accepts zero as a valid measured value. `settleUsage()` accepts `actual >= 0`; a zero-Neuron settlement therefore consumes no future Neuron allowance.
3. `reserveUsage()` enforces the daily Neuron allowance, but it does not maintain a separate count of provider invocations or attempts.
4. All calls routed through `createAccountedAiRunner()` and the writing service can therefore be Neuron-budgeted without having a durable hard maximum on the number of AI calls.
5. The reservation admission SQL itself aggregates `rusty_usage_reservations` and expands `chain_json` with `json_each` for the current day. Its result is an aggregate, not a candidate limit. Repeated reservation attempts repeat this scan.

## Required correction

- Add a durable per-UTC-day AI invocation counter with a fixed explicit ceiling independent of Neuron settlement.
- Increment it atomically in the same admission transaction as the AI Neuron reservation, before calling `AI.run()`.
- Count every provider attempt, including calls that time out, return errors, are rejected by editorial QA, or settle to zero Neurons. Never decrement it on settlement or failure.
- Route every AI call site through the same admission boundary; direct `ai.run()` calls must be inventoried and rejected unless covered.
- Add offline tests for concurrent admission at the ceiling, zero-Neuron settlement, timeout/error attempts, and all known call sites.
- Add an active-only bounded/indexed query strategy for the Neuron ledger. Do not claim the Neuron aggregate is bounded merely because a model estimate or token cap exists.

The exact numeric ceiling must be derived from the maximum approved AI work per natural schedule and then enforced in durable storage. No number is inferred in this audit.

## Safety

No code, schema, production database, Worker, scheduled workflow or public Moltbook activity was changed during this review.

## Follow-up: durable invocation ceiling verified — 2026-12-30T05:40:43Z UTC

The previous conclusion that no durable hard ceiling existed is superseded by the daily usage-reservation counter documented in `docs/evidence/2026-12-30-usage-reservation-daily-hard-cap.md`.

Additional source-path audit:
- `ai.run(model, input)` occurs only inside `runAiWithTimeout()` in `src/content/ai-writing-service.js`.
- The two production AI entry points are `createAccountedAiWritingService()` (drafts and independent critic) and `createAccountedAiRunner()` (challenge inference).
- `src/worker/runtime-factory.js` supplies `env.AI` only to those two accounted services.
- Both entry points reserve through `repository.reserveUsage()` before invoking the provider.
- `reserveUsage()` consumes the durable daily counter before its Neuron aggregate or reservation insert. The counter is monotonic and caps all usage reservation rows at 1,000/day, including released rows and calls that later settle at zero Neurons.

**Revised conclusion:** the candidate has a hard maximum of 1,000 AI invocations per UTC day, because AI invocations are a subset of the 1,000 total daily usage-reservation attempts. This is deliberately a shared reservation ceiling, not a separate AI-only allowance. Existing tests cover denial after the 1,000th reservation, over-cap initial history, denied inference before provider call, and conservative settlement of lost responses. The remaining D1 aggregate-reader overflow concern is separate and remains open.

## Dedicated AI-only ceiling supersedes the shared 1,000 reservation cap — 2026-12-30T12:07:09Z UTC

The earlier conclusion that the 1,000/day shared usage-reservation ceiling was the only hard AI cap is superseded by the dedicated counter now implemented in `src/persistence/d1-heartbeat-repository.js`.

- `AI_DAILY_INVOCATION_LIMIT` is 179, equal to the sum of all configured `AI_DAILY_WORKLOAD.calls`; a regression test enforces that equality.
- Every `reserveUsage()` call for an `ai*` bucket atomically increments the dedicated per-UTC-day counter in the same D1 batch as the shared usage-reservation counter, before the caller can reach the provider.
- A missing counter is seeded from at most 180 existing same-day AI-prefixed usage reservations. If 180 are already present, the new invocation is denied; history is not reset by deployment.
- The counter is monotonic. Settlement at zero, positive settlement, release, timeout or provider failure cannot refund an invocation.
- The concurrency regression launches 200 simultaneous AI reservations: exactly 179 are admitted, 21 are denied, and another attempt remains denied after all 179 admitted reservations settle to zero.
- The general 1,000/day usage-reservation cap remains a separate, broader ceiling for all reservation buckets.

Exact-head source CI [#52746112731](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112731) passed 2,688/2,688 tests, including the AI ceiling and workload-alignment regressions. No live D1 operation or deployment was performed.

## Final counter separation — 2026-12-30T12:33:38Z UTC

The current candidate now has **two distinct monotonic limits**; do not conflate them:

- **1,000 total usage-reservation attempts per UTC day** across all buckets, enforced by `usage_reservation_daily_count`. This bounds all usage-ledger rows and their `chain_json` expansions.
- **179 AI invocations per UTC day**, enforced separately by `ai_invocation_daily_count` and `AI_DAILY_INVOCATION_LIMIT`. This count is consumed during AI reservation admission before the provider call and is never refunded by settlement, including zero-Neuron settlement.

The 179 value matches the sum of the bounded `AI_DAILY_WORKLOAD` call allowances. The concurrency regression admits exactly 179 of 200 simultaneous attempts, denies the remaining 21, and remains closed after zero-Neuron settlement. The earlier 1,000-AI-invocations conclusion above is superseded: 1,000 is the overall usage-reservation ceiling, not the AI-specific ceiling.


## Current candidate reconciliation — 2027-01-01T15:29:47Z UTC

The earlier 179-call figure in this historical audit is superseded by the current PR #1675 source at head `0a4ee0513302d9badd5227cf21d0efd3115c7448`.

- `src/domain/ai-invocation-limits.js` sets `AI_DAILY_INVOCATION_LIMIT = 189`.
- The current `AI_DAILY_WORKLOAD` array in `src/worker/runtime-factory.js` sums to **189** calls: 5+5+23+23+2+2+10+10+15+15+15+15+15+15+1+1+1+1+15.
- The durable AI counter is monotonic per UTC day and is incremented in the same D1 batch as the shared usage-reservation admission, before provider invocation. Settlement (including zero-Neuron), release, timeout and provider failure do not refund an admitted invocation.
- The shared usage-reservation attempt cap remains a separate 1,000/day ceiling across all buckets.
- The earlier 179 figures above are preserved as history but must not be used as current configuration or current workload proof.

**Remaining AI acceptance:** verify the full current 189-call workload/replay test and every production AI call site on the exact candidate head; obtain current provider/dashboard Neuron usage evidence separately. Offline workload fixtures are not live Neuron measurements. No production AI invocation or D1 write was performed for this review.
