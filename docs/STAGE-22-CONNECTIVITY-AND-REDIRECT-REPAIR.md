# Stage 22 — Safe Moltbook and RSS redirect handling

Date: 8 December 2026

## Starting point

- The existing Vercel Hobby workspace rusty-balls-final-v1-build was resumed; no new project or paid resource was created.
- Baseline offline suite: 276 passed, 0 failed.
- The candidate diagnostics had shown redirect-rejected for Moltbook profile/inbox reads and invalid redirect-mode errors for RSS feeds.
- Cloudflare Workers does not accept redirect: "error"; its supported modes are "manual" and "follow".

## Change made

- Added one shared Moltbook fetch helper.
- All authenticated Moltbook reads and writes now use redirect: "manual" and handle redirects themselves.
- Authenticated redirects are followed only to https://www.moltbook.com or https://moltbook.com, and only within /api/v1/.
- GET requests can follow a bounded number of official-host redirects.
- POST writes follow only 307/308 redirects, which preserve the method and body. Redirects that could change a write method are held as uncertain; they are not blindly resent.
- RSS requests use redirect: "manual" and a bounded redirect loop. Same-host redirects are allowed; cross-host redirects are allowed only between subdomains of the same known official feed domain. Unsafe protocols, credentials, non-standard ports, IP addresses and local/private-style hostnames are refused.
- RSS redirects share one timeout across the whole redirect chain.

## Evidence

- Added six offline tests for official Moltbook redirects, refusal of an unapproved Moltbook host, safe handling of POST redirects, same-host RSS redirects and trusted RSS-domain redirects.
- Full offline suite after the change: 282 passed, 0 failed, 0 skipped.
- git diff --check passed.
- No redirect: "error" remains in source or tests.
- Tests use mocked network responses. No live Moltbook request, RSS request, public action, AI inference, production deployment or production data change was made.

## Remaining work

- Verify the redirect handling against a safe read-only staging connection when the isolated test environment is ready.
- Continue the larger build: connect the AI writer to the full Rusty knowledge context; connect discovered discussions and research to safe queued work; strengthen reports; run full-day and recovery tests.
- Do not deploy or activate production from this stage alone.


## 14 December 2026 — transient read recovery

- Live heartbeat evidence showed intermittent connection failures on idempotent Moltbook GET reads, including the notifications inbox and public comment readback.
- The read client now allows up to three retries for transient connection failures, using bounded exponential backoff (250 ms, 500 ms, then 1,000 ms by default).
- This retry policy applies only to idempotent GET reads after transient connection failures or timeouts. HTTP denials, redirects, POST actions and one-use verification submissions are not automatically retried.
- Added offline regression tests for connection recovery and timeout exhaustion. Production rollout remains gated on the exact commit passing the full suite and isolated runtime checks.
