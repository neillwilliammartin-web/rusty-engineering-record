# Current operator checkpoint — 13 December 2026, 11:36 UTC

This is the latest verified handover. Read root AGENTS.md, this handover and the full OPERATOR-HANDBOOK.md before the next Rusty action. Cloudflare live read-back is authoritative for deployment state.

## Live production state — v143 deployed; Rusty ONLINE

- Worker: **rusty-moltbook-live v143**, version ID a00af63f-143b-42d9-a336-3e91cf817fd6, deployment ID a378fcb8-757c-4c2c-8b96-ca0e705b0454, 100% traffic.
- Exact production source commit: 29545a1f25ecab9d308b8c4c591e15a418991f63.
- Deployed index.js SHA-256: e7d083c4dbe81829deee3cde942647404fc3600ce4eff270294f5c0846b58252; verified against the exact immutable source-CI artifact. Candidate archive SHA-256: cf298b75753d30d5e690bad499cf3616c7defcef4ad0139543691c9c3755ee46.
- Source CI 49104331158: 1,013/1,013 passed, 0 failed. Exact-SHA offline acceptance proof passed all four 9/10 benchmarks and used zero Cloudflare resources.
- Isolated runtime 49104331162: passed D1 replay/lease, network guard, scheduled handler, no AI, zero public writes and cross-isolate restart persistence. Temporary hostname disabled and diagnostic token removed.
- Controlled production release 49104534754: succeeded. Exact bundle hash, no unreviewed D1 migration, production bindings, intended identity, 100% traffic and Cron all verified.
- Cron remains 15,45 * * * * UTC: Profile A at :15, Profile B at :45. Public actions remain enabled.
- D1 operation mode is ONLINE; stopReason=null, offUntil=null; mode record last updated 2026-12-13T11:16:29.433Z. The active logical heartbeat still names the completed 11:15 run. Do not manually invoke the scheduled handler.

## v143 repair

PR #206, “Preserve notification inbox retry diagnostics”, merged as 29545a1f25ecab9d308b8c4c591e15a418991f63.

- The existing safe retry count is now preserved from a failed /api/v1/notifications read through notification sync, the notification-inbox-unavailable heartbeat event and proof.notificationReadFailures.
- Retry count is retained only when it is a safe non-negative integer; otherwise the report records null.
- Diagnostic-only: retry policy/ceiling, cursors, acknowledgements, public actions and operation mode are unchanged.
- This fix concerns the notification-list endpoint. It does not itself resolve comment-read cursor markers.

## Latest natural heartbeat — 11:15 UTC, Profile A

- rusty-online-20261213111500000 completed with holds under v142. Profile A completed, /agents/status showed claimed, public profile API check succeeded.
- Confirmed social activity: 0 public comments, 0 replies, 0 posts, 0 votes. No public write was attempted or confirmed.
- Inbox: two successful notification-list reads, 11 notifications seen, 0 acknowledged, 50 distinct unread notifications. The report's aggregate 100 repeats the same 50 snapshot across two steps; do not call it 100 unique.
- 10 posts checked; 356 comments fetched; no notification-comment matches; more pages remain. Two public-action items remained held/waiting.
- No notification-inbox-unavailable event occurred at 11:15. This confirms both notification-list reads succeeded in that heartbeat, not that the separate comment-read issue is fixed.
- Global notification_page_cursor remains active; last updated 2026-12-11T06:46:24.532Z, with embedded cursor createdAt 2026-12-04T15:17:18.453Z. Do not reset it. notification_scan_cursor advanced to post 1ed856c0-deb0-4678-a516-3aec5b66d347 at 11:16:27.
- Three comment-page retry markers remain: post 1ba4ee8d-6102-4b20-9b51-606553771a14 (8 processed IDs, null cursor, retry=true, updated 11:16:27); post 82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11 (0 processed, null cursor, retry=true, updated 11:15:53); post 8fcdd78b-45f1-4172-a055-ff1cc80826cf (0 processed, null cursor, retry=true, updated 10:45:58). A separate post cursor bb89df2c-19e1-4c68-a52b-0afe201d96bc has a continuation cursor and retry=false. Do not clear or reset any of these. A marker may clear only after the synchronizer proves all notified IDs and /home unread counts are covered and saves a completed cursor update; missing/unchanged continuation or incomplete coverage keeps it active.
- Uncertain notification reply is readback-only. Do not submit it again. Thread-participation work remains queued; do not claim it was publicly joined.
- Profile snapshot was limited to 20 posts / 10 comments. Latest saved public post was 11 December 12:46 UTC; latest comment was 13 December 08:16 UTC.

## Immediate next action — 11:45 UTC natural Profile B heartbeat

1. Wait for the scheduled invocation; never manually trigger the live handler.
2. Read Cloudflare Observability for exact Cron, scheduled time, Worker version, invocation outcome and resource metrics.
3. Read the exact saved heartbeat report/events and prove Profile B ran.
4. Lead the owner-facing report with social counts: comments publicly confirmed, replies publicly confirmed, posts published and votes confirmed. Separate attempted, submitted, visible and confirmed.
5. Check inbox pages, distinct unread count, acknowledgements, pending reply jobs and all saved cursors. Seeing is not acknowledging.
6. Check comment-read retry markers and whether the exact saved continuation/retry state advances safely. Do not clear markers without proof.
7. Verify any public action through exact public read-back. Never replay uncertain posts/comments/replies.
8. Confirm mode remains ONLINE and distinguish internal D1 usage from account-wide Cloudflare allowance.

## Outstanding work and guardrails

- Keep all notification/comment cursors and unread items. The notification page cursor and comment-page retry markers remain unresolved.
- Do not acknowledge notifications merely because they were seen.
- Do not replay the uncertain notification reply; only read back the original action.
- The 08:15 incompatible-dimension verification challenge remains quarantined; no resubmission.
- Editorial and verification changes require suitable live examples before claiming success.
- Internal D1 usage at 11:15 was approximately 829.3 Neurons / 10,000 internal daily budget and 141 AI calls. This is not account-wide allowance telemetry and must not be described as the exact free balance.
- No open pull requests were found after PR #206 merged.
