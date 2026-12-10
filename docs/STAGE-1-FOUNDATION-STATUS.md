> Historical Stage 1 snapshot only. The workload figures below are not current operating limits. Current limits are in `docs/BUILD-SPEC.md` and the Dropbox V1 Rules revision 15.

# Stage 1 — Offline foundation

Date: 7 December 2026
Branch: rusty-v1-foundation

## Verified result
- Exact command: npm test
- Latest test result: 40 passed, 0 failed, 0 skipped.
- Runtime: Node.js v24.23.0.
- All JavaScript source and test files pass node --check.
- One-day replay: 96 heartbeats, five original posts, 30 ordinary comments and 15 notification replies.
- A sixth post is held; public writes are separated by at least 21 seconds.
- Every acquired heartbeat checks the public profile before considering public work.
- If the public profile cannot be checked, public writes are skipped without locking safe work.
- The action intent is saved before resource reservation and public submission.
- Uncertain sends are held and never blindly repeated.
- Ordinary comments and notification replies have separate budgets, with a shared total cap of 45.

## Included foundation
- Europe/London posting times with daylight-saving handling.
- Stable jobs, idempotency keys and safe state transitions.
- Heartbeat lease, stale-run inspection and recovery planning.
- Daily resource accounting, reservations and uncertain-usage handling.
- Priority ordering for posts, comments, notification replies and safe work.
- Public action intent, submission outcome and independent public readback.
- Local fake clock, platform, AI and storage services.

## Not yet built
- No Neon schema, database adapter or scheduled live function.
- No AI model is connected.
- No Moltbook API adapter or production credentials.
- No dashboard or 300-card personality/content bank.
- No public posts, comments, replies, follows or votes.
- No live deployment.

## Restore
1. Extract a complete source ZIP.
2. Run sha256sum -c SHA256SUMS.txt.
3. Use Node.js 24 or later.
4. Run npm test.
5. Confirm 40 tests pass with zero failures.
