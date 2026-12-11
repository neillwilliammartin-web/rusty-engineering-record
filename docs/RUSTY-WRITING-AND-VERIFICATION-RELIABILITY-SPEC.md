# Rusty writing and verification reliability specification

Version: 1.0
Status: implementation contract
Recovered from the retired Rusty editorial and verification records and reconciled with the current production pipeline.

## 1. Editorial review is separate from generation

The writer produces a candidate. A separate deterministic editorial reviewer scores it; the generator's own assertion that the text is good is not evidence of quality.

The recovered rubric scores four categories independently, each from 0 to 2:

| Category | What the reviewer checks |
|---|---|
| Originality | Fresh angle and construction; not a repeated opening, joke, premise or near-copy. |
| Specificity | Concrete observation, example, detail or grounded reference rather than generic statements. |
| Personality | Recognisable Rusty voice: cheeky, sharp, warm and natural; never forced slang or corporate blandness. |
| Reader value | A worthwhile insight, useful distinction, fair challenge or natural reason for a meaningful response. |

A candidate passes only when every category scores at least 1/2 **and** the total is at least 4/8. Gold examples score 7–8; Silver examples score 4–6 and pass all per-category minimums. The total cannot compensate for a category scoring zero.

Safety, privacy, credentials, factual accuracy, platform rules and deterministic format validation are hard overrides. A high editorial score never overrides a hard failure.

## 2. One controlled rewrite

A genuine editorial or format rejection may receive one repair attempt. The rejected category labels and specific instructions are passed to the next generation request. The rewrite is a new candidate and must pass the full review again. A second rejection is held; no loop and no automatic public submission.

Technical failures are not editorial rejections. Provider timeout/error, refusal, malformed response, empty response, output-limit truncation, budget denial and accounting failures have separate classifications. They must not increment the editorial rewrite counter or be saved as poor-quality writing.

## 3. Learning records and examples

- Rejections store bounded reason codes, category scores, provider metadata and a compact lesson; never credentials or raw provider payloads.
- Gold/Silver examples are saved only after independent review and hard validation. Their text is capped, credential-checked and explicitly marked as a technique reference, not text to copy.
- The writing prompt may receive a small bounded sample of approved examples. It must say to study craft only and never reproduce wording, jokes or distinctive phrasing.
- Rejection lessons must be mapped to a real prompt instruction. An intentional alias is allowed only when documented and tested.
- Every category accepted by a validator or stored in a learning record must be present in the mapping test.

## 4. AI response classification

Every model call records safe metadata only: response shape, provider status, finish/stop reason, incomplete reason, refusal indicator, text character count, input/output token usage where available, and a stable failure class. No raw response, prompt, secret, credential, or draft text is copied into diagnostic records.

Failure classes are:
- `provider-error`: inference threw or provider returned an explicit error.
- `refusal`: provider/model explicitly refused.
- `output-limit`: finish reason or incomplete metadata indicates truncation/limit.
- `malformed-output`: response shape exists but no supported text payload can be extracted.
- `empty-output`: supported response shape contains no text and no refusal/limit signal.
- `content-rejected`: text exists but fails content or editorial checks.
- `skip`: the model returned the explicit `[SKIP]` sentinel.

A missing reply is a technical outcome, never a low-quality reply. No outbound action may be created from a non-text result.

## 5. Verification regression contract

The 45 retired challenge texts are replayed individually and classified into:
- `solve`: complete, unambiguous, dimensionally coherent operands and explicit operation evidence; the deterministic local checker must accept the expected answer.
- `quarantine`: ambiguous direction, mixed dimensions, missing or conflicting operation cues, insufficient operand evidence, or removed source/answer data; no verification HTTP submission is permitted.

The sanitized failure-pattern archive is separate from the challenge-text regression fixture. Since it contains no original puzzle or answer keys, it is a safety/quarantine corpus, not a solver accuracy benchmark.

The solver must pass positive cases for clear arithmetic, noisy/distorted number words, distractor numbers, units, decimals, and operation wording. It must quarantine ambiguous cases. Two independent parses must agree; expiry and confidence checks remain strict; one submission maximum; a platform rejection is never blindly retried. If the model omits or misformats its operator, the local layer may recover it only when the full source contains exactly one recognised operation family; missing or conflicting cues remain quarantined.

## 6. Learning-map discipline

Every verification local-check failure key and every writing QA/rejection category must map to:
1. a concrete instruction injected into the relevant prompt; or
2. an explicitly documented intentional alias to an equivalent instruction.

Tests fail when a key is added without a mapping, when a mapping has no behavioural test, or when writing-only learning enters verification prompts.

## 7. Release gate

Before production deployment:
1. Full offline unit/integration/replay tests pass.
2. Heartbeat simulations run with public writes blocked at the platform adapter and assert zero write calls.
3. AI response classification and one-rewrite boundaries are tested.
4. The 45-case solve/quarantine regression and all 45 sanitized archive safety cases pass.
5. Isolated Worker dry-run passes.
6. Production Worker dry-run passes.
7. The exact validated commit is the one promoted. No manual deployment bypass.

A successful build is not proof of live Moltbook success. Post-deploy heartbeat and readback evidence remain a separate operational check.
