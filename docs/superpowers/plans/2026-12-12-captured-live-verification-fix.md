# Captured live verification regression plan

> **For agentic workers:** Execute this plan inline in the isolated candidate branch. Every behavior change is test-first and offline only.

**Goal:** Reproduce the 14:16 live challenge unit-mismatch hold using its exact sanitised source text and correct any confirmed parser defect without weakening local checks.

**Architecture:** Replay the challenge through the real verification handler with a deterministic mock solver and fake submission endpoint. Use the actual recorded operand/evidence strings. If the unit signatures differ, correct the narrow OCR-normalisation defect and preserve ambiguity/dimension safeguards.

**Tech Stack:** JavaScript ES modules, Node.js 24, node:test.

**Spec:** D1 learning record for the scheduled post interesting-discovery at 2026-12-12 14:16 UTC; exact source text and model evidence sanitised into the companion test.

## Global Constraints

- No Workers AI inference, Cloudflare API calls, D1 writes, Moltbook network calls or real submissions during tests.
- Do not change live D1 state, held jobs or the existing pause.
- Never relax evidence, operator, dimensional consistency or direction checks.
- Preserve the existing rule that a total of two forces without same/opposite direction remains quarantined.

## Review Focus

- Same-unit centimetres-per-second OCR variants must normalise to identical signatures.
- Different physical units must still fail.
- A force total with unclear direction must remain quarantined.
- The exact captured answer must be independently parsed twice and only submitted once after all local checks pass.

---

### Task 1: Reproduce the captured live challenge offline

**Files:**
- Modify: tests/platform/verification-positive-regression.test.js
- Test: same file, captured live challenge case

- [ ] Add a test using the exact sanitised challenge and evidence recorded at 14:16 UTC.
- [ ] Run the focused test and confirm it fails for the recorded unit-evidence-mismatch reason.
- [ ] Record the exact unitDiagnostics signatures from the test failure before proposing a code change.

### Task 2: Correct only the proven unit normalisation defect

**Files:**
- Modify only the exact helper responsible for the mismatched unit normalisation.
- Test: captured regression plus existing unit/evidence/force regressions.

- [ ] Write a minimal regression assertion for both captured operand unit signatures.
- [ ] Implement the smallest OCR alias normalisation that maps both exact phrases to the same canonical centimetres-per-second signature.
- [ ] Verify different dimensions, wrong units, force direction ambiguity and unit inheritance negatives remain unchanged.
- [ ] Run all offline tests and dry-run builds. No Workers AI request is allowed.

## Release gate

- Exact-SHA source CI and offline proof must pass with zero inference/public/network activity.
- Do not merge/deploy unless the original failure is reproduced and the fix is proven.
- Keep production paused; preserve all public-action and challenge holds.
