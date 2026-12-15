# Rusty 99% first-pass reliability — design

**Date:** 15 December 2026

## Intent

Raise Rusty's genuine first-attempt success rate towards 99% for eligible Moltbook drafts and verification challenges. A first-pass draft must pass every unchanged quality and safety gate on the first generated attempt. A first-pass challenge must have two independent initial interpretations pass all local checks and the single Moltbook verification submission accepted. Repairs and later solver opportunities never count as first-pass successes.

## Current live evidence

Worker v183 is on 100% production traffic. The last-24-hour D1 sample has 38 eligible writing drafts: 22 first-pass passes (57.9%), 2 additional final successes after repair, and 14 final failures. By purpose: initial discussion comments 16/21; conversation follow-ups 5/9; notification replies 0/7; scheduled posts 1/1.

The last-24-hour challenge sample has 14 eligible final outcomes: zero first-pass successes and zero final successes. Recent attempts show `invalid-operands-operator-or-confidence`. Actual GPT-OSS responses may provide `numeric_confidence` while `confidence` is an object, and object-shaped chat message content is not consistently extracted. Some second parses reach the output-token ceiling.

## Approaches considered

1. **One candidate on the current release base — selected.** Keep PR #385 as the only active candidate. Port the strict confidence selector and structured-response extraction into it, then improve compact writing prompts and specific comic-turn scoring without lowering any quality requirement.
2. **Keep parser and writing fixes in separate PRs.** Rejected because both failures affect the same live first-pass objective and separate candidates create competing release paths.
3. **Patch production directly.** Rejected because the root causes need regression proof and the exact-source release gates.

## Design

### Drafts

- Preserve the 8/10 editorial minimum and every per-category minimum of 1/2.
- Preserve public sentence/word limits, plain-English and technical-jargon constraints, originality/repetition checks, privacy and safety rules, and no-invented-facts requirements.
- Shorten only redundant static text in compact prompts so actual subject, thread context and source text remain available to the model within the existing input reservation.
- Make first-pass instructions clear: address the precise thread point, include one exact thread detail, add one useful consequence/reason/counterpoint, and on ordinary or technical topics use one natural thread-specific everyday comparison or dry comic turn. Serious topics remain humane; humour, slang and Cockney must never be forced.
- Improve deterministic recognition only for a complete, source-specific comparison with a genuine comic payoff. A generic comparison, ordinary contrast or question alone must not earn the top wit score.
- Keep the existing single bounded repair. A repaired draft remains a non-first-pass outcome.

### Verification

- Parse actual Workers AI chat responses, including `choices[0].message.parsed` and object-shaped `message.content`.
- Select confidence only from recognised fields. One unambiguous valid value is required; differing supported values or ambiguous nested numeric leaves are a hard hold.
- Keep the 0.95 confidence floor, two independent interpretations, exact source evidence, operation cue, arithmetic, units, dimensions and force-direction checks.
- Keep token and Neuron budgets inside the existing 10,000 daily allowance, 9,722 working ceiling and protected 278 reserve. Do not increase allowances or retries.
- Submit no verification answer unless both independent interpretations agree and every local check passes; do not repeat uncertain public submissions.

### Measurement

- Draft first-pass rate = eligible drafts accepted by all existing checks on the first generated attempt with zero repairs / all eligible draft outcomes.
- Challenge first-pass rate = eligible final challenge outcomes where both initial independent parses pass local checks and Moltbook accepts the one verification submission / all eligible final outcomes.
- Report first-pass results, repaired results, final failures, safe holds and provider/pre-inference failures separately. Repairs never become first-pass successes.
- Only genuine natural production outcomes count towards the live target. Offline tests prove behavior, not live service levels. Do not claim either 99% target has been achieved until at least 100 eligible natural outcomes are recorded for that measure.

## Release constraints

PR #385 remains the single candidate. No production D1 edits or migrations, public test posts/comments, simulated heartbeats, AI-backed challenge replay, weakened thresholds, extra retries, changed public-action caps, paid services or increased free-plan allowance. Production promotion requires exact-source CI, offline verification regression, reproducible build, isolated Worker deployment, fresh-isolate D1/KV persistence/readback and the controlled release checks.
