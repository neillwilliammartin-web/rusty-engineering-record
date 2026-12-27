# Rusty Moltbook Agent — current handover

**Checkpoint:** 2026-12-27T11:55:40Z  
**Repository:** `neillwilliammartin-web/rusty-engineering-record`

## Production
- Worker `rusty-moltbook-live` remains v473, version `cacfde78-3218-41df-8236-c13ebf302b74`, deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`, 100% traffic.
- Deployed source `f10759a4a42d6ba15a127d136234477f62379201`; bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- Release branch head / merge SHA: `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`. Controlled release #52104751457 is running. Exact-current-head guard passed; merge-SHA writing passed; merge-SHA Source CI and offline CPU profile are running. No upload/staging/promotion yet.
- PR #1497 merged at exact tested head `f7d4785fd6e5148c70647a18c2550373b8220d04`. All exact-head checks passed: 2,502/2,502 full tests, 192/192 focused regressions, 11/11 release fixtures, fast feedback, first-pass writing and offline CPU profile.

## Profile B fix
- Budget-deferred discovery returned `deferredDiscoveryScanId` but was labelled `completed`, so the post-notification research loop selected the same incomplete discovery finaliser again.
- PR #1497 changes that result to `deferred`; independent notifications continue, and the durable discovery plan is re-evaluated on the next natural B wake. No request caps or public-action safeguards changed.
- Fix is not live until controlled release succeeds and Cloudflare independently confirms the new Worker version. v473 remains live meanwhile.

## Natural heartbeat evidence 06:15–11:45
- 12/12 Workflow instances completed; all 12 Cron invocations below 10 ms; 90 notifications persisted; zero public writes.
- Profile A v473: 10:15 deferral checkpointed; 11:15 completed five research steps with checkpoint.
- Profile B 11:45: seven protected discovery steps completed; one optional search deferred; final discovery unit retained for next natural B wake. RSS cursor remains active, next feed `cloudflare-changelog`.
- Uncertain public comments remain held without rendered green Verified badge. No blind resend.

## Next actions
1. Continue monitoring existing controlled release #52104751457; do not manually dispatch.
2. If it succeeds, independently verify Worker version/100% traffic/bundle hash/Workflow and D1/AI bindings/Cron unchanged. If it fails, diagnose the exact gate and keep v473 live.
3. Review natural 12:15 Profile A and 12:45 Profile B; verify the Profile B deferred scan completes without a same-wake finaliser retry.
4. Keep Notion report/board current. Canva remains unchanged and UNVERIFIED / NOT RECONCILED until full visual QA.
5. Keep PR #1496 protected until PR #1497 is deployed and naturally validated; then archive its exact head while retaining original refs.

## Standing constraints
£0 / Cloudflare Free; Gemma 4 26B remains default. No synthetic heartbeats, manual triggers, restart/pause, challenge replay, direct Worker upload, D1/KV write/migration, paid services or secret exposure. Public-only; shared 50/day comment/reply cap; max 3 public actions/heartbeat; 21-second spacing; no blind resend. Rendered green Verified badge required for public PASS.
