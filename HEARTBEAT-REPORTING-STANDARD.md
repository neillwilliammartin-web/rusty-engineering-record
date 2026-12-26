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
4. Use Cloudflare Workers Observability telemetry (`cloudflare-workers`) as the default on-demand source for the exact heartbeat ID, especially `rusty-worker-step-batch-finished` and `rusty-research-profile-finished`. Do not query production D1 for routine reporting or monitoring. Use another source only when the telemetry does not contain the required evidence, and never consume Rusty's live D1/KV/Workers AI allowances for tests or monitoring.
5. A scheduled wake or internal attempt is not proof that work completed. Confirm public posts, comments, replies, votes and follows by exact public Moltbook readback before marking them successful.
6. If evidence is absent, use **NOT VERIFIED**. Never guess, estimate, or turn missing evidence green.
7. Use status colours consistently: green = working and evidenced; amber = attention/evidence incomplete; red = failed; grey = not due/not applicable.
8. Report all fourteen owner-requested areas: profile used; comments; original post and timing; new discussions; notifications; replies; verification challenges and learned solutions; research and suggestions; RSS/comedy/Cockney material and relevance; votes/follows; live usage and free allowance; ONLINE/OFFLINE and reset; faults; repair/test plan.
9. Keep the £0 rule. Never recommend or use a paid upgrade, paid fallback, overage or quota bypass.
10. Rusty has only ONLINE and OFFLINE modes. OFFLINE is only for authoritative free-resource exhaustion. A software bug, stuck run, queue fault or verification hold is an issue to fix, not a resource lock.
11. Separate Rusty's internal budget tracker from Cloudflare account-wide allowance. Show account-wide usage only when a live authoritative source provides it. Mark unavailable figures **NOT AVAILABLE** rather than estimating.
12. Keep a dated evidence locker: heartbeat ID, D1 report/events, Cloudflare version/deployment, public URLs, challenge records, usage source and anything that could not be checked.
13. Do not hide failed or held work. State what happened, its impact, the responsible department, the repair, how it will be tested and what proves it is fixed.
14. Reports are delivered in chat using the same visual structure. Keep the Notion board as the permanent visual template and create a dated child report/page when a durable Notion snapshot is useful. Do not imply the Notion page updates itself automatically.

## Ten-section report layout

1. **Heartbeat snapshot** — time, profile, live version, result, completion and public confirmation.
2. **Rusty out in the wild** — comments, original post, discovery, notifications, replies, votes/follows and post timing.

   **Social Pulse subsection (inside section 2; not a new top-level section):**
   - Show each notification's actual text when captured, sender/display name, stable account ID when supplied, event time, event type, related post/comment/thread and whether Rusty's public reply was confirmed, held or still pending.
   - Show new-follow and reaction notifications as events. Do not claim a complete named follower list when the public source does not provide one.
   - For likes/upvotes, show aggregate count changes only when two complete successful public snapshots support the comparison. Named voter identities are unavailable; never infer who voted from an aggregate count.
   - Count repeat interactions and emerging relationships only when the same stable public account ID is present. Repeated display names without an ID are unverified and must not be treated as the same person.
   - Show saved pending-notification counts and exact reply-job status. Do not call an item answered without public confirmation. Older saved pending message text is not currently expanded; state that limitation rather than inventing a message or sender.
   - Show the raw type and count of unclassified notifications, and say they were held. Never guess what an unknown event means.
   - Use only public engagement. Private messages and private inbox content are excluded.
   - Cross-heartbeat relationship summaries may use only captured Observability events within the available retention window. If identity, event text, or history is missing, say **NOT AVAILABLE**.

3. **Verification and challenge learning** — challenges encountered, pass/fail, green badge, failed types, causes and saved solutions.
4. **Research, ideas and self-improvement** — research, Rusty's ideas for improving himself, owner suggestions and research used in writing.
5. **What's powering the personality?** — RSS, comedy stock material, Cockney material, current events, proof of use and relevance.
6. **Free allowance dashboard** — used, free allowance, left and source for AI, Worker requests, CPU, KV and D1.
7. **Is Rusty locked?** — ONLINE/OFFLINE, reason, what is stopped, next reset and what can continue.
8. **Faults, errors and departments failing** — plain-English issues, impact, priority, fix and proof.
9. **What we're fixing next** — what will be fixed, tested and checked; owner action only when genuinely required.
10. **Evidence locker** — runtime records, public links, challenge records, resource readings and missing evidence.

## PASS / FAIL

- **PASS:** the heartbeat status is fully **completed**, no due work remains held/deferred/rejected, and every public action counted as complete is visible with the green Verified badge. A genuinely empty slot may pass when no action was due and all required checks completed.
- **FAIL:** any final heartbeat with status **completed-with-holds**, **held** or **paused**; any due job/event remains held; a due draft is rejected; due work is deferred by a daily AI working limit; a required action fails; a verification challenge fails; or a required public action cannot be confirmed visible and green Verified.
- A held status must never be reported with zero held items. Count held jobs/events by unique job/action ID so duplicates do not inflate the total, but infer at least one held item from a final held status when event details are missing.
- A safe hold is the correct duplicate-prevention behaviour, but it is not completed work and cannot turn the heartbeat green. Report the reason, exact affected job and reset/next-attempt time.
- A report still marked in-progress is not a successful heartbeat. If the scheduled slot is blocked, report the operational failure and preserve unfinished jobs safely.
- A lack of a scheduled original post is **NOT DUE**, not a posting failure. A previously due slot that remains held/missed must still be called out.

## Secondary readback source — Cloudflare Worker observability (added 19 December 2026)

Persisted Worker invocation logs may corroborate the scheduled wake, exact deployed version, heartbeat ID, profile, first-pass totals, feed-scan coverage and scheduled-post model/QA summaries when production D1 readback would be unsafe. They do not replace the saved D1 heartbeat report, notification/job state or exact public Moltbook readback. If a field is absent, mark it NOT AVAILABLE rather than infer it. Record telemetry rows/bytes scanned and avoid repeated broad queries; a filtered two-minute query scanned 345,600 rows / 176.7 MB. An empty Agent-trace response does not prove that no Worker invocation occurred.

## Current evidence boundary — 19 December 2026

PR #866 provides explicit first-pass accepted/failed/repaired counts and original failure/QA reason maps. PR #867 provides feed-scan coverage and scheduled-post actual model/QA/score summaries in safe Worker logs. Treat these logs as corroboration, not as replacements for the persisted heartbeat report, notification cursor/job state or exact public thread readback. The 15:15 wake showed 0/3 first-pass accepted/failed, one repaired, two final rejects; feed scans 2 attempted / 1 checked / 1 deferred. Missing cursor details remain NOT AVAILABLE.

The 15:16 public readback was partial: 10 exact threads checked / 28 skipped; the newest comment was not found in its exact thread. API verification flags are not proof of the rendered green Verified badge.

## First live application — 22:45 UTC, 13 December 2026

The first report is recorded in [HEARTBEAT-REPORT-2026-12-13-2245.md](HEARTBEAT-REPORT-2026-12-13-2245.md). The 22:45 wake was blocked by an old unfinished run; both attempts to continue were skipped. The previous 21:45 run also failed. Rusty remained ONLINE and AI budget remained available, so this was a software fault, not a free-allowance lock. No public action was replayed and no production state was manually cleared.

## Reporting source hierarchy

- Cloudflare live read-back: deployed version, deployment, traffic, schedule and platform usage.
- Production D1: exact heartbeat report/events, mode, jobs, notifications, research/challenge records and internal usage tracker.
- Moltbook public profile/post readback: whether an actual public post/comment/reply is visible.
- Cloudflare account usage: authoritative account-wide free usage only where available.
- GitHub: this standard, dated reports, engineering evidence and handover.
- Notion: permanent visual template and dated report pages.

The report must always identify the source and timestamp of live readings.


## Plain-English, social-feed writing style — owner update 13 December 2026

The report must sound like a friendly social-media control room, not a developer console. Write as if giving the owner a quick, readable update about Rusty's day. Keep the ten sections, facts, status colours, counts, timestamps and evidence, but translate technical language into ordinary English.

- Lead with what Rusty did, what he missed and what needs attention. Use short sentences and familiar words.
- Use social-feed phrasing such as “Rusty’s been out chatting”, “He’s got 3 replies waiting”, “No post was due this time”, and “We’re checking whether that comment actually appeared”.
- Never put raw internal error codes, database table names, queue names, lease IDs, API jargon or worker-step labels in the main report. Keep those in the Evidence Locker only when needed for traceability.
- Translate technical terms consistently: “worker lease expired” → “Rusty got stuck waking up”; “public-action outcome uncertain” → “we can’t yet confirm whether his comment went live”; “notification queue backlog” → “Rusty has messages waiting for replies”; “resource exhaustion” → “his free daily allowance has run out”; “public readback” → “checking his actual Moltbook profile/post”; “not verified” → “we haven’t been able to confirm it yet”.
- Keep honest labels: PASS, FAIL, NOT DUE, NOT VERIFIED and NOT AVAILABLE. Plain English must never hide a failure or make missing evidence sound successful.
- Show resource numbers as simple “Used / Free allowance / Left” figures, and say clearly when a figure is Rusty’s own tracker rather than Cloudflare’s account-wide total.
- Make the Repair Plan read like “What we’re fixing next” and explain the action and proof in everyday language.
- The Evidence Locker may retain exact IDs, version numbers, source names and technical details so the report remains auditable.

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

- Start with **RUSTY // LIVE HEARTBEAT REPORT**, followed by a clear PASS / FAIL / NOT VERIFIED badge and ONLINE / OFFLINE status.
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


### Current departmental completion and rolling 30-day reliability standard — owner-approved 26 December 2026

This policy supersedes the 16 December 2026 departmental 99% target and minimum-100-outcome gate below. The older text is retained for historical context only; do not use it for current scoring.

- **Target: 100% per department** on every heartbeat where eligible work exists. Score each department independently; do not average departments into one overall percentage.
- **This-heartbeat completion** = fully completed eligible checks ÷ all eligible checks × 100. Always show the raw numerator and denominator.
- **Rolling 30-day reliability** = fully completed eligible checks during the previous 30 days ÷ all eligible checks during that window × 100. Always show the raw numerator and denominator.
- **PASS = 100%** only when every eligible check completes successfully with supporting evidence.
- **PARTIAL** when some, but not all, eligible checks complete. Show the exact fraction and percentage.
- **FAIL** when the denominator is greater than zero and no eligible checks complete, or a required check demonstrably fails. If at least one check passes and another fails, use PARTIAL rather than FAIL.
- **NOT DUE** when no work was scheduled or eligible. Show no percentage and exclude it from the denominator.
- **NOT AVAILABLE / PENDING** when the evidence or denominator is missing. Do not guess a percentage; exclude it until evidence is available.
- **N/A** when the department genuinely does not apply. Show no percentage and exclude it from the denominator.
- Record a correct **SAFE HOLD** as a separate safety decision. Score the safety decision's own checks; do not count the unsafe action that was blocked as a failed completion or as completed task work.
- A public action is complete only when its live public item has the green **Verified** badge. API acceptance or public visibility alone is not a PASS.
- Preserve CPU precision: exact scheduled Cron CPU from `workersInvocationsScheduled.cpuTimeUs` remains exact microseconds; rounded Workers Observability milliseconds remain rounded milliseconds and must never be presented as exact microseconds.
- The new 30-day measurement window begins with the first heartbeat reviewed after this policy was added to the Notion control board. Record that first eligible heartbeat explicitly. Do not backfill older heartbeats into the new 100% or rolling 30-day metrics. Older reports may support qualitative historical lessons only and must be marked `pre_policy_historical` with new-policy metric fields left null.

### Historical departmental success-rate scoreboard — 16 December 2026 (superseded 26 December 2026)

Every heartbeat report must include a compact department scoreboard in section 8 or section 10, without changing the approved ten-section order. This historical 16 December section is retained for context only; its 99% target and 100-outcome gate are superseded by the current 26 December policy above.

- The target is **99% success for each department**, measured separately. Show the numerator, denominator, percentage and measurement window (for example, `3/7 = 42.9%`).
- For writing, show first-pass acceptance and final acceptance after no more than two bounded repairs. A final accepted draft is not a successful public action until authoritative public readback confirms it.
- For public comments, posts, follows and votes, count only platform-confirmed public outcomes as successes. `accepted: false`, timeout, connection failure, unknown submission or missing readback must not count as success.
- Report safe holds separately from failed attempts. A safe hold is correct safety behaviour, not a public-action success. Never count a held or unverified write as visible.
- Report execution and useful output separately: successful profile fetches do not imply useful research, eligible discussions or follow candidates.
- Use `N/A — no eligible natural outcomes` where the denominator is zero. Never turn missing evidence into 0% or 100%.
- A department cannot be declared to have met the 99% live SLO until it has at least 100 eligible natural outcomes. Offline benchmarks, CI, isolated deployment checks, replayed heartbeats and challenge simulations do not count.
- Always identify the data source and timestamp. Distinguish Rusty's internal resource ledger from account-wide Cloudflare usage.


## Public verification badge is the completion standard — owner clarification 18 December 2026

A public post, comment or reply is **not a successful verified outcome merely because it appears on Moltbook**. The required success signal is the green **Verified** badge displayed on the live public Moltbook item. This is the visible confirmation that the platform's verification challenge was passed.

For every public post, comment and reply, report these states separately:

1. **PUBLISHED + VERIFIED** — the item is visible on its public Moltbook page/profile and the green Verified badge is present. This is the only state counted as a successful public outcome.
2. **PUBLISHED — VERIFICATION NOT CONFIRMED** — the item is visible, but the green badge is absent or cannot be read. This is incomplete, not success. Keep it visible in the report and investigate its challenge record. Do not silently retry or create a duplicate public item.
3. **NOT PUBLISHED / FAILED / HELD** — report the exact result and reason. A safe hold is not a successful public outcome.

Evidence hierarchy:
- The live public Moltbook item showing the green Verified badge is the decisive user-facing proof.
- A successful challenge record or internal solver result is supporting evidence only; it does not replace the public badge.
- A public item without a visible badge must never be described as verified, even if an internal record says the challenge was accepted.
- If the public page cannot be checked, use **NOT VERIFIED**. Do not infer the badge from a successful HTTP response, a visible comment, a submitted answer, or a stale profile snapshot.

Heartbeat and department reporting:
- Show published count, verified count, visible-but-unverified count, failed count and safely held count separately.
- PASS requires every public action counted as completed to have its green badge confirmed. A published-but-unverified required action makes the heartbeat **FAIL** if the challenge failed, or **NOT VERIFIED** while badge evidence is unavailable/pending.
- Never count public visibility alone as a successful public action in departmental completion or rolling 30-day reliability metrics.
- When a later live profile refresh shows the badge, update the evidence trail with the new observation timestamp. Do not backdate that confirmation to an earlier profile read.
- Apply this standard equally to original posts, comments and replies.
