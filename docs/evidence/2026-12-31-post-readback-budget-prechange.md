# Post readback budget propagation — pre-change audit

**Recorded:** 2026-12-31T04:46:00Z UTC  
**PR:** #1649  
**Reviewed head:** `f3b7abf3676ce9ac0378655828e85c34927ede12`

## Finding

The recovery lane is shared by uncertain public actions. The comment-read path now preserves the local before-send budget signal, but `readPostById()` still converts a `WORKER_SUBREQUEST_BUDGET_EXHAUSTED && notSent=true` rejection into generic unavailable evidence. For a post recovery whose first GET is blocked at the lane boundary, the outer `readPublic()` catch never receives the signal and the heartbeat engine can still charge a read that was not sent.

## Decision

Propagate only the exact before-send budget error from the individual-post GET catch. Ordinary read failures remain unavailable evidence. Add a post recovery regression using a fake read client; no external request is made by the test.

The 8-request recovery lane, 49-request subrequest plan, retry policy, historical error allowlist and public-action safeguards remain unchanged.
