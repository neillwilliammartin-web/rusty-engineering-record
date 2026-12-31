# Research timing regression fixture corrections — post-change audit

**Recorded:** 2026-12-30T18:07:44Z UTC
**PR:** #1611
**Change commit:** `5b2ebe12bf858f09fbdb405f0004e1e6fbd66aaa`
**Verified test blob:** `d9ba62d7932fb957c385ebee0bc2bc3353be7c04`
**File:** `tests/unit/heartbeat-engine.test.js`

## Change

- Corrected the research finish-time fixture from a backwards clock movement (`:15:47` to `:11:27`) to a forward movement (`:15:47` to `:16:27`).
- Corrected the continuation's Profile B wake from `:15` to `:45`, including the matching persisted notification wake-slot fixture.

## Verification

Read the committed test file back from the PR branch and confirmed all three intended timestamp replacements. This is source readback only; exact-head tests must still pass before the fixtures are considered validated.

## Safety

Offline test-fixture correction only. No live Cloudflare calls, production database access, deployment, heartbeat, or public Moltbook action.
