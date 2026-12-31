# Individual-post readback budget propagation — pre-change audit

**Recorded:** 2026-12-31T05:00:02Z UTC  
**Production release branch before change:** `rusty-production-release-20261211`  
**Exact branch head:** `c567fc3ba20e8295711251dd277e2a222b19e356`  
**Current live Worker version:** `7563dc37-0c37-4cb6-9867-46c25b1d4dda` (deployed by successful release run 52904827085).

## Finding

The deployed release fixed the not-sent budget propagation for comment readback. A separate adjacent path remains:

- `src/platform/moltbook-heartbeat-platform.js` `readPostById()` catches errors from `client.getPublicPost(postId)` and converts them to `anonymous-public-individual-post-read-failed`.
- During a bounded recovery, that client can reject before network I/O with `code=WORKER_SUBREQUEST_BUDGET_EXHAUSTED` and `notSent=true`.
- Swallowing this exact signal leaves the caller's `readbackPerformed` flag true, so the Workflow envelope could charge a request that never reached the network, reproducing the same accounting failure for an uncertain original post.
- The five historic failures reconciled in PR #1655 were not identified as post-readback failures; this is a separate defensive gap, not a claim about their cause.
- The deployed candidate and its five exact historical records are already live. No production heartbeat/log access has been performed for this follow-up.

## Planned narrow fix

In `readPostById()`, rethrow only `WORKER_SUBREQUEST_BUDGET_EXHAUSTED && notSent === true`; continue returning safe unavailable evidence for ordinary failures and errors whose request may have been sent. Add a platform regression proving an exact individual-post recovery read propagates the same not-sent error. The existing heartbeat-engine and workflow-coordinator tests already prove that a propagated not-sent error is not charged and no public POST is issued.

## Deployment boundary

This PR is a separate follow-up hardening change after the successful 04:58:44Z deployment. It may be implemented, tested, committed and reviewed under the standing repository-work permission. It is **not** included in the already-approved current release, and no further production deployment is authorised by this audit. A fresh explicit approval is required before promoting this follow-up.

No direct Cloudflare query, D1 read/write/migration, Worker/Workflow/Cron mutation, manual Workflow dispatch, synthetic heartbeat, challenge replay, public Moltbook action, secret/model/quota change, paid service or automatic rollback is performed or planned.