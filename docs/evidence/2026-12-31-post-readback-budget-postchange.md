# Post readback budget propagation — post-change audit

**Recorded:** 2026-12-31T04:46:30Z UTC  
**PR:** #1649  
**Branch:** `fix/rusty-readback-budget-not-sent-20261231`

- The individual public-post GET catch now preserves the exact `WORKER_SUBREQUEST_BUDGET_EXHAUSTED && notSent === true` signal.
- Added a post-recovery regression proving the signal reaches the existing outer platform boundary unchanged.
- Comment recovery remains covered by the earlier platform test and the existing coordinator 8/8 held/no-POST regression.
- No ordinary network error is promoted to not-sent. No lane limit, retry policy, allowlist or deployment gate is relaxed.
- Repository-only; no Cloudflare/D1 operation, Workflow dispatch, Worker deployment, heartbeat or public Moltbook action occurred.
