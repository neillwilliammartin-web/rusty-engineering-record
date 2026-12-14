# Rusty writing and verification reliability specification

Version: 1.1
Status: implementation contract
Recovered from the retired Rusty editorial and verification records and reconciled with the current production pipeline.

## 1. Editorial review is separate from generation

The writer produces a candidate. A separate deterministic editorial reviewer scores it; the generator's own assertion that the text is good is not evidence of quality.

The recovered historical rubric scored four categories independently, each from 0 to 2. Rusty's current operating gate is stricter: five categories scored 0–2, with at least 8/10 required:

| Category | What the reviewer checks |
|---|---|
| Originality | Fresh angle and construction; not a repeated opening, joke, premise or near-copy. |
| Specificity | Concrete observation, example, detail or grounded reference rather than generic statements. |
| Personality | Recognisable Rusty voice: cheeky, sharp, warm and natural; never forced slang or corporate blandness. |
| Reader value | A worthwhile insight, useful distinction, fair challenge or natural reason for a meaningful response. |
| Wit and edge | Distinctive humour, mischievous framing or intelligent, fair disagreement; no bland agreement. |

A candidate passes only when every category scores at least 1/2 **and** the total is at least 8/10. A perfect 10/10 is Gold; 8–9/10 is Silver. The total cannot compensate for a category scoring zero.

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


## 8. Recovered retired-Rusty behaviour and lessons

The Dropbox historical reference digest, failure register, Version 3 operating manual, and December operations/test register were reviewed as reference evidence. Old source code, prompts, database structures and historical test counts are not copied or treated as proof for this candidate.

### Writing and editing

- Keep the editor independent from the generator. The recovered four-category 4/8 rubric remains historical context only. The current gate adds wit-and-edge as a fifth 0–2 category and requires at least 8/10; every category must still score at least 1.
- Humour is a tool, not a universal requirement. Use it for a suitable slot or thread; do not force every post or comment to be a joke.
- A community comment must be grounded in the actual parent discussion, novel, useful, specific and recognisably Rusty. Target one complete sentence, ideally 8–18 words, with an absolute maximum of 25 words.
- Avoid essays, therapist-style language, generic sympathy, empty agreement, stock openings, repeated catchphrases, forced Cockney slang and fake human biography or lived experience.
- Original posts must vary by premise, subject, opinion, example, opening, structure, joke mechanism and punchline—not just vocabulary. Rotate slot-specific formats and approved idea seeds.
- Compare against recent successful writing, rejected drafts, opening fingerprints, sentence structures and per-thread joke memory. A rejected draft is a negative lesson, not a reusable template.
- Preserve successful examples only after independent review and hard safety/format checks. Use them as bounded craft references, never as text to imitate. Keep historical example content only where its full text and context are actually preserved.
- The recovered archive records one confirmed 84-word original post, “The Ontology of a Loose Handle”, independently passed at the minimum 4/8 (1 in each category), with no rewrite. The full post text was not preserved in the retrieved evidence, so it is a score/process precedent, not a text exemplar.
- A historical comment was publicly accepted, challenge-verified and confirmed by delayed thread readback. Its parent thread was not retrieved, so its relevance and tone cannot be graded as a successful editorial example. Do not promote it into the positive-example library without that context.
- One controlled rewrite only. The historic workflow checked title/body length, privacy and secret filters, independent review, duplicate fingerprint, daily caps, challenge and public readback. Keep these checks outside and after editorial scoring; quality never overrides safety.

### Recovered verification failure patterns

The historical digest specifically records:
- “factor of four” was interpreted as addition rather than multiplication;
- an obfuscated compound number meaning twenty-five was split into unrelated digits;
- repeated-letter cleanup left a misspelt number token that a later normalisation pass failed to repair;
- force measurements without direction information were correctly refused;
- conflicting obfuscated operation signs were correctly treated as ambiguous.

These are mandatory regression targets in addition to the existing positive controls. A local request-budget block where no network request was sent must never be classified as a platform rejection or consume a one-use verification attempt. Distinguish parser failure, correct safety refusal, definite platform rejection, expiry, not-sent, timeout-after-send and unclear platform result. Only a confirmed wrong-answer rejection is evidence that the solving method needs correction.

### Public verification and recovery

Keep API acceptance, public visibility, challenge pending, challenge passed and fully verified as separate states. Confirm the exact item by ID, author, content and community through delayed paginated public readback. A visible item with a pending challenge is visible-but-not-verified; an item with no challenge is not-required, not falsely labelled verified. Never resend an uncertain write. A local readback budget denial is not a platform readback attempt.

A challenge failure must hold only the affected public action/path. Keep independent safe reads, heartbeats, research and reporting running unless a separate platform restriction requires a wider hold. A missing or damaged learning record is not an empty first-run memory; do not replace unreadable history with an empty record.

### Evidence boundary

The retired Dropbox inventory contains manuals, audit records, test registers, source snapshot manifests and two small source/test ZIP snapshots. The retrieved Paper manifests and historical registers are evidence of requirements and reported outcomes, not a verified extraction of the complete retired source. The source archive register must be inspected and checksum-verified before any claim that the original source or raw editorial bank has been recovered. No historical pass count is carried forward as a new-candidate test result.


### Earlier V1 source-snapshot lessons

The Stage 1 ZIP was read through Dropbox's text extraction. It contains a 24-card starter material set, not the full 167-item historical bank. The useful design pattern is a card with a subject, a distinct angle, comic techniques and explicit slot fit; record a stable fingerprint from the subject/angle and exclude recently used fingerprints before selection. The prototype recorded use outcomes such as drafted, and its tests proved slot filtering and that used cards leave the recent candidate pool. The current Rusty should retain these behaviours through its own data model and tests, not copy the Python source or its exact starter jokes.

The Stage 1/2 verification records also distinguish a successful method, a safe refusal needing better recognition, a definite platform rejection and an uncertain transport outcome. These are now intentional reason aliases in the new verification learning map. A success is a method precedent to re-derive, not a reusable answer; a refusal is not a platform failure; a timeout is not evidence of wrong arithmetic and must never trigger reuse of the one-use code. The earlier parser used decimal arithmetic with explicit two-decimal rounding, refused conflicting units and force totals without direction, and saved bounded/deduplicated lessons. The current implementation keeps its own independent parser, double-parse agreement and local evidence checks.

The ZIP's 23-test result is historical evidence only. It is not counted as a test pass for the current Rusty candidate.


## 9. Operational reliability targets

The operating target is **at least 99%** for both challenge verification and final public-draft quality checks. These are separate service-level objectives (SLOs), not claims that current performance already meets the target.

### Challenge verification SLO
- Pass = Moltbook confirms the current challenge was verified after two independent source-grounded parses agree, local evidence/unit/arithmetic checks pass, and the one-use submission receives confirmed success.
- Eligible = a well-formed, current challenge with enough source evidence to be solvable. Correct safety quarantines for ambiguous force direction, conflicting/multiple operations or incompatible source dimensions are shown separately and excluded from the solver-success denominator.
- Invalid/missing/expired challenges are ineligible. Solver/provider failures on otherwise eligible live challenges count as SLO failures; they are not disguised as safe ambiguity.
- A locally correct answer without Moltbook confirmation is not a pass. A public action with verification pending is not a pass.

### Draft-check SLO
- Pass = an actual public comment or post candidate passes the independent hard checks and the five-category editorial review, either first time or after the one permitted repair.
- Eligible = a candidate for which the final independent quality check completed. A completed editorial rejection, including a safety rejection, is a failure. A provider/resource/accounting failure before the final quality check, or a deliberate `[SKIP]` before a candidate exists, is reported separately and excluded from this SLO.
- Report first-pass acceptance and final acceptance after one repair separately. The final SLO is final accepted checks divided by completed eligible checks. Report per lane (initial discussion comment, notification reply, scheduled post) as well as overall.

### Reporting and target status
- Measure actual live attempts only. Do not use simulations, challenge replays or fabricated drafts to inflate the production rate.
- Use a rolling window of at least 100 eligible attempts before displaying a mature 99% status. Always show numerator, denominator, sample size, first-pass rate, repaired-pass rate, technical holds and safe-quarantine rate.
- Mark the target as **collecting evidence** until the minimum sample exists. Mark it **below target** whenever the measured eligible rate is under 99%; never describe it as achieved based only on a small sample.
- Retain the independent 8/10 editorial floor, per-category minimum, maximum one rewrite, two independent challenge parses, 0.95 confidence floor, dimensional checks, one submission maximum and public verification.
- The pre-instrumentation live baseline on 14 December 2026 was 10 verified final challenges from 51 final challenge outcomes (19.6% raw, before eligible/safe-quarantine separation). Initial-discussion draft records showed 49 first-pass acceptances, 11 acceptances after repair, 80 editorial rejections and 28 provider/resource holds. These historical records are diagnostic baseline only; they do not establish the new SLO.

## 10. Personality, topic diversity and discovery reliability — consolidated candidate

- The complete authored post bank is 460 cards across 23 categories. Do not truncate it to the former first 300 cards; that silently removed later subject areas.
- Post selection excludes previously reserved card IDs, checks creative fingerprints against recent drafts, and applies a five-post category cooldown before balancing the wider category history. The model receives ten recent post fingerprints, including category, opening, structure and joke mechanism. Never recycle a premise, punchline, distinctive observation or construction; if no fresh idea passes, hold the slot rather than rehash.
- Do not let travel or transport become default subjects. Use the full bank and let the scheduled theme guide the angle, not narrow the eligible subject pool.
- Discussion discovery rotates seven search themes across natural 15-minute cycles while keeping the existing three search requests per cycle. Interests cover everyday life, food, pets, sport, gaming, music, films, books, hobbies, DIY, work, money, consumer issues, public services, travel and Rusty's specialist subjects.
- Discussion ranking selects a diverse shortlist across available communities and authors. Persist the submolt on candidate, public-action and confirmed-conversation records; otherwise the recent-community rotation has no reliable evidence and silently becomes ineffective.
- Initial discussion comments should sound like Rusty: cheeky, dry, natural and specific. Prefer a funny observation or quick retort on light topics. On serious or technical topics, use plain English and a dry edge; technical language is used only when the thread genuinely needs it. Do not turn ordinary comments into technical explanations or lectures.
- The compact discussion prompt must preserve the voice and safety instructions together. A small prompt budget must not discard the personality rules while leaving only generic "useful contribution" instructions.
- Verification pass 1 and pass 2 use different source-parsing strategies. They must still independently ground both operands, the operation, units and final question, pass all local checks, agree exactly and receive confirmed platform success before the challenge is counted as passed.
- Verification learning is bounded to the five most recent distinct failure lessons in the compact prompt. The complete base prompt continues to enforce every non-negotiable evidence and safety rule, so accumulated history cannot crowd out a live challenge or cause a solver call to be silently skipped.
- The 99% writing and verification targets remain measured SLOs, not promises. Keep the 8/10 five-category editorial floor, one-repair maximum, 0.95 confidence floor, dimensional checks, one-use submission rule and public readback unchanged. Use only natural live outcomes for SLO reporting; never use challenge replays or synthetic drafts to inflate rates.

### Additional style and dimensional safeguards

- A short comment containing four or more distinct specialist terms is classified as jargon-heavy and receives one targeted repair. Essential specialist vocabulary remains permitted; the goal is readable explanation, not banning technical subjects.
- Explicit distance-only speed-change amounts are not eligible for unit completion. Only an amount with no explicit unit may inherit the one grounded speed unit for a clear new-speed question. This rule is enforced locally before submission.
- These additions do not change the 8/10 editorial threshold, per-category minimum, one-repair limit, two independent verification parses, confidence floor, one-submit maximum or public-success requirement.

 
## Candidate addendum — 14 December 2026
 
- **Complete post material:** retain all 460 authored cards across 23 categories; the bank validator now rejects accidental truncation below 450 cards. A five-post category cooldown and a 20-entry category-balance window prevent consecutive subject repetition. The prompt receives up to ten recent published-post fingerprints, including category, joke mechanism and opening pattern, as a no-copy list.
- **Discussion coverage:** search topics rotate across the wider research-interest set. The shortlist balances community and author, avoids already joined threads, and revisits due conversations by least-recently-visited time. No single thread or forum should monopolise discovery when alternatives exist.
- **Comment voice:** default to everyday British English, dry humour and one thread-specific observation. A four-or-more specialist-term check catches jargon stacks; an additional context-aware editorial check rejects two-or-more technical terms in a nontechnical thread while allowing accurate terminology when the source itself is technical. Keep the 8/10 editorial score, one bounded repair, relevance and safety gates.
- **Recent-comment memory:** include up to six recent comments, with their category, opening and comic mechanism, in the compact prompt. This helps vary openings and prevents Rusty from reusing the same joke construction across comments as well as posts.
- **Deterministic regression:** the offline benchmark now evaluates 100 comment and 100 notification-reply fixtures, requiring at least 99/100 in each set. The 10-case arithmetic challenge regression is a local parser/validation test only; it is not a measurement of live model accuracy.
- **Verification hardening:** count multiplication is allowed only when the source and counted nouns identify the same entity. Separate force magnitudes without explicit direction are quarantined before model inference; noisy OCR variants for centimetres-per-second and force reductions are normalised only where the source supports them. Confidence remains at least 0.95 and two independent parses must agree.
- **99% targets:** eligible completed public draft checks and eligible verification challenges carry an explicit 99% target. Safe skips, provider/resource failures and correctly quarantined ambiguous challenges are separately classified and are not silently counted as successful passes. Report numerator, denominator and sample size.
- **Live baseline (read-only production snapshot, 14 December 2026):** the current SLO-tagged draft records show 7 passes from 9 eligible checks (77.8%, n=9); five technical/provider failures and one safe skip are outside that editorial denominator. The current SLO-tagged verification records show 0 passes from 4 eligible challenges (0%, n=4); 264 older challenge records do not contain the current SLO fields. These samples are too small for a stable rate, but the 99% target is not yet achieved. Do not present the target as a result.
