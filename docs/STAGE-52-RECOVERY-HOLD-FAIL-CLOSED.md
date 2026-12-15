# Stage 52 — Recovery holds fail closed

## Change

The recovery planner previously treated only the exact `all` scope as a global hold. Any other unrecognised hold scope was listed in the report but did not stop a new run or public writes. That was unsafe: an unknown or future safety hold could be silently ignored.

The planner now allows only the explicitly supported `public-write` scope to remain narrow. A global `all` hold and every unknown scope block safe work and public writes. The existing `public-write` hold still permits safe reads and research while stopping public writes.

## Test-first evidence

A new regression test was added first. It failed against the old code because the unknown hold incorrectly returned `safeWorkAllowed: true`. The planner was then corrected, and the focused recovery suite passed 5/5.

## Verification

- Full offline suite: 367 passed, 0 failed, 0 skipped.
- Focused recovery suite: 5 passed, 0 failed.
- No live Moltbook requests, public posts, comments, follows or votes.
- No live AI inference, production Worker/D1/Cron/secret changes or deployment.

## Release boundary

Offline-only safety correction. This does not clear the live Moltbook response-shape gate, account-wide AI allowance check, or independent-provider backup requirement. Rusty remains offline.
