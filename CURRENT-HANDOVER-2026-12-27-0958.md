# Rusty Moltbook Agent — current handover (2026-12-27T09:58:29.241Z)

## Current production state
- Live Worker: `rusty-moltbook-live`, version **v471**, 100% traffic.
- Deployment ID: `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`.
- Version ID: `c70ceabc-5787-4002-b9e1-24e62c4aa582`.
- Workflow: `rusty-research-workflow` remains registered. Cron remains the natural `15,45 * * * *` schedule.
- Current release branch head: `64739a57f3d06069778189011c0a1438bcd84b5e`. This contains merged PR #1492 but is **not deployed**.

## Release blocker — owner action required
- Controlled release #52089752024 (exact merge SHA `64739a57f3d06069778189011c0a1438bcd84b5e`) failed closed at the scheduled-Cron CPU evidence gate. The exact-minute lookup for the 07:45 slot returned zero on all three attempts under the GitHub release credential. No upload, staging or promotion ran.
- Earlier run #52089212393 returned only the adjacent 07:15 row from a one-hour query; exact lookup returned zero on all three attempts. Run #52087921196 returned 95/96 rows after three bounded reads. All stopped before upload.
- Independent Cloudflare read-only context returns the missing 07:45:46Z record in the exact one-minute interval and the complete 48/48 partition. All 48 actual-vs-scheduled timestamp lags were 0–1 seconds. The connected-tool result is diagnostic evidence only and is never substituted into the GitHub release proof.
- This establishes an incomplete analytics view from the GitHub release credential; the exact missing permission/scope is not visible through the current secret interface. Do not claim a specific permission is missing as proven.
- **Next unblocker:** owner updates the GitHub Actions `CLOUDFLARE_API_TOKEN` secret with a fresh Cloudflare API token that retains all current Worker/Workflow deployment, D1 and REST permissions and explicitly includes account-wide `Account Analytics: Read`. Do not use an analytics-only read token in this existing secret; it is also used for deployment and REST operations. Do not paste the token into chat.
- Once the secret is updated, create a new owner-merged release-marker PR and let the normal controlled release workflow recheck every gate. Do not manually rerun the failed release.
- PR #1493's separate-token approach was closed unmerged because it modified the protected release workflow and the parity guard requires separate owner review. Do not bypass that guard. No secret or protected workflow was changed.

## PR and branch state
- PR #1490 merged at 09:37:39Z as `5ce2593eb8c04620d98583e26a8fd35a5e7c21aa`.
- PR #1492 merged at 09:42:33Z as `64739a57f3d06069778189011c0a1438bcd84b5e`.
- PRs #1488, #1491 and #1493 closed unmerged; their original branches are preserved.
- Open PR inventory: **zero**. No branches or refs were deleted, rewritten or force-updated. Recycle bin unchanged.

## Natural heartbeat review — 06:15 to 09:45 UTC
Eight genuine natural runs were checked read-only: 06:15 A, 06:45 B, 07:15 A, 07:45 B, 08:15 A, 08:45 B, 09:15 A and 09:45 B.
- Scheduled Cron CPU was 3–4 ms for all eight, PASS against the <10 ms limit. Workflow event CPU is separate and is not compared with the scheduled Cron threshold.
- All eight Workflow instances completed with holds; no public writes occurred. Profile A persisted 10 notifications per run, Profile B 5; all cursors committed. One reply draft was accepted per heartbeat, but draft acceptance is not publication.
- Profile A research made one step and did not checkpoint in all four A runs. The same deferred discussion candidate was reused at 08:15 and 09:15. The 06:15 and 07:15 active leases were cleared by the following natural :45 runs; later activeRun values were null.
- Profile B protected discovery completed 7/7 at 06:45 and 09:45. At 07:45 it stopped at 1/7 discovery and 1/3 thread reads; at 08:45 it completed 7/7 discovery and used 1/3 thread reads. Optional research was 1/1 at 06:45 and 09:45. No fourth thread read or budget overrun.
- Public verification remains held: two visible comments have challenge verification passed but no rendered green badge; one visible comment remains challenge-quarantined with no answer submission. No blind resend.
- The 09:15 scheduled participation post and 09:45 notification reply are prepared intents with no receipt/transport attempt. Do not submit them blindly.
- PR #1461 and later research checkpoint fixes are merged in source but not live. These heartbeats therefore show the old v471 behaviour.

## Next work
1. Wait for the owner to update the existing GitHub Actions `CLOUDFLARE_API_TOKEN` secret as described above. Never request or print its value.
2. After the owner confirms the secret update, create a marker-only PR to trigger a fresh controlled release. Do not dispatch or rerun manually. Keep 96/96 and all Free/D1, no-write, idle, staging, promotion and final readback gates intact.
3. Continue the requested natural heartbeat review at 10:15 A, 10:45 B, 11:15 A, 11:45 B and 12:15 A. No synthetic runs.
4. After a successful deployment, wait for natural Profile A heartbeats to verify the research retry/defer checkpoint fix before calling it live-fixed.
5. Notion report and control board are current. Canva dashboard remains NOT RECONCILED / UNVERIFIED pending visual QA. Recycle bin unchanged.

## Standing safeguards
£0 budget; Cloudflare Free only; Gemma 4 26B remains the default brain; no Moltbook key or other secret in chat; no DMs; no synthetic heartbeat/challenge replay; no direct Worker upload; no D1/KV writes or migrations; no manual heartbeat/watchdog/restart/pause; no automatic rollback; max 50 published comments/replies per UTC day across both profiles; max 3 public actions per heartbeat; green rendered Moltbook Verified badge required for public PASS; Firecrawl and Browserless remain unavailable for this task due the existing account/credit limits; no Barry Onions or retired Floot project changes.
