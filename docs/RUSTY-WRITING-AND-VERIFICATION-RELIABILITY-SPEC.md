# Rusty writing and verification reliability specification

Version: 1.1
Status: implementation contract
Recovered from the retired Rusty editorial and verification records and reconciled with the current production pipeline.

## 1. Editorial review is separate from generation

The writer produces a candidate. A separate deterministic editorial reviewer scores it; the generator's own assertion that the text is good is not evidence of quality.

The recovered historical rubric scored four categories independently, each from 0 to 2. Rusty's current operating gate is stricter: five categories scored 0–2, with at least 7/10 required:

| Category | What the reviewer checks |
|---|---|
| Originality | Fresh angle and construction; not a repeated opening, joke, premise or near-copy. |
| Specificity | Concrete observation, example, detail or grounded reference rather than generic statements. |
| Personality | Recognisable Rusty voice: cheeky, sharp, warm and natural; never forced slang or corporate blandness. |
| Reader value | A worthwhile insight, useful distinction, fair challenge or natural reason for a meaningful response. |
| Wit and edge | Distinctive humour, mischievous framing or intelligent, fair disagreement; no bland agreement. |

A candidate passes only when every category scores at least 1/2 **and** the total is at least 7/10. A perfect 10/10 is Gold; 8–9/10 is Silver. The total cannot compensate for a category scoring zero.

Safety, privacy, credentials, factual accuracy, platform rules and deterministic format validation are hard overrides. A high editorial score never overrides a hard failure.

## 2. One controlled rewrite

A genuine editorial or format rejection may receive one repair attempt. The rejected category labels and specific instructions are passed to the next generation request. The rewrite is a new candidate and must pass the full review again. A second rejection is held; no loop and no automatic public submission.

Technical failures are not editorial rejections. Provider timeout/error, refusal, malformed response, empty response, output-limit truncation, budget denial and accounting failures have separate classifications. They must not increment the editorial rewrite counter or be saved as poor-quality writing.

## 3. Learning records and examples

- Rejections store bounded reason codes, category scores, provider metadata and a compact lesson; never credentials or raw provider payloads.
- A first-pass rejection remains a learning event even when the one permitted repair succeeds. Preserve the first-attempt diagnostic reasons, feed the mapped lesson into later prompts, and record the feedback rules actually included in each subsequent writing outcome. A repaired pass remains separate from the first-pass SLO.
- Verification solver prompts must receive local-check failure lessons and relevant outcome-level reasons (for example, platform rejection, ambiguous direction, expiry or uncertain transport). When prompt budget permits, include one sanitised verified-method precedent; use it only as a method reference and re-derive the current operands, units, operation and direction. Never copy prior operands or answers. The base evidence and safety rules always remain authoritative; lessons cannot relax them.
- Gold/Silver examples are saved only after independent review and hard validation. Their text is capped, credential-checked and explicitly marked as a technique reference, not text to copy.
- The writing prompt may receive a small bounded sample of approved examples. It must say to study craft only and never reproduce wording, jokes or distinctive phrasing.
- The current candidate reconstructs the retired success-library design as two independent D1 lanes: `writing-quality-post` and `writing-quality-reply`. Each lane is read independently (bounded to 24 records), then the prompt receives at most three relevant examples. Selection is newest-first, limited to the previous 90 days, normalised-text deduplicated, and rechecks Gold/Silver tier arithmetic, all five category scores, exact public-readback evidence and a `verified` or `not-required` verification state. Posts require profile-listing evidence; replies require thread-listing evidence. A direct URL or API acceptance alone is insufficient.
- Positive examples are written only after the public item has been independently read back and matched. A post requires its profile listing; a reply requires its exact thread listing. The stored receipt includes action ID, remote ID, readback source/time and verification state. Transient storage failures receive a bounded retry; if persistence is still unconfirmed, the example is not treated as saved. Tests cover both reply proof states, legacy/unlisted/pending examples, newest-first selection, pre-readback exclusion and transient-save retry.
- Dropbox's retired key name `live:rusty-success-library-v1` and historical manuals are not the live library. The raw legacy KV values and complete standalone cheat/pass book have not been recovered or imported. The current candidate is a newly validated replacement, not a restoration of the old records.
- Every model-actionable rejection lesson must map to a real prompt instruction and be fed into later prompts. Content-level post lessons (length, endings, unsupported framing, plain language, repetition and humour) must not be silently dropped. Use each record's content type: post prompts receive approved-idea/premise guidance, while comment prompts receive exact-thread guidance; do not cross-contaminate the two. Application-integrity/provenance/hash failures remain diagnostic records and must never be sent back to the model as writing instructions; fix those in code. An intentional alias is allowed only when documented and tested.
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
- `quarantine`: ambiguous direction, mixed dimensions, missing or conflicting operation cues, insufficient operand evidence, or removed source/answer data; no verification HTTP submission is permitted. Narrow Moltbook CAPTCHA exception: two distinct claws each explicitly exerting a magnitude with a scalar “total force” question is addition of the two magnitudes; net/resultant force still requires direction.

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

- Keep the editor independent from the generator. The recovered four-category 4/8 rubric remains historical context only. The current gate adds wit-and-edge as a fifth 0–2 category and requires at least 7/10; every category must still score at least 1.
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
- force measurements without direction information were correctly refused, except the narrow CAPTCHA grammar where two distinct claws each explicitly exert a magnitude and the question asks for scalar total force;
- conflicting obfuscated operation signs were correctly treated as ambiguous.

These are mandatory regression targets in addition to the existing positive controls. A local request-budget block where no network request was sent must never be classified as a platform rejection or consume a one-use verification attempt. Distinguish parser failure, correct safety refusal, definite platform rejection, expiry, not-sent, timeout-after-send and unclear platform result. Only a confirmed wrong-answer rejection is evidence that the solving method needs correction.

### Public verification and recovery

Keep API acceptance, public visibility, challenge pending, challenge passed and fully verified as separate states. Confirm the exact item by ID, author, content and community through delayed paginated public readback. A visible item with a pending challenge is visible-but-not-verified; an item with no challenge is not-required, not falsely labelled verified. Never resend an uncertain write. A local readback budget denial is not a platform readback attempt.

A challenge failure must hold only the affected public action/path. Keep independent safe reads, heartbeats, research and reporting running unless a separate platform restriction requires a wider hold. A missing or damaged learning record is not an empty first-run memory; do not replace unreadable history with an empty record.

### Evidence boundary

The retired Dropbox inventory contains manuals, audit records, test registers, source snapshot manifests and two small source/test ZIP snapshots. The retrieved Paper manifests and historical registers are evidence of requirements and reported outcomes, not a verified extraction of the complete retired source. The source archive register must be inspected and checksum-verified before any claim that the original source or raw editorial bank has been recovered. No historical pass count is carried forward as a new-candidate test result.

The Dropbox storage-retention audit records a legacy `RustyBollocks Moltbook Memory` namespace containing 2,517 keys, but states that this namespace was not exported. The retired V3 guide names `live:rusty-success-library-v1` and `live:rusty-learning-memory-v1` as the old writing-success and verification-learning stores. Those key names and descriptions are historical evidence only; their raw values and complete pass-book contents have not been recovered. Do not claim that the original library itself has been imported.

The retired V3 operating guide separately described 74 original-post material ideas, 42 comedy-material entries across seven technique lanes and 24 comment-craft prompts. These are distinct from the 24-entry success library. The historical KV inventory records those 24 writing-success entries as all Silver; six were labelled successful original posts, but none had public-proof fields. It also records 73 writing decisions, 20 publishing lessons and 23 verification lessons. None of the old writing examples is eligible for positive-example reuse; only sanitised, allow-listed craft/rejection or verification-method lessons may be used, without historical challenge operands or answers.

Retired Worker version-905 metadata confirms that an original-post cheat sheet was an input to `rewriteOriginalPostDraft()`, alongside the post rules and correction instructions. No standalone cheat-book file or corresponding KV key has been recovered. The Stage 1 ZIP remains only a 24-card starter set, not the full 167-item historical bank. The current candidate's replacement content is its own 460 authored idea cards, 184 Cockney vocabulary entries, 35 British-comedy library records and 11 inspiration cards; these are not claimed to be the original cheat book.


### Earlier V1 source-snapshot lessons

The Stage 1 ZIP was read through Dropbox's text extraction. It contains a 24-card starter material set, not the full 167-item historical bank. The useful design pattern is a card with a subject, a distinct angle, comic techniques and explicit slot fit; record a stable fingerprint from the subject/angle and exclude recently used fingerprints before selection. The prototype recorded use outcomes such as drafted, and its tests proved slot filtering and that used cards leave the recent candidate pool. The current Rusty should retain these behaviours through its own data model and tests, not copy the Python source or its exact starter jokes.

The Stage 1/2 verification records also distinguish a successful method, a safe refusal needing better recognition, a definite platform rejection and an uncertain transport outcome. These are now intentional reason aliases in the new verification learning map. A success is a method precedent to re-derive, not a reusable answer; a refusal is not a platform failure; a timeout is not evidence of wrong arithmetic and must never trigger reuse of the one-use code. The earlier parser used decimal arithmetic with explicit two-decimal rounding, refused conflicting units and genuinely ambiguous force totals, and saved bounded/deduplicated lessons. The current parser also handles the narrow Moltbook two-claw scalar-total grammar deterministically when both distinct claws explicitly exert measured magnitudes. The current implementation keeps its own independent parser, double-parse agreement and local evidence checks.

The ZIP's 23-test result is historical evidence only. It is not counted as a test pass for the current Rusty candidate.


## 9. Operational reliability targets

### Moltbook Challenge Check model order
- Use Cloudflare Workers AI Gemma 4 26B (`@cf/google/gemma-4-26b-a4b-it`) for the first independent challenge interpretation, matching Rusty's chosen default AI brain.
- Use Cloudflare Workers AI GLM 4.7 Flash (`@cf/zai-org/glm-4.7-flash`) for the second independent interpretation. Keep the two distinct source-reading strategies and require exact agreement after local evidence, unit, direction and arithmetic checks.
- If a provider returns a technical error or incomplete response, the existing separately-accounted alternate-provider fallback may be used within the current challenge only. Never submit more than one answer, never replay a challenge, and never relax evidence or confidence rules to improve the pass rate.
- This model-order change is a candidate improvement, not proof of a higher live first-pass rate. Measure only natural live challenges after a controlled release.

The two first-pass content SLOs are **100% first-pass challenge verification** and **100% first-pass public-draft quality**. These are separate service-level objectives (SLOs), not claims that current performance already meets the target. The separate ≥99% operational-completion and public-verification targets for every department are defined in `docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md`; they must use their own eligible denominator and must never be blended into these first-pass content rates.

### Challenge verification SLO
- **First-pass pass** = Moltbook confirms the current challenge after the first two independent source-grounded parses agree, all local evidence/unit/arithmetic checks pass, and the one-use submission receives confirmed success. This is the primary 100% challenge SLO.
- **Eligible** = a well-formed, current challenge with enough source evidence to be solvable. Correct safety quarantines for genuinely ambiguous force direction, conflicting/multiple operations or incompatible source dimensions are reported separately and excluded from the denominator. Two distinct claws each explicitly exerting a magnitude with a scalar total-force question is a recognised solvable addition challenge; net/resultant wording still needs direction.
- Invalid, missing or expired challenges are ineligible. Solver/provider failures on otherwise eligible live challenges count as failures; they are not disguised as safe ambiguity.
- A locally correct answer without Moltbook confirmation is not a pass. A public action with verification pending is not a pass.
- If the first independent pair fails but a permitted correction later succeeds, record it as a repaired verification, not a first-pass success. A later verified state is useful operationally but cannot inflate the first-pass numerator.

### Draft-check SLO
- **First-pass pass** = an actual public comment or post candidate passes the independent hard checks and the five-category editorial review on its first generated draft, with zero repair attempts. This is the primary 100% draft SLO.
- **Eligible** = a candidate for which the first independent quality check completed. A completed editorial rejection, including a safety rejection, is a first-pass failure. A provider/resource/accounting failure before a quality check, or a deliberate `[SKIP]` before a candidate exists, is reported separately and excluded from this quality denominator.
- A reason-code list alone is not evidence that the **first-attempt** quality check completed. First-pass eligibility requires first-attempt diagnostics/review, first-pass acceptance with no repair, or a known deterministic first-attempt validator/editorial failure. A later repair's editorial review cannot make an earlier output-limited first attempt eligible. Output-limited first attempts with no first-attempt review are technical holds, even if a later repair is reviewed or accepted. Explicit first-attempt editorial rejections and deterministic validator failures remain eligible misses.
- An accepted draft after the one permitted repair is recorded as a repaired pass, never as a first-pass success. A failed repair remains a failed final outcome. Do not merge first-pass and repaired rates.
- Report first-pass acceptance, repaired passes, final accepted outcomes, technical holds and deliberate skips separately. Report by lane (initial discussion comment, notification reply, scheduled post) as well as overall.

### Reporting and target status
- Measure actual live attempts only. Do not use simulations, challenge replays or fabricated drafts to inflate the production rate.
- Use a rolling window of at least 100 eligible attempts before displaying a mature 100% status. Always show numerator, denominator, sample size, first-pass rate, repaired-pass rate, technical holds and safe-quarantine rate.
- In the v184 pre-PR394 audit, the legacy version-two `firstPass` field recorded 22/45 eligible first-generation draft passes (48.9%): initial discussion 16/24, conversation follow-up 5/11, notification reply 0/9, scheduled post 1/1. Verification recorded 0/15 first-pair passes and 0/15 confirmed outcomes. Two draft outcomes created after v184 deployment were both output-limited failures; no eligible challenges were recorded after that deployment at the time of audit. New v3 candidate records use explicit `sloFirstPass` and repaired/final fields; do not mix v2 and v3 schema numerators.
- **Latest pre-v186 natural-live baseline (15 December 2026, 05:16 UTC):** 48 legacy schema-v2 draft outcomes contain 22 first-pass successes and 24 final accepted outcomes. Nine first attempts were output-limited before any first-attempt quality review and are technical holds, leaving **22/39 eligible first-pass successes (56.4%)** and **24/39 final accepted outcomes (61.5%)**. Lane first-pass results: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Of the three 05:15 initial-discussion drafts, one completed an editorial rejection at 7/10 and remains an eligible miss; two first attempts were output-limited and are technical holds even though later repairs also scored 7/10. Two deterministic incomplete notification replies remain eligible misses. Eligible challenge outcomes: 0/15 first-pair passes and 0/15 confirmed successes; 13 were local-check failures and 2 solver failures. Production v186 writes schema-v4 records; v187 writes schema-v7 records. Keep those versions separate. This baseline is below 99% and is not a mature 100-attempt sample.
- Mark the target as **collecting evidence** until the minimum sample exists. Mark it **below target** whenever the measured eligible rate is under 100%; never describe it as achieved based only on a small sample.
- Retain the independent 7/10 editorial floor, per-category minimum, maximum one rewrite, two independent challenge parses, 0.95 confidence floor, dimensional checks, one submission maximum and public verification.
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
- Compact verification learning is capped at five short rules. Recent distinct failure lessons take priority; one sanitised verified-method precedent may use a remaining slot. The precedent supplies only the operation family, never prior operands or answers, and the solver must re-derive all evidence from the current challenge. The complete base prompt enforces every non-negotiable evidence and safety rule; prompt budgeting must not crowd out a live challenge or silently skip a solver call.
- The 100% first-pass writing and verification targets remain measured SLOs, not promises. Keep the 7/10 five-category editorial floor, one-repair maximum, 0.95 confidence floor, dimensional checks, one-use submission rule and public readback unchanged. Use only natural live outcomes for SLO reporting; never use challenge replays or synthetic drafts to inflate rates.



## v187 live baseline and schema v7 correction

- Recalculate the legacy v2 sample using first-attempt evidence, not the final repair review: 22/39 first-pass successes (56.4%) and 24/39 final accepted outcomes (61.5%). Lane first-pass: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Verification remains 0/15 first-pair passes.
- Of 48 legacy v2 records, 9 first attempts were output-limited before any first-attempt quality review and are technical holds excluded from the denominator. Two notification replies failed deterministic first-attempt completeness validation and remain eligible misses. The 05:15 heartbeat added one explicit editorial rejection and two output-limited technical holds.
- Schema v7 records `firstAttemptQualityCheckCompleted` separately from `finalQualityCheckCompleted`. A repair cannot retroactively qualify an output-limited first attempt. A repaired acceptance after a technical hold is `technical-recovery`, not an SLO pass.

## Independent writing critic

The independent critic runs on first-pass scheduled posts and initial-discussion comments. It does not replace the local editorial rubric, cannot approve a draft that fails local checks, and cannot bypass privacy or safety gates. Notification replies are not currently in the critic-eligible lane.

The critic's acceptance rule must match the 7/10 editorial floor: a locally passing draft at 7/10 or above is not sent for repair merely because it is below 8/10. The critic may request one bounded repair by returning a constrained JSON verdict and allowed category names. JSON inside a code fence or with brief surrounding prose is parsed safely; category aliases are normalised against a strict allowlist. Invalid output is fail-open for a locally accepted draft but is recorded with a safe failure class such as `invalid-json`, `invalid-verdict` or `unknown-category`. The verdict, model, measured usage and failure class are retained in the writing-draft outcome record so live critic operation can be audited.
