# Rusty heartbeat evidence import contract — v1

**Status:** v1 offline validator and candidate generator merged via PR #1394. PR-head and post-merge exact-SHA Source CI passed (11/11 release approval, 18/18 ledger, 28/28 packet fixtures). No live source or execution-path connection.  
**Owner:** Neill.  
**Purpose:** define a safe, auditable packet format for moving facts from an already-reviewed natural-heartbeat report into the Rusty Development Brain.

## 1. Scope and non-goals

The first importer is an offline file reader. An operator explicitly exports or prepares one sanitised packet from a completed, reviewed heartbeat report and runs the local validator. The tool may validate the packet and prepare proposed learning-ledger entries; it must not fetch Notion pages, call Cloudflare, query D1, read Worker logs, contact Moltbook, call an AI model, publish anything, or change production state.

No automatic heartbeat ingestion, scheduled job, connector, webhook, Worker binding, D1 table, production credential or network client is part of this milestone. Importing a packet does not authorise a production change.

The importer is not a report generator and must not reinterpret missing facts as success.

## 2. One packet per natural heartbeat

A packet represents exactly one genuine scheduled heartbeat and its completed operator review.

Required identity/provenance:
- schema_version: fixed string rusty-heartbeat-evidence/v1.
- packet_id: stable unique identifier derived from the exact heartbeat ID and report revision; never generated randomly on retry.
- heartbeat_id: exact natural heartbeat ID from the authoritative record.
- profile: A or B.
- scheduled_at, started_at, finished_at, reviewed_at: UTC ISO-8601 timestamps with seconds and trailing Z; unavailable timestamps remain null with an explicit reason.
- report_source: exact Notion report page URL/ID, report title, and retrieval timestamp. Include an export SHA-256 only when the exact exported bytes are available; never invent a digest.
- review_state: must be completed-reviewed before import. in-progress, unreviewed, partial, or unknown reports are rejected or held, not imported as complete evidence.
- measurement_policy_version: exact scorecard policy identifier used by the report.

The packet must not be accepted twice. A duplicate packet_id or heartbeat_id is a hard stop unless a new explicit report revision is represented as a correction that references the earlier packet. Existing ledger entries are never overwritten.

## 3. Department measurements

Use the stable 17-department identifiers from the Heartbeat Control Board:

1. profile-identity
2. scheduled-trigger-cpu
3. worker-deployment
4. workflow-execution
5. discussion-discovery
6. notification-ingestion
7. inbox-cursor-continuity
8. notification-comment-eligibility
9. notification-reply-queue
10. public-action-safety
11. public-verification
12. original-post-schedule
13. new-public-discussion-comments
14. research-rss
15. writing-quality-personality
16. account-ai-worker-reserves
17. d1-storage-workflow-reserves

Each department entry carries:
- department_id
- status: PASS, PARTIAL, FAIL, SAFE_HOLD, NOT_DUE, NOT_AVAILABLE, PENDING, or N_A
- eligible_checks and completed_checks, as non-negative integers or null when not evidenced
- rolling_30d_eligible_checks and rolling_30d_completed_checks, as non-negative integers or null when not evidenced
- evidence_refs: one or more exact source references for any scored result
- shortfall, corrective_action, and next_proof_point, when applicable

Percentages are derived from the integer counts, never trusted as free-form input:
- This heartbeat: completed_checks / eligible_checks × 100.
- Rolling 30 days: rolling_30d_completed_checks / rolling_30d_eligible_checks × 100.

Consistency rules:
- PASS requires a positive denominator and completed = eligible.
- PARTIAL requires a positive denominator and 0 < completed < eligible.
- FAIL requires a positive denominator and completed = 0, or a separately evidenced mandatory acceptance failure.
- NOT_DUE means eligible = 0; it has no percentage.
- NOT_AVAILABLE / PENDING means the evidence or denominator is missing; it has no percentage.
- N_A is reserved for a department genuinely inapplicable to that profile/slot; it has no percentage.
- SAFE_HOLD records a correct safety decision. Score the safety decision's own checks; do not count the unsafe action that was blocked as a failed completion.
- If some eligible checks pass and some fail, use PARTIAL, not FAIL.
- Do not infer counts from a historic PASS/PARTIAL label, a narrative sentence, an empty queue, or a missing item.

The 30-day window starts at the first heartbeat reviewed after the department-measurement policy became effective. Do not backfill old heartbeat reports or invent historical denominators. Pre-policy reports may be referenced as qualitative context only and must not enter the new numerator or denominator.

## 4. Public activity and verification

Public action counts are separated by type: `post`, `comment`, and `reply`. Each type records:
- attempted
- provider/API accepted
- publicly visible on exact readback
- rendered green Verified
- visible-but-unverified
- pending
- failed
- held
- exact evidence references

Counts are non-negative integers or null with an explicit unavailable reason. API acceptance is not public visibility. Every publicly visible item requires exactly one exact public Moltbook readback URL. Every verified item requires an individual badge reference for that same URL with both `badge_text: "Verified"` and `badge_color: "green"`. Text-only claims, non-green badges, badge evidence for another item, or duplicate references do not count. Every visible item must be classified as either Verified or visible-unverified.

Notification counts remain separate and may be grouped as reply, follow, upvote/like, and other. Positive notification counts require notification-summary evidence. Do not store post/comment/reply text, drafts, challenge strings, author handles, follower identities or notification sender identities.

## 5. Runtime, CPU and resource evidence

Keep distinct measurement domains:
- Scheduled Cron CPU uses `cron_cpu_us` only when exact integer microseconds are available. If only rounded Observability milliseconds exist, store them in the separate rounded field; never place them in the microsecond field.
- CPU precision is explicitly `exact_microseconds`, `rounded_milliseconds`, or `not_available`. Exact and rounded values cannot be substituted for each other.
- Cron wall time is a separate `cron_wall_time_ms` field and must never be treated as CPU.
- Workflow wall duration, completed/total steps, errors, and per-step CPU are separate. Per-step CPU uses exact microseconds and its own evidence; unavailable step CPU remains null with a reason.
- Worker identity includes exact version UUID, deployment ID and serving traffic percentage when independently read back.
- Resource evidence is separated into Cloudflare account reserves, D1 rows/storage, Workflow daily steps and internal budgets. Each domain has its own observation time, source kind, units and evidence.
- Internal budgets are not Cloudflare quotas. The shared published comment/reply cap is fixed at 50 per UTC day, the notification-reply subcap at 15 per UTC day, and public comment/reply attempts at no more than 3 per heartbeat. These limits are independently validated.
- A Cloudflare quota failure may be asserted only when the exact Cloudflare counter/error proves it.

Unavailable values are null with an explicit reason and source state; they are not zero. Above-limit measurements must be preserved, not clamped or silently normalised.

## 6. Evidence references and epistemic labels

Every material claim must be classified as:
- observed fact: directly present in the cited source, with exact evidence references.
- inference: a reasoned interpretation, with supporting observations, confidence, and evidence references.
- unknown: the source does not establish the fact; record the topic and why it remains unknown.

The packet carries separate `observed_facts`, `inferences`, and `unknowns` arrays. Do not convert an inference into an observed fact or fill an unknown with a guess. A lesson or proposal generated from the packet must link back to the packet ID and exact source references. The learning ledger remains append-only; corrections are new records with supersedes references.

## 7. Privacy and secret rejection

The packet and importer must reject:
- API keys, access/refresh tokens, passwords, bearer strings, secrets, credentials, private keys, cookies and signed URLs.
- Raw post/comment/reply content, draft text, challenge text, prompt/response bodies and private messages.
- Moltbook user IDs, handles, usernames, names, email addresses, phone numbers, addresses or other personal identifiers.
- Full raw notification payloads, provider request/response bodies and unnecessary account-level data.

Allow only aggregate activity counts and minimum operational identifiers needed to prove provenance. Do not redact-and-continue when a prohibited field is found; reject the packet and leave the ledger unchanged.

## 8. Mapping to the learning ledger

A validated packet may produce:
- one measurement event summarising the reviewed heartbeat's eligible department measurements and source packet; and
- zero or more lesson / hypothesis / proposal events only when the report explicitly supports them.

Do not create a lesson merely because a department is below 100%. First distinguish a proven failure from a correct hold, not-due work, missing evidence or a one-off result. Repeated patterns require multiple independent natural-heartbeat references. A proposal must include benefit, risk, £0 feasibility, offline test plan and measurable acceptance criteria.

The importer must validate the complete packet before appending anything. If any field, source reference, timestamp, privacy check, duplicate check or count/status consistency rule fails, append zero events. A successful append is read back and its exact event IDs recorded. Never rewrite or truncate existing ledger lines.

## 9. Acceptance gates for the local v1 validator and candidate generator

Before implementation is accepted:
1. Schema and validator tests cover valid packets and every rejection rule above.
2. Tests use temporary local fixture files only; fixtures are explicitly labelled test data, never heartbeat evidence.
3. Duplicate import, malformed packet, invalid timestamps, missing source, pre-policy backfill, false PASS, percentage/count mismatch, raw content, PII and secret-like values all reject without changing ledger bytes.
4. NOT_DUE, SAFE_HOLD, NOT_AVAILABLE, PENDING and N_A survive import without being coerced into PASS/FAIL.
5. The importer has no network imports, connectors, Cloudflare/D1/Moltbook clients, AI calls, credentials or production paths.
6. Exact-SHA tests pass and the diff is read back before merge.
7. Automatic Notion retrieval, heartbeat ingestion, scheduled operation and production integration remain separate proposals requiring their own design review and explicit owner approval.

## 10. Exact packet shape and offline command interface

The v1.1 JSON packet uses a strict allowlist. Unknown fields reject the packet; do not silently ignore them.

Top-level fields:
- `schema_version`, deterministic `packet_id`, exact natural `heartbeat_id`, and profile A/B.
- `scheduled_at`, `started_at`, `finished_at`, `reviewed_at`; unavailable timestamps remain null with explicit reasons. Both the scheduled heartbeat and its review must be after the policy effective time.
- `report_source`: Notion `page_id` and canonical HTTPS page URL identifying that same page, title, revision and retrieval timestamp. Retrieval must be after operator review. Include `export_sha256` only when exact exported bytes are available.
- `review_state` must be `completed-reviewed`.
- Pinned `measurement_policy_version = department-completion-v1` and `measurement_policy_effective_at = 2026-12-26T02:03:21.778Z`. Packets cannot override either value.
- `rolling_30d_window_start_at`, exactly `max(first eligible heartbeat reviewed_at, current reviewed_at minus 30 days)`. If the ledger has no prior measurement, the first eligible heartbeat's reviewed_at starts the window. It remains there for the first 30 days, then advances on each later heartbeat. Never backfill pre-policy reports.
- `departments`: exactly the 17 department IDs in the canonical order above.
- `public_activity`: per-type post/comment/reply action counts and evidence, notification-category counts and evidence, and explicit unavailable reasons.
- `runtime`: exact-versus-rounded Cron CPU, wall time, Workflow totals and per-step CPU, Worker version/deployment/traffic, evidence and unavailable reasons.
- `resources`: separate `cloudflare_account`, `d1`, `workflow`, and `internal_budgets` domains with typed evidence.
- `observed_facts`, `inferences`, and `unknowns` as distinct arrays.

The deterministic packet ID is `hb-evidence-` plus the first 24 lowercase hexadecimal characters of SHA-256 over `heartbeat_id + newline + report_source.revision`. A revision correction must identify the exact latest event for that heartbeat using `correction_of_event_id`; it produces a correction candidate with a `supersedes` reference. A duplicate heartbeat without that exact reference is rejected.

Department entries carry raw integer counts only. `NOT_AVAILABLE`, `PENDING` and `N_A` require an explicit `unavailable_reason`; unknown rolling counts require `rolling_30d_unavailable_reason`. Percentages are derived from counts, rounded to two decimal places. A zero denominator or unavailable counts produce null, never 0% or 100%. A non-zero numerator with status FAIL requires a separate evidenced `mandatory_failure`.

Every visible post/comment/reply must have an exact Moltbook public readback. Every verified item must have a matching badge evidence record with literal text `Verified` and literal colour `green`. Exact Cron CPU microseconds, rounded Observability milliseconds, wall time and Workflow per-step CPU remain separate.

The candidate command requires the existing ledger as a read-only input so duplicate, correction and rolling-window checks cannot be bypassed. Neither command writes to the ledger:

```sh
node tools/rusty-heartbeat-import/packet.mjs validate <packet.json> [learning-ledger.jsonl]
node tools/rusty-heartbeat-import/packet.mjs candidate <packet.json> <recorded_at_utc> <learning-ledger.jsonl>
```

`validate` checks the packet and optional duplicate history. `candidate` emits one deterministic measurement/correction event as JSON to stdout. Candidate generation never appends. A human must review the complete candidate before a separate explicit append action using the append-only ledger helper. The exact original initialization marker is accepted only as the first initialization record; its bytes are preserved and all new event IDs remain lowercase.

**Current decision:** v1.1 hardening is merged as an offline-only validator. Next, use one operator-prepared sanitised packet from an eligible natural heartbeat, validate it and preview the candidate. Do not read Notion automatically, scan heartbeat reports, connect live telemetry, append automatically, schedule ingestion or backfill historic reports.
