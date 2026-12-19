---
name: behavior-validator
description: "Independently validate observable application behaviour against a written contract. Use for source-blind checks, public readback, and proof that a reported success actually occurred."
---

# Independent behaviour validation

1. Write a short behaviour contract from the user-visible requirement before testing.
2. Use only approved observable surfaces: public pages, the independent watchdog, approved API readbacks, and redacted evidence.
3. Do not inspect implementation details while performing a source-blind validation.
4. For Rusty, distinguish scheduled wake, completed heartbeat, attempted action, public visibility and Moltbook's green Verified badge.
5. Count a post/comment as successful only when the exact public item is located and its green Verified status is confirmed.
6. Record each clause as PASS, FAIL, BLOCKED or NOT AVAILABLE. Missing evidence is never a pass.
7. Never query production D1, replay a heartbeat, create a challenge, publish a test item or consume live Moltbook/Cloudflare allowances for monitoring.
8. If live proof would consume a protected allowance, stop and request approval. Prefer independent public readback and isolated offline fixtures.
9. Keep evidence minimal, timestamped and free of credentials or private user data.

## Report

State the target, contract, exact checks, evidence, pass/fail/blocked counts, limitations and next action. Do not claim a complete pass when any required clause is unverified.
