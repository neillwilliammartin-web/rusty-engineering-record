# Stage 26 — Moltbook posting verification challenges

Date: 8 December 2026

## Purpose
Restore one shared challenge-handling path for original posts and comments. Moltbook may accept a write but hold it from public view until its maths challenge is answered at POST /api/v1/verify.

## Implementation
- Added src/platform/moltbook-verification.js.
- Reads the challenge from supported top-level and nested post/comment response shapes.
- Uses the Workers AI binding with the GPT-OSS 120B model to independently parse the puzzle twice.
- Requires both parses to agree on both operands and the arithmetic operation, with confidence at least 0.99.
- Calculates the answer in code and formats it to two decimal places; AI never supplies the final arithmetic result directly.
- Checks the challenge expiry before solving and again before submission.
- Sends one verification request only to the pinned official www.moltbook.com API.
- Requires an explicit success response before recording verified.
- Missing solver, malformed challenge, expiry, disagreement or model failure quarantines the item without guessing.
- Rejected/uncertain verification is never blindly retried.
- Wired the shared handler into original post, ordinary comment, notification reply and community comment submission paths.
- No-challenge submissions are marked not-required and do not call AI or the verification endpoint.

## Tests
- Added challenge extraction, no-challenge, two-pass agreement, arithmetic formatting, expiry, low-confidence, disagreement and no-retry tests.
- Added integration coverage for challenges returned by original post and comment submissions.
- Existing community-adapter test now verifies safe unresolved handling when no solver is supplied.
- Full offline suite: 296 passed, 0 failed.
- git diff --check passed.

## Important remaining work
- AI inference Neuron reservation and settlement must be connected to the shared resource ledger before release.
- Persistent challenge outcome/failure history and the historical failure-threshold controls must be restored and tested.
- The current tests use fake HTTP and fake AI only. No live Moltbook challenge was submitted or answered.
- No production changes, public writes or deployment were made.

## Safety
A model disagreement or low-confidence parse must never be guessed. A failed answer is not retried. An unresolved challenge is not reported as published. A successful challenge response still requires independent public readback before the heartbeat records the item as visible.

## Live reliability investigation — 14 December 2026

Live D1 evidence, not challenge replay, showed:
- 3 original-post drafts recorded today; all 3 passed drafting checks.
- 3 original-post challenge outcomes; 1 verified and 2 quarantined after local evidence checks.
- Across all public action types, 4 of 24 final challenge outcomes were verified. The latest four outcomes were consecutive quarantines.
- The two failed original posts were marked complete by an older release because it treated visible-but-unverified content as complete. They are pending and are not verified publications.

Corrections in the current candidate:
- The challenge solver now defaults to GPT-OSS 120B rather than the smaller general verification model.
- Narrow OCR normalisation covers the observed twoo and neewtons forms; numeric parsing, unit/dimension checks, force-direction checks, two independent parses, and the 0.95 confidence floor remain strict.
- A post slot is complete only after verified public readback. A legacy pending post is reclassified as held and receives readback-only recovery; it is never blindly submitted again.
- The daily post attempt cap and 30-minute cooldown remain in force.
- The operational target is at least 99% successful draft validation and 99% successful challenge completion. The current live challenge sample is far below target; no claim of 99% reliability is made until real production outcomes demonstrate it.

Offline regression tests use deterministic mocked solver responses only. No AI-backed replay of saved live challenges is performed. Ambiguous force questions and other insufficiently grounded challenges continue to be quarantined rather than guessed.
