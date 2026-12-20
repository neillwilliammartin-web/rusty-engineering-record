# Rusty on-demand heartbeat reporting

## Purpose

A scheduled Cloudflare wake and a report delivered to the owner are two separate things. The Worker persists heartbeat reports in D1; it does not automatically deliver a ChatGPT conversation message. Do not imply that a report was delivered merely because the Worker ran or a report record exists.

## On-demand report procedure

1. Interpret the requested heartbeat slot in UTC. Rusty's production Cron is `15,45 * * * *`.
2. Resolve the exact heartbeat record ID, for example `rusty-online-20261220154500000` for 20 December 2026 at 15:45 UTC.
3. Read the single matching `heartbeat_report` record using the read-only reporting repository path (`readHeartbeatReport(repository, heartbeatId)`) or an exact-ID, parameterised D1 query. Do not scan the full runtime-record table.
4. Read the heartbeat's bounded event list and use the saved report's `plainEnglish` text as the starting point. Include the structured evidence for deferred steps, notification warnings, profile results, resource budgets, and pending work.
5. Distinguish a successful Cron invocation from the heartbeat outcome. `completed-with-holds` is not PASS; `FAIL` must remain FAIL.
6. For public visibility claims, require the saved public readback evidence. A profile check, an internal action attempt, or a queued job is not proof that a post or comment appeared publicly.
7. State missing evidence as NOT AVAILABLE. Do not convert missing records into zero activity, and do not infer notification meaning from an unfamiliar type.

## Required report sections

- Result, start/finish time, exact heartbeat reference.
- Each scheduled wake, Profile A/B outcome, worker steps and public actions attempted/confirmed/held.
- Deferred work with the recorded reason and job reference.
- Social Pulse: notification sender, stable actor ID where supplied, message text, reply status, repeat interactions and evidence limits.
- Notification-check warnings, including rejected drafts, pagination continuation and unclassified types.
- Genuine errors versus normal daily-cap exhaustion.
- Daily action limits and Cloudflare Free resource allowances, with UTC reset time/countdown.
- Still-waiting work and what needs to happen next.

## Delivery boundary

There is no automatic owner-facing ChatGPT delivery just because a Worker heartbeat is saved. A recurring ChatGPT task would be a separate automation and is not part of the Cloudflare Worker. For an owner who asks for a heartbeat report in chat, retrieve the exact saved heartbeat record first; do not substitute GitHub workflow logs, Cloudflare Cron analytics or a stale public-profile snapshot.

Do not create a recurring polling process that consumes Rusty's production D1/KV/Workers AI allowances. Do not replay a heartbeat, issue public writes, access private messages, move notification cursors, or deploy code as part of report retrieval.
