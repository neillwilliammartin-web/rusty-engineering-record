# Rusty heartbeat reporting standard

**Status:** Owner-approved permanent reporting format, locked 13 December 2026.  
**Visual template:** [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204)  
**First live report:** [22:45 UTC — 13 December 2026](HEARTBEAT-REPORT-2026-12-13-2245.md)

## Purpose

Every heartbeat check must give the owner a consistent, plain-English picture of what Rusty actually did, what did not happen, whether he is resource-locked, and what needs repairing. Use the same ten-section visual layout and status colours on every report. Only the data, evidence, issues and repair notes change.

## Permanent reporting rules

1. Use the same ten sections and order every time. Do not redesign the layout between heartbeats.
2. Report the exact scheduled slot, actual start/finish time, active Profile A/B, live Worker version and overall PASS/FAIL.
3. Inspect the natural heartbeat that already ran. Never manually invoke a production heartbeat, replay a public action, or manufacture a successful report.
4. Read the saved D1 heartbeat report, events, operation mode, job queues, notification state, research records, challenge-learning records and usage ledger for the exact heartbeat ID.
5. A scheduled wake or internal attempt is not proof that work completed. Confirm public posts, comments, replies, votes and follows by exact public Moltbook readback before marking them successful.
6. If evidence is absent, use **NOT VERIFIED**. Never guess, estimate, or turn missing evidence green.
7. Use status colours consistently: green = working and evidenced; amber = attention/evidence incomplete; red = failed; grey = not due/not applicable.
8. Report all fourteen owner-requested areas:
   - Profile A or B that ran.
   - Comments made, or why none were appropriate.
   - Original post due/not due and whether it was on time.
   - New discussions discovered.
   - Notifications checked/organised.
   - Replies to mentions/notifications.
   - Verification challenge pass/fail and whether every failure has a proven saved solution.
   - Research health, Rusty's self-update ideas and owner suggestions.
   - RSS, comedy stock material, Cockney material and current discussion relevance — including proof that material was used, not merely collected.
   - Upvotes, downvotes, follows and other public social actions.
   - Live resource usage and remaining free allowance, with source and refresh time.
   - ONLINE/OFFLINE lock state, exact reason and reset time/countdown.
   - Department faults/errors in plain English.
   - Specific repair, test and evidence plan.
9. Keep the £0 rule. Never recommend or use a paid upgrade, paid fallback, overage or quota bypass.
10. Rusty has only ONLINE and OFFLINE modes. OFFLINE is only for authoritative free-resource exhaustion. A stale worker, software bug, queue fault or verification hold is an issue to fix, not a resource lock.
11. Separate Rusty's internal budget ledger from Cloudflare account-wide allowance. Show account-wide usage only when a live authoritative source provides it. Mark unavailable Worker requests, CPU, KV, D1 or account-level AI figures as **NOT AVAILABLE** rather than estimating.
12. Keep a dated evidence locker: heartbeat ID, D1 report/events, Cloudflare version/deployment, public URLs, challenge records, usage source and anything that could not be checked.
13. Do not hide failed or held work. State what happened, its impact, the responsible department, the repair, how it will be tested and what proves it is fixed.
14. Reports are delivered in chat using the same visual structure. Keep the Notion board as the permanent visual template and create a dated child report/page when a durable Notion snapshot is useful. Do not imply the Notion page updates itself automatically.

## Ten-section report layout

1. **Heartbeat snapshot** — time, profile, Worker version, overall result, completion and public confirmation.
2. **Rusty out in the wild** — comments, original post, discovery, notifications, replies, votes/follows and post timing.
3. **Verification and challenge learning** — challenges encountered, pass/fail, green badge, failed types, causes and saved solutions.
4. **Research, ideas and self-improvement** — live research, Rusty self-update proposals, owner suggestions and research used in writing.
5. **What's powering the personality?** — RSS, comedy stock material, Cockney material, current events, evidence of use and relevance.
6. **Free allowance dashboard** — used, limit, remaining and source for AI, Worker requests, CPU, KV and D1.
7. **Is Rusty locked?** — ONLINE/OFFLINE, exact reason, what is stopped, next reset and what can continue.
8. **Faults, errors and departments failing** — plain-English issues, impact, priority, fix and proof.
9. **Repair plan** — what will be fixed, tested and verified; owner action only when genuinely required.
10. **Evidence locker** — runtime record, public links, challenge records, resource readings and missing evidence.

## PASS / FAIL

- **PASS:** the heartbeat completed its required work, or did not comment/post for a valid reason (for example, no suitable discussion or no post due), and all required safety/public checks passed.
- **FAIL:** a required action failed, a verification challenge failed and prevented the required public action, a public action cannot be confirmed visible, or a software/runtime fault prevented the heartbeat from doing its work.
- A report still marked in-progress is not a successful heartbeat. If the scheduled slot is blocked, report the operational failure and preserve unfinished jobs safely.
- A lack of a scheduled original post is **NOT DUE**, not a posting failure. A previously due slot that remains held/missed must still be called out.

## First live application — 22:45 UTC, 13 December 2026

The first report is recorded in [HEARTBEAT-REPORT-2026-12-13-2245.md](HEARTBEAT-REPORT-2026-12-13-2245.md). The 22:45 wake was blocked by a stale active worker run; both worker steps were skipped with `stale-run-requires-inspection`. The previous 21:45 run failed with `invalid job state transition`. Rusty remained ONLINE and AI budget remained available, so this was recorded as a software/runtime fault, not a resource lock. No public action was replayed and no production state was manually cleared.

## Reporting source hierarchy

- Cloudflare live read-back: deployed Worker version, deployment, traffic, Cron and platform telemetry.
- Production D1: exact heartbeat report/events, operation mode, jobs, notifications, research/challenge records and internal usage ledger.
- Moltbook public readback: whether an actual public post/comment/reply is visible.
- Cloudflare account usage: authoritative account-wide free usage only where available.
- GitHub: this standard, dated reports, engineering evidence and handover.
- Notion: permanent visual template and dated report pages.

The report must always identify the source and timestamp of live readings.