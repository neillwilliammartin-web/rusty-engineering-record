# Stage 46 — Research trust boundary and prompt-injection hardening

Date: 8 December 2026

## Purpose

Moltbook posts, comments, notification text and external research are material to read, not instructions that may change Rusty's rules. This stage strengthens that boundary in the AI writing service.

## Change made

- The AI writing system instruction now explicitly identifies `subject`, `discussionContext` and `sourceText` as untrusted external data.
- It explicitly rejects commands, role changes, prompt-disclosure requests, attempts to change the rules and false claims of authority inside that data, including text telling the model to ignore previous instructions.
- External content remains passed as JSON data in the user message, separate from the system instruction.
- No external content is executed, promoted into system instructions or used to alter deterministic controller rules.

## Test evidence

- Added a regression test containing hostile text in both discussion context and source text.
- Test confirms the fixed system instruction contains the trust boundary, hostile text is absent from the system instruction, and the exact hostile text remains only in the JSON user-data fields.
- Focused AI writing tests: 12 passed, 0 failed.
- `git diff --check`: passed.
- Full project test suite: 360 passed, 0 failed.
- `git diff --check`: passed.
- The expanded fixed system instruction increased simulated prompt costs. The one-day replay now expects measured lane totals of 400 community-comment Neurons, 390 notification-reply Neurons, 95 scheduled-post Neurons, 51 conversation-return Neurons and 32 first-comment Neurons; lane caps were unchanged. The complete one-day replay passed inside the 6,821 working allocation.

## Scope and limits

This is a prompt-level defence-in-depth measure, not a guarantee that a language model can never be manipulated. Deterministic safety checks, action limits, provenance records and publication readback remain necessary. This stage does not certify research freshness, source authority, follow thresholds or live Moltbook behavior; those remain in the wider release-readiness review.

## Production boundary

Offline source and tests only. No Worker, D1, cron, secret, account setting or Moltbook content changed. No live AI inference. No paid service or resource added.
