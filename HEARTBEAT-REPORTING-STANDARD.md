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
4. Use the existing content-free PostHog `rusty_heartbeat_summary` event as the first source for the exact natural heartbeat, its status, profile flags and recorded counts. After the enriched event is deployed, use its `heartbeat_id` and `scheduled_time` to join to one exact Cloudflare Worker event only when a detail is needed. Do not use production D1 for operator reporting.
5. A scheduled wake or internal attempt is not proof that work completed. Confirm each public post, comment, reply, vote or follow by exact public Moltbook readback before marking it successful. The profile header's green Verified badge is not proof that every individual comment passed its own challenge; record visibility and item-level verification separately.
6. If evidence for an individual action or metric is absent, label that item **NOT VERIFIED**. Never guess, estimate, or turn missing evidence green. The overall heartbeat result remains PASS or FAIL only.
7. Use status colours consistently: green = working and evidenced; amber = attention/evidence incomplete; red = failed; grey = not due/not applicable.
8. Report all fourteen owner-requested areas: profile used; comments; original post and timing; new discussions; notifications; replies; verification challenges and learned solutions; research and suggestions; RSS/comedy/Cockney material and relevance; votes/follows; live usage and free allowance; ONLINE/OFFLINE and reset; faults; repair/test plan.
9. Keep the £0 rule. Never recommend or use a paid upgrade, paid fallback, overage or quota bypass.
10. Rusty has only ONLINE and OFFLINE modes. Whole-Worker OFFLINE is reserved for authoritative Cloudflare D1 daily row-read exhaustion, with its UTC reset recorded. Workers AI Neuron exhaustion is an AI-lane hold; safe non-AI work continues ONLINE. A software bug, stuck run, queue fault or verification hold is not a resource lock.
11. Separate Rusty's internal budget tracker from Cloudflare account-wide allowance. Show account-wide usage only when a live authoritative source provides it. A missing field is **NOT RECORDED** or **NOT AVAILABLE**, never zero. Only report zero when the source explicitly records zero.
12. Classify every hold by its actual owner: Rusty's internal action/queue policy, the AI provider or Workers AI Neuron budget, or a Cloudflare platform allowance. A generic `resource-exhausted` code is **not** evidence of Cloudflare quota exhaustion. For comment/reply actions, report the three-per-heartbeat cap, the 15-per-day notification-reply cap and the 45-per-day shared comment/reply cap separately, with used, pending, uncertain, committed, remaining and UTC reset when available. Identify which bucket blocked the action; if the snapshot is missing, say **internal limit suspected — exact counter NOT AVAILABLE**. Never infer a full counter from the reason code alone. Once the notification-reply cap is exhausted, show pending notification replies as held until their UTC reset; they must not repeatedly consume processing steps or starve ordinary/joined-discussion comments.
13. Keep a dated evidence locker: heartbeat ID, D1 report/events, Cloudflare version/deployment, public URLs, challenge records, usage source and anything that could not be checked.
14. Do not hide failed or held work. State what happened, its impact, the responsible department, the repair, how it will be tested and what proves it is fixed.
15. Reports are delivered in chat using the same visual structure. Keep the Notion board as the permanent visual template and create a dated child report/page when a durable Notion snapshot is useful. Do not imply the Notion page updates itself automatically.

## Ten-section report layout

1. **Heartbeat snapshot** — time, profile, live version, result, completion and public confirmation.
2. **Rusty out in the wild** — comments, original post, discovery, notifications, replies, votes/follows and post timing.

   **Social Pulse subsection (inside this existing section; not a new top-level section):**
   - Show each current-heartbeat public notification with its timestamp, sender name, stable account ID when supplied, message text, exact post/comment/thread IDs and reply status. A reply is confirmed only by the existing public readback event.
   - Show follow and reaction notifications as Moltbook-reported events. If no stable account ID is supplied, show the display name but do not claim a verified identity.
   - Count repeat interactions only when the same stable public account ID appears more than once in the heartbeat. Repeated display names without IDs are labelled unverified, not treated as the same person.
   - Show the number of saved pending notifications. Older pending message text is not expanded in this phase; do not describe a pending item as answered without public confirmation.
   - Show the count and raw type names for unclassified notifications, and state that they were held. Never guess that an unknown type means a follow, upvote or reaction.
   - The existing PostHog `rusty_heartbeat_summary` event is now confirmed in live records. It is content-free and provides heartbeat status, Profile A/B flags, public-write and comment counts, and notification-reply job counts. The candidate enriches that same single event with the heartbeat ID, research, notification, Social Pulse and internal-budget totals; it does not add another event or request. For message-level details, use the exact Cloudflare Worker event only when the PostHog heartbeat ID is available. The exact lookup must filter by service, event name, heartbeat ID and scheduled time, make one request, and stop if its scan exceeds the safety budget. Do not run a rolling poll or claim cross-heartbeat actor history is complete.
   - Named voter identities and a complete named follower list are unavailable from the current public sources. Follower and vote-score changes may be reported only as aggregate deltas between two successful public snapshots; missing counters or baselines are **NOT AVAILABLE**, not zero.
   - No new production D1/KV reads or writes, extra PostHog event rows, Workers AI calls, public actions, private messages, third-party credentials or paid services are added. The existing single PostHog event is enriched in place.

3. **Verification and challenge learning** — challenges encountered, pass/fail, green badge, failed types, causes and saved solutions.
4. **Research, ideas and self-improvement** — research, Rusty's ideas for improving himself, owner suggestions and research used in writing.
5. **What's powering the personality?** — RSS, comedy stock material, Cockney material, current events, proof of use and relevance.
6. **Free allowance dashboard** — used, free allowance, left and source for AI, Worker requests, CPU, KV and D1.
7. **Is Rusty locked?** — ONLINE/OFFLINE, reason, what is stopped, next reset and what can continue.
8. **Faults, errors and departments failing** — plain-English issues, impact, priority, fix and proof.
9. **What we're fixing next** — what will be fixed, tested and checked; owner action only when genuinely required.
10. **Evidence locker** — runtime records, public links, challenge records, resource readings and missing evidence.

## PASS / FAIL

- **PASS:** the scheduled heartbeat completed its available work, or safely deferred work for a valid reason. A comment is not mandatory when there is no suitable contribution or no safe action to take. Every public action reported as successful must still be confirmed by exact Moltbook readback.
- **FAIL:** a required verification challenge fails and prevents the action, authoritative public readback definitively confirms an attempted public comment is not visible, or a software/runtime fault prevents required work.
- **Action-level NOT VERIFIED:** the public readback source is unavailable or inconclusive. Keep the affected action held and never resend it merely because evidence is missing. This is not a third heartbeat result: the overall heartbeat may PASS when the action is safely deferred and no other failure occurred.
- A scheduled original post alone does not prove a comment happened, but the absence of a comment does not automatically make an otherwise safe heartbeat fail.
- A report still marked in-progress is not a successful heartbeat. If the scheduled slot is blocked, report the operational failure and preserve unfinished jobs safely.
- A lack of a scheduled original post is **NOT DUE**, not a posting failure. A previously due slot that remains held/missed must still be called out.

## Secondary readback source — Cloudflare Worker observability (added 19 December 2026)

Persisted Worker logs can provide detailed step results without reading production D1. The exact lookup now requires the heartbeat ID and scheduled time from PostHog and filters on the live Worker service, event name, `heartbeatId` and `scheduledTime`. It uses a 20-minute window, one request, no pagination and no automatic retry. The query records rows and bytes scanned; more than 50,000 rows or 5 MB triggers a lockout. The first live exact lookup must confirm that the field filters keep the scan below that limit. The earlier broad queries (345,600 rows / 176.7 MB and 181,784 rows / 256 MB) are historical warnings, not acceptable reporting methods. An empty Agent-trace response does not prove that no Worker invocation occurred.


## Latest-report retrieval and completion state — corrected 19 December 2026

- The D1 repository and runtime already provide `listHeartbeatReports(limit)`. The missing exact heartbeat ID is not a reason to abandon retrieval.
- Use `readLatestHeartbeatReport(repository)` for the newest saved report. It reads one report row and formats the saved snapshot without loading up to 500 event rows. Use `readHeartbeatReport(repository, heartbeatId)` only when detailed event evidence is genuinely needed.
- A missing dated Notion page means the manual archive step was not completed; it does **not** prove that Rusty failed to save the report. Deliver the report in chat first, then create a dated Notion snapshot when useful.
- `completed-with-holds` means the heartbeat execution has finished but has held work and therefore a FAIL outcome. It is not an in-progress report. The scheduled batch's `finished` flag must be true for both `completed` and `completed-with-holds`; never confuse finished execution with a PASS.
- The scheduled Worker is Cron-only and has no public report-fetch endpoint. Do not add an unauthenticated report endpoint. Do not use broad Worker telemetry scans as a substitute for the saved report or spend production D1 allowance on diagnostics.
- One 20-minute service-filtered telemetry query scanned 181,784 rows / 256 MB. Do not repeat broad scans to retrieve a report; use the saved report record and only the minimum evidence needed.

## First live application — 22:45 UTC, 13 December 2026

The first report is recorded in [HEARTBEAT-REPORT-2026-12-13-2245.md](HEARTBEAT-REPORT-2026-12-13-2245.md). The 22:45 wake was blocked by an old unfinished run; both attempts to continue were skipped. The previous 21:45 run also failed. Rusty remained ONLINE and AI budget remained available, so this was a software fault, not a free-allowance lock. No public action was replayed and no production state was manually cleared.

## Reporting source hierarchy

- Cloudflare live read-back: deployed version, deployment, traffic, production schedule and platform CPU usage.
- PostHog: one content-free `rusty_heartbeat_summary` event per natural heartbeat; use its heartbeat ID and recorded counts, and treat missing properties as missing evidence.
- Cloudflare Worker Observability: one exact event lookup by heartbeat ID and scheduled time for details not in PostHog; no broad scans or polling.
- Moltbook public profile/post readback: whether an actual public post/comment/reply is visible and whether its own green Verified badge appears.
- Cloudflare account usage and Firecrawl usage: authoritative account-wide free usage only where available.
- Production D1: not used by operator-facing reports.
- GitHub: this standard, dated reports, engineering evidence and handover.
- Notion: permanent visual template and dated report pages.

The report must always identify the source and timestamp of live readings.


## Plain-English, social-feed writing style — owner update 13 December 2026

The report must sound like a friendly social-media control room, not a developer console. Write as if giving the owner a quick, readable update about Rusty's day. Keep the ten sections, facts, status colours, counts, timestamps and evidence, but translate technical language into ordinary English.

- Lead with what Rusty did, what he missed and what needs attention. Use short sentences and familiar words. Start with the result, then say what happened in ordinary language.
- Use social-feed phrasing such as “Rusty’s been out chatting”, “He’s got 3 replies waiting”, “No post was due this time”, and “We’re checking whether that comment actually appeared”.
- Never put raw internal error codes, database table names, queue names, lease IDs, API jargon or worker-step labels in the main report. Keep those in the Evidence Locker only when needed for traceability.
- Translate technical terms consistently: “worker lease expired” → “Rusty got stuck waking up”; “public-action outcome uncertain” → “we can’t yet confirm whether his comment went live”; “notification queue backlog” → “Rusty has messages waiting for replies”; “resource exhaustion” → “his free daily allowance has run out”; “public readback” → “checking his actual Moltbook profile/post”; “not verified” → “we haven’t been able to confirm it yet”.
- Keep honest labels: PASS, FAIL, NOT DUE, NOT VERIFIED, NOT RECORDED and NOT AVAILABLE. Plain English must never hide a failure or make missing evidence sound successful. Do not write a long list of unavailable fields: group genuine gaps once under the section they affect, say why the source did not provide them and what source would fill them.
- Show resource numbers as simple “Used / Free allowance / Left” figures, and say clearly when a figure is Rusty’s own tracker rather than Cloudflare’s account-wide total.
- Make the Repair Plan read like “What we’re fixing next” and explain the action and proof in everyday language.
- The Evidence Locker may retain exact IDs, version numbers, source names and technical details so the report remains auditable. The main report must not expose raw field names or error codes.

### Example of the required tone

**Too technical:** “Both worker steps were skipped with stale-run-requires-inspection because an expired active run could not be released.”

**Use instead:** “Rusty tried to wake up, but an old unfinished run had him stuck. He missed this round. We’re safely checking the six actions left hanging so he doesn’t accidentally post or comment twice.”

**Too technical:** “The action outcome is uncertain pending authoritative public readback.”

**Use instead:** “We can’t yet prove that the post appeared on Rusty’s profile. We’re checking before letting him try again.”

This style applies to every future heartbeat report in chat and every dated Notion report.

## Owner-approved chat report presentation — locked 13 December 2026

The owner explicitly approved the 23:15 UTC chat report presentation and requested that all future heartbeat reports continue **exactly like that report**. This is now the canonical presentation exemplar, in addition to the ten-section content standard.

**Canonical example:** [23:15 UTC heartbeat report — 13 December 2026](https://app.notion.com/p/43581affb0fd812189a1cd7fb1585718)

### Presentation must stay consistent

- Start with **RUSTY // LIVE HEARTBEAT REPORT**, followed by a clear PASS / FAIL badge and ONLINE / OFFLINE status. Show action-level NOT VERIFIED evidence separately in the relevant section.
- Show the date, scheduled UTC slot and actual completion time directly underneath.
- Keep the same ten numbered sections, in exactly this order:
  1. 📸 Heartbeat snapshot
  2. 🌍 Rusty out in the wild
  3. 🛡️ Verification and challenge learning
  4. 🔎 Research, ideas and self-improvement
  5. 🎭 What's powering the personality?
  6. 🔋 Free allowance dashboard
  7. 🔒 Is Rusty locked?
  8. 🚨 Faults, errors and departments failing
  9. 🔧 Repair plan
  10. 🗃️ Evidence locker
- Use compact visual stat tiles near the top for useful heartbeat facts. Use small tables only where they make activity, allowance or faults easier to scan.
- Use friendly social-feed language, short sentences and relevant emojis. It should feel like a live social-media control room update, not an engineering report.
- Use green for proven success, amber for attention or incomplete evidence, red for failure, and grey for not due / not applicable. Never colour missing evidence green.
- Keep the main story readable. Put exact run IDs, database details, raw error codes, version IDs and other engineering references in section 10 only.
- Show allowance as used / limit / remaining and clearly distinguish Rusty's internal tracker from account-wide Cloudflare usage. Unavailable account totals must say NOT AVAILABLE.
- Finish with a short, candid verdict and the next natural heartbeat to check. Do not claim permanent reliability from one successful run.
- Keep all facts, safety qualifications, timestamps and proof requirements from the existing standard. The friendlier style must not omit failures, held work, unavailable evidence or departments needing repair.

### Do not change the approved design

Do not invent a new layout, rename sections, remove sections, reorder sections, or drift back into technical prose. For every future heartbeat, copy the presentation style and structure of the canonical 23:15 report; change only the heartbeat's actual data, evidence, status and repair notes.

## Cross-heartbeat reporting — no-production-D1 read path (20 December 2026; corrected 20 December 2026)

This addendum supersedes the earlier D1 retrieval instructions **for operator-facing heartbeat and cross-heartbeat reporting**. It does not change the Worker's normal runtime persistence.

- **Do not use broad Cloudflare Workers Observability searches.** The measured service-only and time-window queries scanned hundreds of thousands of rows. A returned-row limit does not cap the scan incurred before results are returned. The old rolling-window query is disabled; it now fails closed unless an exact heartbeat ID and scheduled time are supplied.
- The existing PostHog `rusty_heartbeat_summary` event is confirmed in live records. The candidate adds the exact heartbeat ID, scheduled time, bounded step counts, profile results, notification outcomes and internal action-budget snapshots to that same one-event-per-heartbeat request. It remains content-free: no message text, URLs, prompts, actor IDs or comment IDs.
- The replacement Cloudflare lookup uses four AND filters: live Worker service, exact event name, exact `heartbeatId` and exact `scheduledTime`. It uses a 20-minute window, one page and no retry. The 50,000-row / 5 MB guard locks out any repeat query after an over-budget result. Offline tests prove the request shape; only the first live exact lookup can prove the actual scan cost. Do not run it until the enriched PostHog event is available.
- **Cross-heartbeat actor-level relationship history is NOT AVAILABLE.** Do not construct it from repeated display names, sampled analytics, threshold alerts or an expensive Observability scan. Only stable public actor IDs can link people, and only after a complete, independently retrievable source is demonstrated.
- Use the independent public watchdog's successful GitHub Actions checkpoint for aggregate follower and post/comment engagement deltas only. The checkpoint has a 30-day retention boundary. Compare only complete successful snapshots and stable item IDs; missing baselines or counters remain **NOT AVAILABLE**. Aggregate score changes never identify voters or followers.
- If a trustworthy source is unavailable, keep verified parts of the report and mark only the affected item **NOT VERIFIED** or **NOT AVAILABLE**. Do not repeat the same missing-data warning in several sections. **Do not fall back to production D1** to fill the gap.
- Do not call `readLatestHeartbeatReport`, `readHeartbeatReport`, `listHeartbeatReports` or `listHeartbeatEvents` from an operator reporting workflow. Those repository functions remain available to the application and isolated tests, but using them for routine reporting spends Rusty's production D1 allowance.
- The normal Worker may continue writing its required heartbeat records as part of the live application. This reporting design adds no D1 reads, writes or migrations, and no additional Worker-side analytics request.

**Truth boundary:** PostHog's one-event record is a best-effort summary, not proof of public visibility. Cloudflare's exact event lookup is not considered low-cost until its first live scan statistics are checked. The public observer remains the proof for visible posts/comments and item-level Verified badges. Cross-heartbeat actor history remains unavailable until a complete, low-scan source is independently demonstrated.
