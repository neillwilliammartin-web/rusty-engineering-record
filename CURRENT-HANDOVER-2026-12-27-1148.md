# Rusty Moltbook Agent — current handover

**Checkpoint:** 2026-12-27T11:48:30Z  
**Repository:** `neillwilliammartin-web/rusty-engineering-record`

## Production

- Worker `rusty-moltbook-live` v473, version `cacfde78-3218-41df-8236-c13ebf302b74`, deployment `dff0f8df-80a3-4023-8e4b-a4d19b4fed0d`, 100% traffic.
- Exact release commit `f10759a4a42d6ba15a127d136234477f62379201`; deployed bundle SHA-256 `ccb8f52db4861c396e9c0b643256824a899372e5e08b66cc5f3a0bd32dd9ced4`.
- Controlled release #52091716304 succeeded after PRs #1494/#1495. Workflow `rusty-research-workflow` is present with the expected class and bindings. Cron remains `15,45 * * * *`.
- No production D1/KV write or migration occurred. Cloudflare Free only; £0.

## CPU and release evidence

- Strict scheduled Cron requirement remained 96 unique successful natural slots across two 24-hour windows.
- Exact missing 07:45 sample was recovered through one narrowly filtered Workers Observability query, 35,224,345 bytes under the 50 MB cap.
- Baseline: 96 samples; median 4.423 ms; p95 8.55 ms (<10 ms); maximum 13.802 ms.
- All 12 natural Cron invocations from 06:15 through 11:45 succeeded, each below 10 ms.

## Heartbeats 06:15–11:45

- 12/12 Workflow instances completed successfully; six Profile A and six Profile B.
- 90 notifications persisted; all 12 cursors committed; one reply draft accepted per wake; zero public writes.
- Profile A: pre-v473 wakes deferred candidates before checkpoint. v473 10:15 safely deferred with checkpoint; v473 11:15 completed five research steps with checkpoint. Check again at 12:15.
- Profile B: 07:45/08:45 had protected research incomplete after nine steps; 09:45 and 11:45 completed the protected discovery slice but retained final discovery work due public-action priority. 10:45 safely deferred on RSS budget exhaustion and saved a durable feed cursor. Current cursor: last `openai-news`, next `cloudflare-changelog`. The 11:45 discovery plan remains in progress; one optional search deferred due request budget. Check at 12:45.
- Public safety: zero public writes. Existing comments remain visible-unverified, challenge-quarantined or challenge-verified without rendered green badge. No green badge means no public PASS. New notification reply drafts were not published because immediate readback reserve was unavailable.

## Branch and archive state

- Release branch head is exact deployed commit `f10759a4a42d6ba15a127d136234477f62379201`.
- Open PRs: 0. PR #1493 (separate Account Analytics token) remains parked for owner review. PRs #1494/#1495 and deployed recovery branches remain protected.
- Exact PR-head snapshots for #1471, #1472, #1474, #1479, #1480, #1481, #1482, #1484, #1485, #1487, #1488 and #1491 plus one duplicate ordering branch are registered in `RECYCLE-BIN.md`. Archive refs independently verified; original refs retained; no deletion/movement/force-update/rewrite.

## Next actions

1. Review the natural **12:15 Profile A** Workflow and exact scheduled Cron evidence.
2. Review the natural **12:45 Profile B** Workflow; confirm the discovery plan and saved RSS cursor resume with a fresh budget. Keep the 7-discovery-request and 3-thread-read limits.
3. Continue checking notifications, cursor commits, public readback reserve, exact challenge outcome and rendered green badge. Never resend uncertain actions.
4. Keep Notion report and control board updated. Canva design remains unchanged and **UNVERIFIED / NOT RECONCILED** until all pages can be previewed and visually inspected.
5. Do not manually trigger heartbeats, restart/pause Workers, replay challenges, directly upload Worker versions, or write/migrate production D1/KV.

## Standing constraints

- Gemma 4 26B remains Rusty's default AI brain. Do not switch to GPT-OSS.
- £0; Cloudflare Free only; no paid services.
- Public-only; no DMs. Shared max 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; no blind resend.
- Firecrawl is not to be used this billing period; Browserless is at its account limit; PostHog only minimal content-free summary.
- Automatic rollback disabled; manual emergency rollback only.
