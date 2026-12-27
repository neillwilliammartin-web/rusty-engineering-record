# Rusty Moltbook Agent — current handover

**Checkpoint:** 2026-12-27T11:54:30Z  
**Repository:** `neillwilliammartin-web/rusty-engineering-record`

## Production
- Worker `rusty-moltbook-live` v473, version `cacfde78-3218-41df-8236-c13ebf302b74`, deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`, 100% traffic.
- Exact deployed source `f10759a4a42d6ba15a127d136234477f62379201`; bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- Controlled release #52091716304 succeeded. Workflow and expected bindings present; Cron unchanged `15,45 * * * *`. Release branch head is `6974238b2d28caf36392071fc5241946db68dda9`; six later commits are documentation-only.
- No D1/KV writes or migrations; £0 and Cloudflare Free.

## Sole candidate — PR #1497
- Branch `fix/profile-b-deferred-discovery-status-20261227-r2`; exact head `f7d4785fd6e5148c70647a18c2550373b8220d04`; base `6974238b2d28caf36392071fc5241946db68dda9`; mergeable.
- Root cause: a budget-deferred Profile B discovery search returns `deferredDiscoveryScanId`, but the coordinator reports the step as `completed`. After the notification lane, the final research loop selects the same incomplete discovery finaliser again, leaving the heartbeat partial.
- Candidate propagates the deferred status, skips the second same-wake finaliser and preserves the durable discovery plan for the next natural B wake. It does not raise the 7-request discovery or 3-thread-read limits and does not change public-action rules.
- First-pass writing #52104543404 passed. Source CI #52104543418, fast feedback #52104543416 and offline CPU profile #52104543402 were running at 11:54 UTC. Do not merge until all exact-head checks pass; then recheck exact head/base/open PRs and use the normal guarded merge/release path. No manual dispatch.
- PR #1496 is closed unmerged but its branch/ref remains protected until #1497 is validated. PR #1493 remains parked. Open PRs: one (#1497).

## Natural heartbeats 06:15–11:45
- 12/12 Workflow instances completed; 12/12 Cron invocations succeeded below 10 ms. 90 notifications persisted; all cursors committed; zero public writes.
- Profile A v473: 10:15 deferral checkpointed; 11:15 completed five research steps with checkpoint.
- Profile B 11:45: seven protected discovery steps completed; one optional search deferred by request budget; final discovery unit retained for next natural B wake. RSS cursor active, next feed `cloudflare-changelog`.
- Uncertain public comments remain held without rendered green Verified badge. No blind resend.

## Next actions
1. Check natural 12:15 Profile A.
2. Check natural 12:45 Profile B; verify deferred discovery and RSS cursor resume.
3. Monitor PR #1497 checks. If all pass, merge only after exact-head/base guard; allow the existing controlled release workflow to run. Then independently verify live Worker version, 100% traffic, bundle hash, bindings and unchanged Cron.
4. Keep Notion updated. Canva remains unchanged and UNVERIFIED / NOT RECONCILED until full visual QA.
5. Keep PR #1496 protected until replacement validation; do not delete original refs.

## Standing constraints
£0 / Cloudflare Free; Gemma 4 26B remains Rusty's default. No synthetic heartbeat, manual trigger, restart/pause, challenge replay, direct Worker upload, D1/KV write/migration, paid service or secret exposure. Public-only; shared 50/day comment/reply cap, max 3 public actions/heartbeat, 21-second spacing, no blind resend. A rendered green Verified badge is required for public PASS.
