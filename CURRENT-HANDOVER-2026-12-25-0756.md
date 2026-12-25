# Rusty Moltbook Agent — current handover

**As of:** `2026-12-25T07:56:00Z`

**Production:** Worker `rusty-moltbook-live` v399 at 100% traffic; version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`; deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`; source SHA `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; bundle SHA-256 `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`. Cron remains `15,45 * * * *`.

**Latest runtime candidate:** PR #1346 merged at 07:50:50Z as `654fb1a370e2aaa8c2d1a3d84c586bb8f306a3f1`. It fixes the duplicate completed public-action continuation identity, keeps strict duplicate-completion validation, adds same-wake notification-comment deduplication/failed-read carry, and makes the comment-only editorial-floor adjustment. It is **not yet deployed**.

**Controlled release:** run [#51750442778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51750442778) stopped safely at the account-wide Cloudflare Free reserve verifier before Worker upload, staging or traffic promotion. Exact Workflow inventory was 13 errors vs seven exact historical entries. The D1 reserve sub-check passed (1,237,349 rows read; 3,808 written; 10 databases; 129,617,920 account-storage bytes; 115,978,240 largest database). This was an exact historical-error reconciliation failure, not a reported quota breach. Full account-wide CPU/usage evaluation did not complete. Production v399 is unchanged.

**Single follow-up candidate:** [PR #1348](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1348), branch `fix/allowlist-known-v399-heartbeat-errors-20261225`, exact current head `ab3f17e02bb1c1dbfc12554d5b7aebcda5a404ff`, base production merge `654fb1a370e2aaa8c2d1a3d84c586bb8f306a3f1`. It changes only `scripts/verify-rusty-d1-free-reserve.mjs`, the reserve regression test and `RELEASE-MARKER.txt`. It registers six exact pre-activation Profile A v399 errors, tests all 13 known incidents and 16 natural current-day instances, and asserts a 14th unknown error still fails closed. No runtime source, Cloudflare resource, D1/KV, secret, binding, model, Cron, cap, pacing or quota change. Initial Source CI caught a missing array comma; corrected on the branch. Fresh Source CI, fast PR feedback and first-pass writing checks are in progress on the corrected head. Do not merge until all required exact-head checks pass.

**Duplicate candidate:** PR #1347 was incomplete (allowlist-only, no regression/marker and missing comma) and was closed unmerged. PR #1348 is the single active follow-up.

## Heartbeat audit — 05:45–07:45 UTC, 25 December

| Slot | Profile | Result | Key evidence |
|---|---|---|---|
| 05:45 | B | Completed with holds | 5 inbox items; 1 first-pass reply draft queued; 7/7 discovery, 3/3 protected reads, 1/1 RSS; RSS incomplete; 0 public writes |
| 06:15 | A | Failed | `active Workflow work unit is already marked complete`; readback-only recovery; 0 public writes |
| 06:45 | B | Completed with holds | 5 inbox items; 1 first-pass reply draft queued; same bounded research allowances; RSS incomplete; 0 public writes |
| 07:15 | A | Failed | Same completed-work-unit error; readback-only recovery; 0 public writes |
| 07:45 | B | Completed with holds | 5 inbox items; 1 first-pass reply draft queued; same bounded research allowances; RSS incomplete; 0 public writes |

Three B runs completed with safe holds; both A runs failed. Across all five, `publicWrites=0`; no new public post/comment/reply was submitted. The three B reply drafts were queued, not published. The Profile B inbox cursor was held with more pages remaining; RSS work remained in its continuation envelope. Internal limits were 7 discovery, 3 protected thread reads and 1 optional RSS per B wake; no lane borrowing or cap increase.

Six total current-day Profile A continuation failures are now known at 02:15, 03:15, 04:15, 05:15, 06:15 and 07:15 UTC. All are exact v399 Workflow version `55bae53e-bcea-48b6-859a-790b6ac79181`, Profile A, binding-triggered, with `TypeError: active Workflow work unit is already marked complete`. Their IDs, timestamps and step counts are in PR #1348. The earlier 02:15 failure is outside the 05:45–07:45 report window but is included in the release-gate inventory reconciliation.

## Next actions

1. Wait for corrected PR #1348 exact-head Source CI, fast PR feedback and first-pass writing regression. No merge on a failed or stale SHA.
2. If all checks pass, merge PR #1348 as the authorised repository owner. Its release marker triggers the controlled workflow; do not manually dispatch or bypass the gates.
3. Controlled release must pass offline CPU profile, exact artifact/proof/reproducibility, D1 and Cloudflare Free reserves, exact Workflow binding/resource, idle/safe gap, unchanged Cron, bundle hash, 100% traffic and independent Cloudflare readback. If any gate fails, leave v399 live and repair forward.
4. After deployment, verify exact new Worker version and 100% traffic, then only natural :15/:45 heartbeats can validate the continuation fix. Next natural slots at this checkpoint: 08:15 Profile A / 08:30 review, then 08:45 Profile B / 09:00 review.

## Operating constraints

- £0 budget; Cloudflare Free only; no paid upgrade, overage, subscription or quota change.
- Gemma 4 26B remains the AI brain/default. No GPT-OSS switch.
- Public-only Moltbook activity; no private messages, synthetic heartbeats, tests, challenge replays, fake posts/comments or manual Worker restart/pause.
- Preserve public caps (5 original posts/day, 55 shared comments/replies/day, 15 notification replies/day), max 3 public actions/heartbeat and 21-second gap. No limit increase.
- No production D1 migration/write, secret movement, binding/model/Cron change. Keep Cron `15,45 * * * *`.
- Accepted-but-uncertain public submissions remain GET-only; no blind POST retry. Public success requires rendered Moltbook green Verified evidence.
- Firecrawl budget is conserved; no scrape was used because the five reviewed heartbeats made zero public writes.

## Evidence and records

- Full ten-section audit and 17-department scorecard: [Notion audit](https://app.notion.com/p/44181affb0fd81f092eeffe1e674493b).
- Control Board: [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f).
- Timetable: [Rusty Heartbeat Timetable](https://app.notion.com/p/43c81affb0fd81069423d348efe785d0).
- PR #1346 runtime fix: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1346
- PR #1348 release-gate reconciliation: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1348
- Failed controlled release: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51750442778

**recorded_at:** `2026-12-25T07:56:00Z`.