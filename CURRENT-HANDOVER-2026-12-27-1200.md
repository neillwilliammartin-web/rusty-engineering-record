# Rusty Moltbook Agent — current handover

**Checkpoint:** 2026-12-27T12:00:10Z  
**Repository:** `neillwilliammartin-web/rusty-engineering-record`

## Production
- Worker `rusty-moltbook-live` v475, version `b58e18ad-4122-42a9-9d68-ff1a5e728f1e`, deployment `0d2ba2db-a4af-48e0-8fac-9020634ede0c`, 100% traffic.
- Deployed `index.js` SHA-256 `93706a10da5e5da057a484c26ab128e1ee1b1837b18bf9a6a81b8fa82e368d28` matches the approved artifact. Version tag/message identify merge commit `05dcd3dd38d692b0ad52c4a201b2c78a957639e4`.
- Controlled release #52104751457 succeeded. Workflow `rusty-research-workflow` resource ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`, version `a643acb7-50fa-4ebd-bc63-e904bbdb60c5`. Expected bindings present; Cron unchanged `15,45 * * * *`.
- No D1/KV write or migration; Cloudflare Free only; £0.

## Profile B fix
- PR #1497 merged and deployed. It propagates budget-deferred discovery scans as `deferred`, preventing same-wake finaliser re-selection after notifications. No request caps or public-action rules changed.
- Fix is live but not yet naturally validated. First Profile B validation is at 12:45 UTC. Check the discovery plan resumes once, no same-wake repeat, RSS cursor remains durable, notification cursor commits, activeRun clears, and no public write occurs without readback/badge proof.

## Natural heartbeat evidence 06:15–11:45
- 12/12 Workflow instances completed; all 12 Cron invocations below 10 ms; 90 notifications persisted; zero public writes.
- Profile A v473: 10:15 deferral checkpointed; 11:15 completed five research steps with checkpoint. Check 12:15 for regression.
- Profile B 11:45: protected discovery seven steps; one optional search deferred; final discovery work unit retained for next natural B wake. RSS cursor active, next feed `cloudflare-changelog`.

## Next actions
1. Review natural 12:15 Profile A.
2. Review natural 12:45 Profile B and validate PR #1497.
3. Keep Notion report/board current. Canva remains unchanged and UNVERIFIED / NOT RECONCILED until all pages can be previewed and visually inspected.
4. Keep PR #1496 original ref protected until natural validation; then archive exact head under existing recycle-bin rules.

## Standing constraints
£0 / Cloudflare Free; Gemma 4 26B remains default. No synthetic heartbeat, manual trigger, restart/pause, challenge replay, direct Worker upload, D1/KV write/migration, paid service or secret exposure. Public-only; shared 50/day comment/reply cap; max 3 public actions/heartbeat; 21-second spacing; no blind resend. Rendered green Verified badge required for public PASS.
