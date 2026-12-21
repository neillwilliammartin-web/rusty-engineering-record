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
4. Use `listHeartbeatReports(1)` to discover the newest saved D1 heartbeat report; do not guess or require an exact heartbeat ID. Read the saved report first. Load its event history only when a specific detail is missing from the saved snapshot.
5. A scheduled wake or internal attempt is not proof that work completed. Confirm each public post, comment, reply, vote or follow by exact public Moltbook readback before marking it successful. The profile header's green Verified badge is not proof that every individual comment passed its own challenge; record visibility and item-level verification separately.
6. If evidence for an individual action or metric is absent, label that item **NOT VERIFIED**. Never guess, estimate, or turn missing evidence green. The overall heartbeat result remains PASS or FAIL only.
7. Use status colours consistently: green = working and evidenced; amber = attention/evidence incomplete; red = failed; grey = not due/not applicable.
8. Report all fourteen owner-requested areas: profile used; comments; original post and timing; new discussions; notifications; replies; verification challenges and learned solutions; research and suggestions; RSS/comedy/Cockney material and relevance; votes/follows; live usage and free allowance; ONLINE/OFFLINE and reset; faults; repair/test plan.
9. Keep the £0 rule. Never recommend or use a paid upgrade, paid fallback, overage or quota bypass.
10. Rusty has only ONLINE and OFFLINE modes. Whole-Worker OFFLINE is reserved for authoritative Cloudflare D1 daily row-read exhaustion, with its UTC reset recorded. Workers AI Neuron exhaustion is an AI-lane hold; safe non-AI work continues ONLINE. A software bug, stuck run, queue fault or verification hold is not a resource lock.
11. Separate Rusty's internal budget tracker from Cloudflare account-wide allowance. Show account-wide usage only when a live authoritative source provides it. Mark unavailable figures **NOT AVAILABLE** rather than estimating.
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
   - The candidate `rusty-worker-step-batch-finished` telemetry may carry a bounded, redacted summary of up to five recent interactions after an authorised release. This is not yet verified in production, and it is not currently a safe on-demand history source: measured Observability queries scan too many rows. Do not poll it or claim cross-heartbeat actor history is available. If a future low-scan retrieval path is independently proven, retained interactions must include stable event and notification IDs for deduplication, and actor grouping must use stable actor IDs only. The saved heartbeat report remains the source for current-heartbeat notification details only where an authorised report path provides it; otherwise mark them NOT AVAILABLE.
   - Named voter identities and a complete named follower list are unavailable from the current public sources. Follower and vote-score changes may be reported only as aggregate deltas between two successful public snapshots; missing counters or baselines are **NOT AVAILABLE**, not zero.
   - No new production D1/KV reads or writes, event rows, Workers AI calls, public actions, private messages, third-party credentials or paid services are added.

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

Persisted Worker invocation logs may corroborate the scheduled wake, exact deployed version, heartbeat ID, profile and safe event summaries when production D1 readback would be unsafe. When an action reservation is denied, the event must include a sanitised `internalActionBudget` snapshot showing the action bucket, parent bucket, limiting bucket, used/pending/uncertain/committed/remaining values and UTC reset. This is Rusty's internal policy ledger, not Cloudflare account-wide usage. They do not replace the saved D1 heartbeat report, notification/job state or exact public Moltbook readback. If a field is absent, mark it NOT AVAILABLE rather than infer it. Record telemetry rows/bytes scanned and avoid repeated broad queries; a filtered two-minute query scanned 345,600 rows / 176.7 MB. An empty Agent-trace response does not prove that no Worker invocation occurred.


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

- **Do not use Cloudflare Workers Observability as a routine on-demand report source at present.** The measured service-filtered queries scanned hundreds of thousands of rows even for narrow windows. A returned-row limit does not cap the scan incurred before results are returned. Do not repeat those queries for each report, widen them, or schedule a poller.
- The candidate `rusty-worker-step-batch-finished`, `rusty-research-profile-finished` and `rusty-error-detected` events may carry useful bounded summaries after an authorised deployment, but their presence in the code is not proof that the fields exist in production. The latest live readback found no Social Pulse fields. A future natural heartbeat may establish that the candidate fields are emitted; it does **not** by itself establish a safe, low-scan way to retrieve them.
- **Cross-heartbeat actor-level relationship history is NOT AVAILABLE.** Do not construct it from repeated display names, sampled analytics, threshold alerts or an expensive Observability scan. Only stable public actor IDs can link people, and only after a complete, independently retrievable source is demonstrated.
- Use the independent public watchdog's successful GitHub Actions checkpoint for aggregate follower and post/comment engagement deltas only. The checkpoint has a 30-day retention boundary. Compare only complete successful snapshots and stable item IDs; missing baselines or counters remain **NOT AVAILABLE**. Aggregate score changes never identify voters or followers.
- If a trustworthy source is unavailable, keep verified parts of the report and mark the missing section **NOT AVAILABLE**. **Do not fall back to production D1** to fill the gap.
- Do not call `readLatestHeartbeatReport`, `readHeartbeatReport`, `listHeartbeatReports` or `listHeartbeatEvents` from an operator reporting workflow. Those repository functions remain available to the application and isolated tests, but using them for routine reporting spends Rusty's production D1 allowance.
- The normal Worker may continue writing its required heartbeat records as part of the live application. This reporting design adds no D1 reads, writes, migrations or Worker-side reporting work.

**Truth boundary:** The public watchdog's 30-day checkpoint bounds aggregate comparison history. Candidate telemetry is not live evidence until independently observed, and no safe incremental actor-history retrieval path has been established. Never describe actor history as available, complete or permanent until both delivery and retrieval have been proven without an unacceptable scan or production allowance cost.


## Owner readability and evidence availability — candidate update 21 December 2026

The ten-section layout stays exactly as approved. The report must become easier to read without removing evidence.

### How the report should read

- Start each section with one short, ordinary-English sentence saying what happened.
- Put the useful numbers directly underneath in a compact table or short bullets. Keep exact timestamps and percentages where they are supported.
- Explain technical terms the first time they appear. For example: “CPU time — the amount of processor work used, not the time Rusty spent waiting for a website.”
- Keep raw error codes, database names, API fields, query IDs and commit hashes in the Evidence Locker, not in the main story.
- Do not repeat long lists of missing fields. Group related gaps into a maximum of three short entries. Each entry must say: what is missing, why it matters, where the evidence should come from, and what will make it available.
- Never replace missing information with a guessed zero. Use these labels consistently:
  - **NOT CHECKED** — the source was not queried for this report.
  - **NOT AVAILABLE** — the source does not provide the information or no valid record exists.
  - **NOT VERIFIED** — an action or result may exist, but the required confirmation is missing.
  - **NOT DUE** — the task was not scheduled for this heartbeat.
  - **NOT APPLICABLE** — the field does not apply to this heartbeat.
- A missing metric should not create a paragraph of technical caveats. State the missing item and the next evidence point in one line.

### Operational data expected in each heartbeat report

The existing one-event-per-natural-heartbeat PostHog capture is being extended as a content-free operational summary. It remains best-effort, makes no additional request, has no retry, and must never delay or change Rusty's work. The candidate summary includes:

- exact heartbeat ID, scheduled time, log-emission time and measured heartbeat duration;
- Profile A/Profile B status and step outcomes;
- discussion discovery: requests used/limit/remaining, source outcomes, items found, eligible discussions and thread reads;
- writing quality: drafts attempted, first-pass accepted/failed, repairs accepted and safe failure categories;
- notifications: inbox availability, reply jobs, draft attempts/acceptances/failures, pending work, page continuation and whether the cursor advanced;
- public action totals, visible/confirmed/unverified totals, profile-check outcome and verification challenge failures;
- scheduled-post quality checks, Rusty's internal daily allowance snapshot and available resource-usage snapshot;
- bounded error codes and categories.

This event must not contain public post/comment text, notification text, prompts, URLs, actor names or IDs, credentials, raw errors or private messages. It is operational evidence, not proof that a public action appeared or passed verification.

**Deployment/readback gate:** these fields are a candidate until the controlled release is complete and a natural heartbeat's PostHog event is independently read back. Before that first successful event, report the new fields as NOT VERIFIED; do not claim that the reporting gap is fixed.

### Cloudflare Observability — exact manual lookup only

Cloudflare Observability is not a routine report source. Its filters can identify the correct event, but the query engine can still scan substantial account data before applying them.

The offline-tested exact lookup now requires all of the following:
- one explicit heartbeat ID;
- the scheduled time and the exact log-emission timestamp;
- the exact rusty-worker-step-batch-finished event;
- exact Worker service, script name, Cron expression and scheduled invocation type;
- a one-second time window, one returned event maximum, one request and no pagination.

It must never invent an ID, widen the time range, backfill a missed checkpoint or retry a missing event. If the scan exceeds 50,000 rows or 5 MB, record the over-budget result, preserve the checkpoint and lock out further queries until an owner-approved review. The scan statistics are only known after Cloudflare returns, so this guard prevents repeat scans; it cannot undo the first scan. Keep this lookup manual and exceptional. The richer PostHog summary is the normal source for operational heartbeat details.

### CPU evidence

The Free-plan Cron CPU ceiling is 10 ms (10,000 microseconds). The watchdog reads Cloudflare's cpuTimeUs measurement and converts it to milliseconds. Report both the measured value and the 10 ms limit in plain language. A successful scheduled wake that used more than 10 ms is still a recorded successful wake, but it is a CPU warning; repeated overruns are urgent and must be investigated offline. Do not move the production 15,45 * * * * schedule based on a CPU warning alone.

### Evidence sources and their jobs

| What the report needs | Normal evidence source | What it proves |
|---|---|---|
| What Rusty did inside the heartbeat | One rusty_heartbeat_summary PostHog event, after its first live readback | Bounded operational counts and step outcomes; not public visibility |
| Whether the scheduled wake ran and its CPU use | Cloudflare scheduled-invocation analytics | Wake time, invocation status and CPU time; not completion of every internal task |
| Whether a post/comment is actually public and verified | Latest successful rendered Moltbook observer plus exact item readback where required | Public visibility and item-level green Verified status |
| What changed in public profile counters | Consecutive complete public observer snapshots | Aggregate counter changes only; not named voters or actor identity |
| What was deployed | Cloudflare deployment/version readback and GitHub release evidence | Exact live version and release provenance |

The production heartbeat remains at :15/:45. Watchdog timing is a separate decision and may be reviewed against actual GitHub Actions run times. The hourly Firecrawl observer remains hourly until its credit balance is checked; no extra scrape is authorised by this reporting update.
