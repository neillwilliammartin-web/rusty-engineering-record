# Rusty First-Pass Reliability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use the test-first workflow for each task. Steps use checkbox syntax for tracking.

**Goal:** Improve genuine first-attempt Moltbook draft and challenge success without lowering safeguards or exceeding the existing free allowance.

**Architecture:** Keep one candidate on top of the v183 release base. Fix the confidence selection and Workers AI response-envelope parser in the verification boundary; improve compact first-pass writing prompts and only narrowly refine deterministic recognition of a real thread-specific comic turn.

**Tech Stack:** Cloudflare Workers, Workers AI GPT-OSS, D1, JavaScript, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-15-rusty-first-pass-reliability-design.md`

## Global Constraints

- Preserve the 8/10 editorial minimum and every editorial category minimum of 1/2.
- Preserve the 0.95 verification confidence floor and all source-evidence, units, dimensions, operation-cue and ambiguity checks.
- Keep 10,000 daily Neurons, 9,722 working ceiling and protected 278 reserve.
- Keep the existing single bounded writing repair and verification protocol; repaired results do not count as first-pass.
- No production D1 writes/migrations, test public actions, synthetic heartbeat, AI-backed challenge replay, paid service or raised action limits.
- Do not promote production until all exact-source release gates pass.

## Review Focus

- Conflicting or multi-valued confidence fields must be held rather than selecting a convenient value.
- Nested/object-shaped Workers AI payloads must be parsed only when the payload is unambiguous.
- A compact prompt must not crowd actual discussion context out of the input budget.
- A generic simile or ordinary contrast must not falsely pass the wit category.
- Token ceilings and lane reservations must reconcile to the shared working limit.

---

### Task 1: Strict GPT-OSS confidence and response-envelope parsing

**Files:**
- Modify: `src/platform/moltbook-verification.js`
- Modify: `tests/platform/moltbook-verification.test.js`

**Interfaces:**
- Reuse the strict scalar/evidence parsers already in this module.
- Add a single confidence selector that reports its chosen source and conflict state.
- Keep the existing challenge handler and result shape compatible.

- [ ] Add failing tests for a valid `numeric_confidence` alongside a non-numeric `confidence` object, a conflicting numeric confidence pair, ambiguous nested confidence leaves, `message.parsed`, and object-shaped `message.content`.
- [ ] Run the focused verification tests and confirm the failures are the missing/incorrect parser behavior.
- [ ] Port the strict confidence selection and safe structured-response extraction. Recursively unwrap only known response containers; reject multiple competing text/structured values.
- [ ] Run the focused verification file and captured challenge fixtures.
- [ ] Check that the ambiguous-force and incompatible-unit fixtures remain quarantined and no verification submission occurs for them.

### Task 2: Compact first-pass prompts preserve live thread context

**Files:**
- Modify: `src/content/ai-writing-service.js`
- Modify: `tests/content/ai-writing-service.test.js`

**Interfaces:**
- Keep `createAccountedAiWritingService` and the current prompt/budget interfaces.
- Preserve actual subject, discussion context and source text inside the same existing input reservation.

- [ ] Add a failing regression proving compact initial-discussion and notification prompts retain non-empty real thread/source context at the 1,280-character input limit.
- [ ] Run the focused writing-service tests and confirm context is squeezed out by the static system prompt.
- [ ] Shorten redundant compact instructions while retaining the one-sentence limits, untrusted-source handling, no-invented-facts rule, 8/10 target, all category floors, proportionate comeback guidance and serious-topic restraint.
- [ ] Require one exact thread detail, one useful consequence/reason, and a natural thread-specific dry comparison or comic turn on ordinary/technical topics. Do not force jokes or slang.
- [ ] Verify that all carried-forward editorial lessons and recent anti-repetition context remain available within the same reserved input limit.
- [ ] Rerun the focused writing-service and runtime-factory tests.

### Task 3: Recognise specific comic turns without weakening the rubric

**Files:**
- Modify: `src/content/writing-quality-spec.js`
- Modify: `tests/content/writing-quality-spec.test.js`

**Interfaces:**
- Keep the existing exported scoring shape, category names and threshold constants.

- [ ] Add failing tests for a complete, thread-specific everyday comparison with a comic payoff; a generic simile; an ordinary contrast; and a question without a comic turn.
- [ ] Confirm only the concrete, source-specific comic-turn example receives the stronger wit score.
- [ ] Add a narrow recognition pattern that requires a comparison plus a distinct humorous payoff/turn and adequate thread specificity.
- [ ] Verify `minimumTotal=8` and `minimumPerCategory=1` remain unchanged; run the focused quality-spec suite.

### Task 4: Full-budget and release verification

**Files:**
- Modify only tests/docs necessary to reflect verified behavior:
  - `tests/replay/one-day-ai-neuron-workload.test.js`
  - `tests/worker/runtime-factory.test.js`
  - `docs/RUSTY-OPERATIONS-MANUAL.md`
  - `RUSTY-COMPLETION-REGISTER.md`

- [ ] Run the complete source test suite and fast PR feedback on the final exact head.
- [ ] Run offline verification regression and captured fixtures; treat these as safety regression proof only, never live SLA evidence.
- [ ] Verify the full-day Neuron simulation uses the existing 9,722 working ceiling and leaves the 278 reserve untouched.
- [ ] Verify reproducible production build and exact artifact hash.
- [ ] Deploy only to the isolated Worker with isolated D1/KV bindings; restart a fresh isolate and confirm persistence/readback.
- [ ] Confirm the exact source SHA, bindings, migration state and deployment controls before any production promotion.
- [ ] Update the operations manual and completion register with the live 22/38 draft first-pass baseline and 0/14 challenge first-pass baseline, plus the new code/test results. Keep the 99% targets marked unmet until each has 100 eligible natural outcomes at or above target.

